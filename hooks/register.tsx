import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { levelFor } from './level'
import { BAND_WIDTH, CYCLE_MS, fighting, HEIGHT, resting, sleepPlan } from './sprite'

/** Output tokens counted so far, and the level they earned with when it was reached. */
const tokens = atom({ plugin: 'clawd-strife', key: 'tokens' } as const, 0)
const rank = atom({ plugin: 'clawd-strife', key: 'rank' } as const, { level: 1, at: null })

/**
 * Where the token count outlives the session: the mod's own store, kept across
 * sessions, days and restarts. The session's state mirrors it for drawing.
 */
const SAVED_TOKENS = 'tokens'

const savedTokens = async ($: { store: { get: (key: string) => Promise<unknown> } }) => {
  const value = await $.store.get(SAVED_TOKENS)

  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export const register: Register = on => {
  // The walk only moves on while Clawd rests: a turn freezes him where he
  // stands, and once it ends the walk picks up from there. These hold the time
  // spent resting before the current rest, and when the current rest or fight
  // began; they start over when the mod reloads.
  let restedBefore = 0
  let restingSince: number | null = null
  let fightingSince: number | null = null
  let turnEndedAt: number | null = null
  // When and at which end of the band he falls asleep if the rest goes on (the
  // walk stops then), and when a turn last woke him with a start.
  let sleepAt: number | null = null
  let sleepSide: 'left' | 'right' = 'left'
  let startledAt: number | null = null
  // Whether this turn followed a rest, so the meadow fades into the city.
  let leftTheMeadow = false
  // The latest token count, for the tooltip. Kept here rather than read from the
  // state while drawing, so a count that changes with every response does not
  // redraw the band: the tooltip catches up whenever the band redraws anyway (a
  // turn starting or ending, a new level). Unknown again after a reload until
  // the next response.
  let latestTokens: number | undefined

  // A session (or a reload of the mod) picks the level up from the saved count.
  // A count this session's state already holds, from before the count was
  // saved, is kept if it is larger. The level is set outright, so it follows
  // the formula even if that changed.
  on('session.start', async ($, e, next) => {
    const total = Math.max(await savedTokens($), await read($, tokens))
    await $.store.set(SAVED_TOKENS, total)
    await update($, tokens, () => total)
    await update($, rank, () => ({ level: levelFor(total), at: null }))
    latestTokens = total

    return next(e)
  })

  // Every model response adds its output tokens to the saved count; a new level
  // is written only when one is reached, so the band redraws only then. A step
  // streams: `yield*` passes every chunk on untouched and ends with the result.
  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const spent = result.usage?.output_tokens ?? 0

    if (spent > 0) {
      const total = (await savedTokens($)) + spent
      await $.store.set(SAVED_TOKENS, total)
      await update($, tokens, () => total)
      latestTokens = total
      const reached = levelFor(total)

      if (reached > (await read($, rank)).level) {
        const now = await $.clock.now()
        await update($, rank, current => (reached > current.level ? { level: reached, at: now } : current))
      }
    }

    return result
  })

  // The band above the prompt: Clawd Strife fights while a model turn runs and
  // rests, walking across now and then, while none does.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const now = await $.clock.now()
    const { level, at } = await read($, rank)

    // Note when a turn starts or ends, whichever surface draws first.
    if (e.props.isWorking && fightingSince === null) {
      if (restingSince !== null) {
        // The walk stopped when he fell asleep, if he did.
        restedBefore += Math.min(now, sleepAt ?? now) - restingSince
      }
      startledAt = sleepAt !== null && now >= sleepAt ? now : null
      leftTheMeadow = restingSince !== null
      restingSince = null
      sleepAt = null
      fightingSince = now
    } else if (!e.props.isWorking && restingSince === null) {
      // A turn that just ended earns a victory pose; the first drawing does not.
      turnEndedAt = fightingSince === null ? null : now
      fightingSince = null
      restingSince = now
      const plan = sleepPlan((restedBefore % CYCLE_MS) / 1000)
      sleepAt = now + plan.after * 1000
      sleepSide = plan.side
    }

    // The terminal draws no Svg, and a survey owns the band while it shows.
    if (e.surface === 'terminal' || e.props.hasSurvey) {
      return next(e)
    }

    const { Box, Svg } = $.ui.resolve(e)
    const restedNow = restingSince === null ? 0 : Math.min(now, sleepAt ?? now) - restingSince
    const walk = ((restedBefore + restedNow) % CYCLE_MS) / 1000
    const hud = { level, levelUp: at === null ? undefined : (now - at) / 1000, tokens: latestTokens }
    const sleep =
      restingSince === null || sleepAt === null
        ? undefined
        : { after: (sleepAt - restingSince) / 1000, elapsed: (now - restingSince) / 1000, side: sleepSide }
    // The scenery changes with a fade when a turn starts after a rest and when it ends.
    const sprite =
      fightingSince !== null
        ? fighting(walk, (now - fightingSince) / 1000, hud, {
            startle: startledAt === null ? undefined : (now - startledAt) / 1000,
            fade: leftTheMeadow ? (now - fightingSince) / 1000 : undefined,
          })
        : resting(walk, hud, {
            victory: turnEndedAt === null ? undefined : (now - turnEndedAt) / 1000,
            fade: turnEndedAt === null ? undefined : (now - turnEndedAt) / 1000,
            sleep,
          })

    // The app narrows the drawing to the band's width. isInteractive draws the
    // SVG in a sandboxed frame, where its CSS animation runs.
    return (
      <Box width="100%">
        <Svg source={sprite.source} alt={sprite.alt} width={BAND_WIDTH} height={HEIGHT} isInteractive />
      </Box>
    )
  })
}
