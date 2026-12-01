import { expect, mock, test } from 'claude-code/testing'
import type { On, TestDollar } from 'claude-code/testing'

import { levelFor, tokensForLevel } from '../hooks/level'
import { sleepPlan, tooltip } from '../hooks/sprite'

const BAND = {
  plugin: 'clawd-strife',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const WORKING = { ...BAND.props, isWorking: true }

const SURFACES = ['desktop', 'vscode', 'mobile'] as const

/** The walk's delay in the drawing: how far into the walking loop, in seconds. */
const walkAt = (seconds: number) => `.track,.stay,.right,.left,.rp,.rw,.flutter{animation-delay:-${seconds}s}`

/** The fighting loop's delay: how far into the gauge's 24-second loop, in seconds. */
const fightAt = (seconds: number) => `.l5{animation-delay:-${seconds}s}`

/** The engine beneath the plugin answers each model request with this many output tokens. */
const answerWith = (on: On, outputs: number[]) => {
  on('turn.step', async function* (_, e) {
    return {
      turnId: e.turnId,
      index: e.index,
      answer: '',
      toolUses: [],
      stopReason: 'end_turn' as const,
      usage: { input_tokens: 10, output_tokens: outputs.shift() ?? 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, model: 'claude-opus-5-5' },
    }
  })
}

/**
 * Runs one model request through the hooks, reading its stream to the end:
 * the chunks pass through untouched, and the generator's return is the result.
 */
const step = async ($: TestDollar, index: number) => {
  const stream = $.turn.step({ turnId: 'turn-1', index, model: 'claude-opus-5-5', messageCount: 1 })
  let item = await stream.next()

  while (!item.done) {
    item = await stream.next()
  }

  return item.value
}

test('the level climbs fast at first and slower after', () => {
  expect(levelFor(0)).toBe(1)
  expect(levelFor(1_199)).toBe(1)
  expect(levelFor(1_200)).toBe(2)
  expect(levelFor(19_200)).toBe(5)
  expect(levelFor(97_200)).toBe(10)
  expect(levelFor(3_000_000)).toBe(51)
  expect(levelFor(100_000_000)).toBe(99)
  // Where each level starts is the inverse.
  for (const level of [1, 2, 5, 10, 99]) {
    expect(levelFor(tokensForLevel(level))).toBe(level)
    expect(levelFor(tokensForLevel(level) - 1)).toBe(Math.max(1, level - 1))
  }
})

test('the tooltip gives the level, the tokens so far and where the next level starts', () => {
  expect(tooltip({ level: 1 })).toBe('Clawd Strife · Level 1')
  expect(tooltip({ level: 5, tokens: 19_200 })).toBe('Clawd Strife · Level 5\n19,200 tokens · next level at 30,000')
  expect(tooltip({ level: 12, tokens: 1_234_567 })).toContain('1,234,567 tokens')
  expect(tooltip({ level: 99, tokens: 4_000_000 })).toBe('Clawd Strife · Level 99\n4,000,000 tokens · max level')
})

test('Clawd Strife fights soldiers while a turn runs, on every surface that draws SVG', async ($, on) => {
  mock.clock(on, { now: 0 })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface, props: WORKING })
    const svg = await ui.find({ type: 'Svg' })
    const source = String(svg?.props.source)

    expect(String(svg?.props.alt)).toContain('fighting soldiers')
    expect(String(svg?.props.alt)).toContain('level 1')
    expect(source).toContain('class="f f1"')
    expect(source).toContain('class="trooper ta"')
    expect(source).toContain('class="gauge"')
    expect(source).toContain('@keyframes trooper')
    // He fights where he stands: the walk is paused.
    expect(source).toContain('.track{animation-play-state:paused}')
    await ui.unmount()
  }
})

test('he rests with the sword on his shoulder, and still walks now and then', async ($, on) => {
  mock.clock(on, { now: 0 })

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const svg = await ui.find({ type: 'Svg' })
    const source = String(svg?.props.source)

    expect(String(svg?.props.alt)).toContain('resting')
    expect(source).not.toContain('class="f f1"')
    expect(source).not.toContain('class="trooper')
    expect(source).not.toContain('animation-play-state:paused')
    expect(source).toContain('@keyframes track')
    await ui.unmount()
  }
})

test('the drawing asks for the whole band, 72 pixels high', async ($, on) => {
  mock.clock(on, { now: 0 })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })

  expect(svg?.props.width).toBe(4096)
  expect(svg?.props.height).toBe(72)
  expect(svg?.props.isInteractive).toBe(true)
  expect((await ui.find({ type: 'Box' }))?.props.width).toBe('100%')
  await ui.unmount()
})

test('a turn freezes the walk, the gauge runs on its own loop, and the walk resumes after a victory pose', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const source = async () => String((await ui.find({ type: 'Svg' }))?.props.source)

  // Ten seconds of rest, then a turn starts: he stops ten seconds into the walk.
  await clock.set(10_000)
  await ui.redraw(WORKING)
  expect(await source()).toContain(walkAt(10))
  expect(await source()).toContain(fightAt(0))

  // Thirty seconds into the turn the walk has not moved, and the gauge's
  // 24-second loop is six seconds into its second round.
  await clock.set(40_000)
  await ui.redraw(WORKING)
  expect(await source()).toContain(walkAt(10))
  expect(await source()).toContain(fightAt(6))

  // The turn ends: a victory pose plays, and the walk resumes from where it stopped.
  await clock.set(41_000)
  await ui.redraw(BAND.props)
  const ended = await ui.find({ type: 'Svg' })
  expect(String(ended?.props.alt)).toContain('victory pose')
  expect(String(ended?.props.source)).toContain('class="v1"')
  expect(String(ended?.props.source)).toContain(walkAt(10))

  // Two seconds later the pose is still playing, two seconds in.
  await clock.set(43_000)
  await ui.redraw(BAND.props)
  expect(await source()).toContain('{animation-delay:-2s}')
  expect(await source()).toContain('class="v1"')

  // Once it has played he simply rests, and the walk has moved on.
  await clock.set(46_000)
  await ui.redraw(BAND.props)
  expect(await source()).not.toContain('class="v1"')
  expect(await source()).toContain(walkAt(15))
  await ui.unmount()
})

test('the first drawing at rest plays no victory pose', async ($, on) => {
  mock.clock(on, { now: 5_000 })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect(String((await ui.find({ type: 'Svg' }))?.props.source)).not.toContain('class="v1"')
  await ui.unmount()
})

test('the tokens the model generates raise his level, with a banner that fades', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  mock.store(on)
  answerWith(on, [900, 18_300])

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: WORKING })
  const svg = async () => ui.find({ type: 'Svg' })

  // Before any response the tooltip knows the level alone.
  expect(String((await svg())?.props.source)).toContain('<title>Clawd Strife · Level 1</title>')

  // 900 tokens: still level 1, no banner; the tooltip has the count.
  const first = await step($, 0)
  expect(first.usage?.output_tokens).toBe(900)
  await ui.redraw(WORKING)
  expect(String((await svg())?.props.alt)).toContain('level 1')
  expect(String((await svg())?.props.source)).not.toContain('class="lvup"')
  expect(String((await svg())?.props.source)).toContain('<title>Clawd Strife · Level 1\n900 tokens · next level at 1,200</title>')

  // 19,200 in all: level 5, and the banner rises.
  await clock.set(1_000)
  await step($, 1)
  await ui.redraw(WORKING)
  expect(String((await svg())?.props.alt)).toContain('level 5')
  expect(String((await svg())?.props.source)).toContain('class="lvup"')
  expect(String((await svg())?.props.source)).toContain('<title>Clawd Strife · Level 5\n19,200 tokens · next level at 30,000</title>')

  // Three seconds on, the banner is gone and the level stays.
  await clock.set(4_500)
  await ui.redraw(WORKING)
  expect(String((await svg())?.props.alt)).toContain('level 5')
  expect(String((await svg())?.props.source)).not.toContain('class="lvup"')
  await ui.unmount()
})

test('he falls asleep two minutes into a rest, at the next end of the band he reaches', () => {
  // Standing at the left end two minutes on: asleep there, on time.
  expect(sleepPlan(0)).toEqual({ after: 120, side: 'left' })
  // Walking right two minutes on (25 s into the loop): asleep once he arrives, 5 s later.
  expect(sleepPlan(25)).toEqual({ after: 125, side: 'right' })
  // Standing at the right end.
  expect(sleepPlan(35)).toEqual({ after: 120, side: 'right' })
  // Walking back left (55 s in): asleep once he is back at the left end.
  expect(sleepPlan(55)).toEqual({ after: 125, side: 'left' })
})

test('at rest a butterfly visits, he dozes off when left alone, and a turn wakes him with a start', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const svg = async () => ui.find({ type: 'Svg' })

  // Awake: the butterfly is part of the rest, and the drawing knows when he will doze off.
  expect(String((await svg())?.props.source)).toContain('class="flutter"')
  expect(String((await svg())?.props.source)).toContain('.awake{animation:awake 120s')
  expect(String((await svg())?.props.alt)).toContain('butterfly')

  // Two minutes and ten seconds on, drawn again: asleep.
  await clock.set(130_000)
  await ui.redraw(BAND.props)
  expect(String((await svg())?.props.alt)).toContain('asleep beside his planted sword')

  // A turn starts: a start first, and the walk stays where he fell asleep (two minutes in, the loop's start).
  await clock.set(131_000)
  await ui.redraw(WORKING)
  expect(String((await svg())?.props.alt)).toContain('woken with a start')
  expect(String((await svg())?.props.source)).toContain('class="startle"')
  expect(String((await svg())?.props.source)).toContain(walkAt(0))

  // A second later the start is over and he simply fights.
  await clock.set(132_000)
  await ui.redraw(WORKING)
  expect(String((await svg())?.props.source)).not.toContain('class="startle"')
  await ui.unmount()
})

test('a meadow while he rests, a city while he fights, with a fade when a turn starts and ends', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const source = async () => String((await ui.find({ type: 'Svg' }))?.props.source)

  // The first drawing at rest: the meadow alone, no fade.
  expect(await source()).toContain('class="meadow"')
  expect(await source()).not.toContain('class="city"')

  // A turn starts after the rest: the city fades in over the meadow.
  await clock.set(5_000)
  await ui.redraw(WORKING)
  expect(await source()).toContain('class="meadow"')
  expect(await source()).toContain('class="city"')
  expect(await source()).toContain('.city{animation:scene 1200ms')

  // Once the fade is over, the city alone.
  await clock.set(7_000)
  await ui.redraw(WORKING)
  expect(await source()).toContain('class="city"')
  expect(await source()).not.toContain('class="meadow"')

  // The turn ends: the meadow fades back in over the city, then shows alone.
  await clock.set(8_000)
  await ui.redraw(BAND.props)
  expect(await source()).toContain('.meadow{animation:scene 1200ms')
  expect(await source()).toContain('class="city"')
  await clock.set(10_000)
  await ui.redraw(BAND.props)
  expect(await source()).not.toContain('class="city"')
  await ui.unmount()
})

test('the level is saved across sessions and keeps growing', async ($, on) => {
  mock.clock(on, { now: 0 })
  // Earlier sessions left 19,200 tokens in the mod's store.
  mock.store(on, { tokens: 19_200 })
  answerWith(on, [10_800])
  // This hook stands for the engine beneath the plugin.
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: WORKING })
  expect(String((await ui.find({ type: 'Svg' }))?.props.alt)).toContain('level 5')

  // A response in this session adds to the saved count: 30,000 tokens, level 6.
  await step($, 0)
  await ui.redraw(WORKING)
  expect(String((await ui.find({ type: 'Svg' }))?.props.alt)).toContain('level 6')
  await ui.unmount()

  // A new session starts from what was saved: still level 6, 30,000 tokens.
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const next = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(String((await next.find({ type: 'Svg' }))?.props.alt)).toContain('level 6')
  expect(String((await next.find({ type: 'Svg' }))?.props.source)).toContain('30,000 tokens')
  await next.unmount()
})

test('the terminal and a survey leave the band to the engine', async ($, on) => {
  mock.clock(on, { now: 0 })

  // This hook stands for the engine's own drawing beneath the plugin.
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  const terminal = await $.ui.mount({ ...BAND, surface: 'terminal', props: WORKING })

  expect(await terminal.find({ type: 'Svg' })).toBeUndefined()
  expect((await terminal.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await terminal.unmount()

  const survey = await $.ui.mount({ ...BAND, surface: 'desktop', props: { ...BAND.props, hasSurvey: true } })

  expect(await survey.find({ type: 'Svg' })).toBeUndefined()
  expect((await survey.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await survey.unmount()
})

test('every drawing stays within the Svg size limit', async ($, on) => {
  const clock = mock.clock(on, { now: 0 })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: WORKING })
  const length = async () => String((await ui.find({ type: 'Svg' }))?.props.source).length

  // Fighting, then the victory pose, then resting.
  expect(await length()).toBeLessThan(131072)
  await clock.set(1_000)
  await ui.redraw(BAND.props)
  expect(await length()).toBeLessThan(131072)
  await clock.set(10_000)
  await ui.redraw(BAND.props)
  expect(await length()).toBeLessThan(131072)
  await ui.unmount()
})
