// Pixel-art sprite of Clawd Strife: Clawd dressed as a spiky-haired swordsman,
// with spiky blond hair, a dark sleeveless sweater, leather straps, a shoulder
// guard, baggy trousers, heavy boots and a huge sword. Built as SVG markup.
// One sprite unit is four CSS pixels; the body matches the Claude Code logo
// (a 12x8 body, slit eyes and side arms), as in hula-clawd.
//
// At rest he keeps the sword on his shoulder and, on a one-minute loop, now and
// then walks from one end of the band to the other. While the agent works he
// stands his ground and fights: soldiers in blue uniforms march in from the
// right, one after another, and he knocks each one flying; a gauge over his
// head fills and, when it is full, he leaps and lands a big slash on a whole
// squad. When a turn ends he strikes a short victory pose. His level shows over
// his head, and a banner rises when he reaches a new one.
//
// Idle, a butterfly visits him at each end of his walk and perches on the tip
// of his sword while he watches it, happy. Left alone for two minutes, he plants
// the sword at the next end he reaches, sits down beside it and falls asleep,
// Zzz; a turn starting wakes him with a start.

import { MAX_LEVEL, tokensForLevel } from './level'

export type Sprite = { source: string; alt: string }

/**
 * Clawd's level, how long ago he reached it in seconds when that is recent,
 * and the output tokens counted so far when known: what the tooltip says.
 */
export type Hud = { level: number; levelUp?: number; tokens?: number }

/**
 * Where Clawd falls asleep, if he is left alone: `after` seconds into the rest,
 * at that end of the band; `elapsed`, how far into the rest the drawing is.
 */
export type Sleep = { after: number; elapsed: number; side: 'left' | 'right' }

type Hand = 'left' | 'right'
type Eyes = 'open' | 'happy' | 'closed' | 'wide'
type Effect = 'aura' | 'slash' | 'fade' | 'big' | 'impact' | 'sparkle' | 'alert'
type Squad = 'stand' | 'flash' | 'fly'

type Pose = {
  /** Vertical shift of everything above the boots; a negative value lifts it. */
  bob: number
  /** Horizontal shift of everything above the trouser legs: leaning into a swing. */
  lean: number
  /** Horizontal shift of the eyes: where Clawd looks. */
  look: number
  /** How far each boot is off the ground, left then right. */
  lift: readonly [number, number]
  /** The hand holding the sword: the left rests it on the shoulder, the right swings it. */
  hand: Hand
  /** The sword's angle in degrees: 0 points right, a negative value points up. */
  angle: number
  /** The slits, or happy arcs, closed lines asleep, wide eyes on a start. */
  eyes?: Eyes
  /** The sword stands planted in the ground beside him, both arms down. */
  planted?: boolean
  effects?: readonly Effect[]
}

// Clawd's palette, read from the reference figure.
const BODY = '#d77757'
const EYE = '#1f1410'
const HAIR = '#f3d36b'
const HAIR_SHADE = '#d4ad45'
const HAIR_LIGHT = '#fff1a6'
const SWEATER = '#2b2f5c'
const RIB = '#232650'
const COLLAR = '#363b70'
const STRAP = '#5e3b22'
const STRAP_DARK = '#45291a'
const BELT = '#4b2f1c'
const BUCKLE = '#c8ccd2'
const PANTS = '#272a52'
const BOOT = '#2c2623'
const SOLE = '#16120f'
const CUFF = '#3a322d'
const STUD = '#9a938a'
const STEEL = '#8d939c'
const STEEL_DARK = '#4b4f57'
const STEEL_LIGHT = '#c3c8cf'
const BLADE = '#a8aeb6'
const BLADE_LIGHT = '#d9dde2'
const BLADE_DARK = '#6f757e'
const GUARD = '#5c5f66'
const GRIP = '#7b2b20'
const GRIP_LIGHT = '#a0453a'

// Effects, the gauge and the level.
const TRAIL = '#ffffff'
const TRAIL_TINT = '#bfe3ff'
const AURA = '#fff4c4'
const SPARKLE = '#fff7c2'
const DUST = '#d8d2c8'
const GAUGE_EDGE = '#0f0f1c'
const GAUGE_BG = '#3a3550'
const GAUGE_FILL = '#ff6f91'
const GAUGE_SHINE = '#ffb3c6'
const LABEL = '#e9ecff'
const LABEL_SHADOW = '#141428'
const LEVEL_UP = '#ffd54a'
const WING = '#ff9ad5'
const WING_LIGHT = '#ffd1ec'
const BUG = '#3a2a40'

// The soldiers' palette.
const UNIFORM = '#2f4f7f'
const ARMOR = '#8796ad'
const ARMOR_DARK = '#66748b'
const TROOPER_BELT = '#1d2433'
const TROOPER_BOOT = '#20242c'
const HELMETS = { a: ['#3b5a8a', '#2c4469'], b: ['#6b7480', '#525a64'] } as const
const VISOR = '#151a26'
const LENS = '#ff6a55'
const MASK = '#2a3346'
const GLOVE = '#1b1f27'
const GUN = '#3a3d44'
const GUN_DARK = '#25272c'
const STOCK = '#5a4632'
const FLASH = '#ffffff'

/** Clawd's own box in CSS pixels: 56 by 18 sprite units of four pixels. */
const UNIT = 4
const SPRITE_WIDTH = 56 * UNIT
export const HEIGHT = 18 * UNIT

/** The width asked for the drawing: the app narrows it to the band. */
export const BAND_WIDTH = 4096

/** The walking loop, and when each part of it starts, as a share of the loop. */
export const CYCLE_MS = 60_000
const WALK_RIGHT = 35
const AT_RIGHT = 50
const WALK_LEFT = 85

/** The fighting loop: the gauge fills, then the leaping slash plays. */
export const LIMIT_MS = 24_000
/** Where the gauge is full and where the leaping slash starts, as a share of the loop. */
const GAUGE_FULL = 76
const LIMIT_AT = 80

/** Two soldiers take turns, each marching in, taking a hit and flying off in 3.2 seconds. */
const TROOPER_MS = 6_400
/** Where a soldier stands to fight, and how far right he marches in from. */
const TROOPER_X = 34
const MARCH = 17

/** How long the victory pose lasts once a turn ends, and the level-up banner. */
export const VICTORY_MS = 2_800
export const LEVEL_UP_MS = 3_000

/** Where each hand holds the sword's grip, before bob and lean. */
const LEFT_HAND = [4.4, 10.4] as const
const RIGHT_HAND = [20.8, 11.2] as const
/** Where the planted sword's grip stands while he sleeps, the blade in the ground. */
const PLANTED = [24, 3] as const

/** The far corner of the blade, in the sword's own units: where its tip shines. */
const TIP = [25.9, -1.25] as const
/** Where the butterfly perches: on the blade's back edge near the tip, at rest. */
const PERCH = [24.9, 2.2] as const

/** How long Clawd rests before he falls asleep, at the least, and how long a start lasts. */
export const SLEEP_AFTER_MS = 120_000
export const WAKE_MS = 900

/**
 * When and where he falls asleep, given how far into the walking loop his rest
 * began, in seconds: two minutes on, or once he reaches the next end of the
 * band if he is walking then. The walk stops while he sleeps.
 */
export const sleepPlan = (walkAtStart: number): { after: number; side: 'left' | 'right' } => {
  const cycle = CYCLE_MS / 1000
  const [leaves, arrives, leavesBack] = [WALK_RIGHT, AT_RIGHT, WALK_LEFT].map(share => (share / 100) * cycle) as [number, number, number]
  const phase = (walkAtStart + SLEEP_AFTER_MS / 1000) % cycle
  const wait = phase >= leaves && phase < arrives ? arrives - phase : phase >= leavesBack ? cycle - phase : 0
  const at = (phase + wait) % cycle

  return { after: SLEEP_AFTER_MS / 1000 + wait, side: at >= arrives && at < leavesBack ? 'right' : 'left' }
}

const n = (value: number) => String(Number(value.toFixed(2)))

const rect = (x: number, y: number, w: number, h: number, fill: string, cls?: string) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${cls ? ` class="${cls}"` : ''}/>`

type Point = readonly [number, number]

const poly = (points: readonly Point[], fill: string, dx = 0, dy = 0) =>
  `<polygon points="${points.map(([x, y]) => `${n(x + dx)},${n(y + dy)}`).join(' ')}" fill="${fill}"/>`

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** A point of the sword, turned by its angle and placed at the hand. */
const turn = ([x, y]: Point, [px, py]: Point, angle: number): Point => {
  const a = radians(angle)

  return [px + x * Math.cos(a) - y * Math.sin(a), py + x * Math.sin(a) + y * Math.cos(a)]
}

/** A point at `radius` from the hand, at `angle` degrees. */
const around = ([px, py]: Point, radius: number, angle: number): Point => [
  px + radius * Math.cos(radians(angle)),
  py + radius * Math.sin(radians(angle)),
]

// ---------- The sword ----------

/** The sword along its own x axis, the grip's centre at the origin. */
const SWORD = [
  rect(-2.7, -0.55, 0.9, 1.1, STEEL_LIGHT),
  rect(-1.8, -0.42, 2.8, 0.84, GRIP),
  ...[-1.5, -0.8, -0.1, 0.6].map(x => rect(x, -0.42, 0.3, 0.84, GRIP_LIGHT)),
  poly([[1.9, -1.25], [25.9, -1.25], [23.4, 1.25], [1.9, 1.25]], BLADE),
  poly([[1.9, -1.25], [25.9, -1.25], [25.35, -0.7], [1.9, -0.7]], BLADE_LIGHT),
  poly([[1.9, 0.75], [23.9, 0.75], [23.4, 1.25], [1.9, 1.25]], BLADE_DARK),
  rect(1, -1.55, 0.9, 3.1, GUARD),
  ...[-1.05, -0.17, 0.7].map(y => rect(1.28, y, 0.35, 0.35, STEEL_LIGHT)),
].join('')

const sword = ([px, py]: Point, angle: number) =>
  `<g transform="translate(${n(px)} ${n(py)}) rotate(${n(angle)})">${SWORD}</g>`

// ---------- The hair ----------

// Spikes behind the head, in the shade colour, then the fringe in front.
const BACK_SPIKES: readonly (readonly Point[])[] = [
  [[5, 4.4], [6.6, 5.6], [2.4, 4.9]],
  [[16, 4.4], [19.2, 4.9], [19.6, 3.4]],
  [[17.6, 5], [19.2, 6.6], [19.6, 5.6]],
]
const FRONT_SPIKES: readonly (readonly Point[])[] = [
  [[5.2, 4.2], [8.2, 4], [3.6, 2.8]],
  [[7, 4], [10.4, 4], [8.2, 2.2]],
  [[9.6, 4], [13.4, 4], [12.2, 2]],
  [[12.8, 4], [16.6, 4.2], [17.4, 2.4]],
]
const HIGHLIGHTS: readonly (readonly Point[])[] = [
  [[7.8, 4], [9.2, 4], [8.3, 2.8]],
  [[10.6, 4], [12, 4], [11.9, 2.8]],
  [[14, 4], [15.6, 4], [16.4, 3]],
]
const FRINGE: readonly (readonly Point[])[] = [
  [[6.2, 5.6], [8.6, 5.6], [7.2, 7.3]],
  [[9.2, 5.6], [12.2, 5.6], [10.8, 7]],
  [[12.6, 5.6], [15, 5.6], [13.8, 6.9]],
]
const LOCKS: readonly (readonly Point[])[] = [
  [[5, 5.4], [6.4, 5.6], [5.4, 8.2]],
  [[17.6, 5.6], [19, 5.4], [18.6, 8.2]],
]

const hair = (dx: number, dy: number) =>
  [
    ...BACK_SPIKES.map(p => poly(p, HAIR_SHADE, dx, dy)),
    rect(5 + dx, 4 + dy, 14, 2, HAIR),
    ...FRONT_SPIKES.map(p => poly(p, HAIR, dx, dy)),
    ...HIGHLIGHTS.map(p => poly(p, HAIR_LIGHT, dx, dy)),
    ...FRINGE.map(p => poly(p, HAIR, dx, dy)),
    ...LOCKS.map(p => poly(p, HAIR_SHADE, dx, dy)),
  ].join('')

// ---------- The costume ----------

const eyes = (dx: number, dy: number, kind: Eyes) =>
  [8, 15]
    .map(x => {
      switch (kind) {
        case 'happy':
          return `<polyline points="${n(x - 0.1 + dx)},${n(8.5 + dy)} ${n(x + 0.5 + dx)},${n(7.7 + dy)} ${n(x + 1.1 + dx)},${n(8.5 + dy)}" fill="none" stroke="${EYE}" stroke-width="0.45"/>`
        case 'closed':
          return rect(x - 0.1 + dx, 8.3 + dy, 1.2, 0.4, EYE)
        case 'wide':
          return rect(x - 0.2 + dx, 6.6 + dy, 1.4, 2.6, EYE) + rect(x + 0.2 + dx, 7 + dy, 0.5, 0.5, '#ffffff')
        default:
          return rect(x + dx, 7 + dy, 1, 2, EYE, 'eye')
      }
    })
    .join('')

const torso = (dx: number, dy: number) =>
  [
    rect(6 + dx, 5 + dy, 12, 8, BODY),
    rect(6 + dx, 9.4 + dy, 12, 3.8, SWEATER),
    rect(6.4 + dx, 9.1 + dy, 11.2, 0.9, COLLAR),
    ...[7.6, 9.6, 11.6, 13.6, 15.6].map(x => rect(x + dx, 10.3 + dy, 0.3, 2.1, RIB)),
    // A strap across the chest with its buckle, and a strap down from the guard.
    poly([[6.6, 9.8], [7.6, 9.6], [11.4, 12.6], [10.4, 12.8]], STRAP, dx, dy),
    rect(8.3 + dx, 10.6 + dy, 1, 1, BUCKLE),
    rect(8.55 + dx, 10.85 + dy, 0.5, 0.5, STRAP_DARK),
    poly([[16.6, 10.4], [17.4, 10.5], [16.2, 12.6], [15.4, 12.5]], STRAP, dx, dy),
    // The belt and its big buckle, and the trousers' seat.
    rect(6 + dx, 12.3 + dy, 12, 0.8, BELT),
    rect(11.2 + dx, 12.1 + dy, 1.6, 1.2, BUCKLE),
    rect(11.6 + dx, 12.5 + dy, 0.8, 0.4, BELT),
    rect(6.2 + dx, 13.1 + dy, 11.6, 1.3, PANTS),
    // A pouch on the hip.
    rect(5 + dx, 12.5 + dy, 1.6, 1.7, STRAP),
    rect(5 + dx, 12.5 + dy, 1.6, 0.6, STRAP_DARK),
  ].join('')

/** The arms: one holds the sword, the other hangs; both hang when it is planted. */
const arms = (dx: number, dy: number, hand: Hand | null) =>
  [
    hand === 'left' ? rect(3.6 + dx, 9.4 + dy, 2.6, 2, BODY) : rect(3.8 + dx, 10.2 + dy, 2.4, 2, BODY),
    hand === 'right' ? rect(17.8 + dx, 10.2 + dy, 3.4, 2, BODY) : rect(17.8 + dx, 10.4 + dy, 2.4, 2, BODY),
    // The shoulder guard over the right arm, with two bolts.
    rect(17.2 + dx, 9 + dy, 3.8, 1.6, STEEL),
    rect(17.4 + dx, 9 + dy, 3.4, 0.35, STEEL_LIGHT),
    rect(17.2 + dx, 10.3 + dy, 3.8, 0.4, STEEL_DARK),
    rect(18.2 + dx, 8.5 + dy, 0.5, 0.5, STEEL_LIGHT),
    rect(19.6 + dx, 8.6 + dy, 0.5, 0.5, STEEL_LIGHT),
  ].join('')

/**
 * Trouser legs reach down to the boots, so no seam shows when he bobs; sitting
 * down, the seat comes down onto the boots and the legs vanish.
 */
const legs = (bob: number, lift: readonly [number, number]) =>
  [6.4, 12.8]
    .map((x, i) => {
      const height = 1.8 - bob - lift[i]!

      return height > 0 ? rect(x, 14 + bob, 4.8, height, PANTS) : ''
    })
    .join('')

const boots = (lift: readonly [number, number]) =>
  [6, 12.6]
    .map((x, i) => {
      const y = 15.6 - lift[i]!

      return [
        rect(x, y, 5.4, 2, BOOT),
        rect(x - 0.2, y + 1.8, 5.8, 0.6, SOLE),
        rect(x, y, 5.4, 0.7, CUFF),
        rect(x + 1.2, y + 0.15, 0.5, 0.5, STUD),
        rect(x + 3.4, y + 0.15, 0.5, 0.5, STUD),
      ].join('')
    })
    .join('')

// ---------- Effects ----------

/**
 * A swing's motion lines: thin arcs around the hand from one angle to another,
 * brightest where the blade's tip passed and fainter towards the hand.
 */
const sweep = (hand: Point, from: number, to: number, lines: readonly (readonly [number, number, number])[]) =>
  lines
    .map(([radius, width, opacity], i) => {
      const [x1, y1] = around(hand, radius, from)
      const [x2, y2] = around(hand, radius, to)

      return `<path d="M${n(x1)} ${n(y1)}A${radius} ${radius} 0 0 1 ${n(x2)} ${n(y2)}" stroke="${i === 0 ? TRAIL : TRAIL_TINT}" stroke-width="${n(width)}" stroke-opacity="${n(opacity)}" stroke-linecap="round"/>`
    })
    .join('')

/** Motion lines as radius, width and opacity: a swing, its fading tail, the big slash. */
const SLASH_LINES = [[25.4, 0.9, 0.9], [22.6, 0.6, 0.55], [19.8, 0.45, 0.3]] as const
const FADE_LINES = [[25.2, 0.5, 0.35], [22.4, 0.35, 0.2]] as const
const BIG_LINES = [[25.6, 1.2, 0.95], [23.4, 0.8, 0.7], [21.2, 0.6, 0.5], [19, 0.45, 0.3]] as const

const star = ([x, y]: Point, r: number, fill = SPARKLE) =>
  poly(
    [[x, y - r], [x + r / 4, y - r / 4], [x + r, y], [x + r / 4, y + r / 4], [x, y + r], [x - r / 4, y + r / 4], [x - r, y], [x - r / 4, y - r / 4]],
    fill,
  )

/** A glow gathering around him, with a few sparks. */
const aura = (dx: number, dy: number) =>
  [
    `<ellipse cx="${n(12 + dx)}" cy="${n(10.5 + dy)}" rx="10" ry="8.6" fill="${AURA}" fill-opacity=".1"/>`,
    `<ellipse cx="${n(12 + dx)}" cy="${n(10.5 + dy)}" rx="7.6" ry="6.6" fill="${AURA}" fill-opacity=".16"/>`,
    ...([[2.2, 6], [21.6, 4.4], [1.6, 13], [22.4, 14.6]] as const).map(([x, y]) => star([x + dx, y + dy], 0.9)),
  ].join('')

// Dust and debris where the big slash lands, and lines bursting from it.
const IMPACT = [
  ...[[39, 17.2, 1, 0.8], [41, 16.6, 1.2, 1.4], [43.5, 16.9, 1, 1.1], [45.5, 17.3, 1.2, 0.7], [46.8, 16.8, 0.8, 1.2]].map(
    ([x, y, w, h]) => rect(x!, y!, w!, h!, DUST),
  ),
  ...[[40.2, 15.2], [44, 14.6], [46.4, 15.4]].map(([x, y]) => rect(x!, y!, 0.5, 0.5, DUST)),
  `<g fill="none" stroke="${SPARKLE}" stroke-width=".4" shape-rendering="geometricPrecision">`,
  '<path d="M43 15.6L41.4 13.2"/><path d="M44.4 15.4L44.8 12.6"/><path d="M45.8 15.8L47.6 13.8"/>',
  '</g>',
].join('')

/** A gold "!" beside his head, with its shadow: woken with a start. */
const ALERT = [
  rect(21.15, 2.35, 0.9, 2.4, LABEL_SHADOW),
  rect(21.15, 5.15, 0.9, 0.9, LABEL_SHADOW),
  rect(20.9, 2.1, 0.9, 2.4, LEVEL_UP),
  rect(20.9, 4.9, 0.9, 0.9, LEVEL_UP),
].join('')

// ---------- The butterfly ----------

/** A butterfly, its body at the origin: wings open, then folded up. */
const WINGS_OPEN = [
  poly([[0, -0.2], [-1.1, -1.2], [-1.3, -0.1], [-0.4, 0.5]], WING),
  poly([[0, -0.2], [1.1, -1.2], [1.3, -0.1], [0.4, 0.5]], WING),
  poly([[-0.3, -0.2], [-0.9, -0.9], [-1, -0.3]], WING_LIGHT),
  poly([[0.3, -0.2], [0.9, -0.9], [1, -0.3]], WING_LIGHT),
  rect(-0.15, -0.8, 0.3, 1.2, BUG),
].join('')
const WINGS_SHUT = [
  poly([[0, -0.2], [-0.35, -1.3], [-0.5, 0.2]], WING),
  poly([[0, -0.2], [0.35, -1.3], [0.5, 0.2]], WING),
  rect(-0.15, -0.8, 0.3, 1.2, BUG),
].join('')

/** The butterfly at its perch, flapping; its flight path is the animation's. */
const BUTTERFLY = [
  `<g class="flutter"><g transform="translate(${PERCH[0]} ${PERCH[1]})">`,
  `<g class="bf bf1">${WINGS_OPEN}</g><g class="bf bf2">${WINGS_SHUT}</g>`,
  '</g></g>',
].join('')

// ---------- The soldiers ----------

/**
 * A soldier in a blue uniform, armoured vest and helmet with a visor, facing
 * left with his rifle levelled. `step` 1 or 2 is a marching step; `flash`
 * draws him white, the instant the blade hits.
 */
const soldier = (x: number, variant: 'a' | 'b', step: 0 | 1 | 2 = 0, flash = false) => {
  const c = (color: string) => (flash ? FLASH : color)
  const [helmet, brim] = HELMETS[variant]
  const [shiftL, shiftR] = step === 1 ? [-0.4, 0.3] : step === 2 ? [0.3, -0.4] : [0, 0]
  const [liftL, liftR] = step === 1 ? [0.3, 0] : step === 2 ? [0, 0.3] : [0, 0]

  return [
    rect(x + 0.8 + shiftL, 14.2, 2, 2.6 - liftL, c(UNIFORM)),
    rect(x + 3.8 + shiftR, 14.2, 2, 2.6 - liftR, c(UNIFORM)),
    rect(x + 0.6 + shiftL, 16.6 - liftL, 2.2, 1.4, c(TROOPER_BOOT)),
    rect(x + 3.6 + shiftR, 16.6 - liftR, 2.2, 1.4, c(TROOPER_BOOT)),
    rect(x + 0.4, 9.6, 5.8, 4.8, c(UNIFORM)),
    rect(x + 0.8, 10.2, 5, 3.2, c(ARMOR)),
    rect(x + 0.8, 12.6, 5, 0.8, c(ARMOR_DARK)),
    rect(x + 0.4, 13.5, 5.8, 0.6, c(TROOPER_BELT)),
    rect(x + 1.2, 5.8, 4.2, 0.6, c(helmet)),
    rect(x + 0.6, 6.2, 5.4, 3, c(helmet)),
    rect(x + 0.2, 8.6, 6.2, 0.6, c(brim)),
    rect(x + 0.6, 7.3, 3.4, 1, c(VISOR)),
    rect(x + 0.9, 7.5, 0.9, 0.4, c(LENS)),
    rect(x + 0.8, 9.2, 4.6, 0.6, c(MASK)),
    rect(x + 1.1, 11.2, 2, 1, c(STOCK)),
    rect(x - 3.8, 11, 4.8, 0.7, c(GUN)),
    rect(x - 4.2, 11.1, 0.5, 0.5, c(GUN_DARK)),
    rect(x - 0.6, 10.8, 2.6, 1.3, c(UNIFORM)),
    rect(x - 0.9, 10.9, 0.8, 1.1, c(GLOVE)),
  ].join('')
}

/** One soldier's turn: marching in, standing, the white flash of the hit. */
const trooper = (variant: 'a' | 'b') =>
  [
    `<g class="trooper t${variant}">`,
    `<g class="smarch"><g class="m m1">${soldier(TROOPER_X, variant, 1)}</g><g class="m m2">${soldier(TROOPER_X, variant, 2)}</g></g>`,
    `<g class="sstand">${soldier(TROOPER_X, variant)}</g>`,
    `<g class="shit">${soldier(TROOPER_X, variant, 0, true)}</g>`,
    '</g>',
  ].join('')

const TROOPERS = trooper('a') + trooper('b')

/** The squad the big slash takes out: lined up, struck, sent flying. */
const SQUAD_X = [30, 38.5, 47] as const
const SQUAD_VARIANTS = ['a', 'b', 'a'] as const
const SQUAD_FLIGHT = [[4, -5, 35], [5, -7, -40], [6, -4, 70]] as const

const squad = (kind: Squad) =>
  SQUAD_X.map((x, i) => {
    const variant = SQUAD_VARIANTS[i]!

    if (kind !== 'fly') {
      return soldier(x, variant, 0, kind === 'flash')
    }

    const [dx, dy, spin] = SQUAD_FLIGHT[i]!

    return `<g transform="translate(${dx} ${dy}) rotate(${spin} ${n(x + 1)} 12)" opacity=".75">${soldier(x, variant)}</g>`
  }).join('')

// ---------- Pixel lettering ----------

/** A 3x5 pixel font: the level and the level-up banner. */
const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  L: ['100', '100', '100', '100', '111'],
  V: ['101', '101', '101', '101', '010'],
  U: ['101', '101', '101', '101', '111'],
  P: ['111', '101', '111', '100', '100'],
  Z: ['111', '001', '010', '100', '111'],
  '!': ['010', '010', '010', '000', '010'],
}
const PIXEL = 0.4

/** Text in the pixel font, each row's runs of lit pixels as one rectangle. */
const pixels = (value: string, x: number, y: number, fill: string) => {
  let cursor = x
  const rects: string[] = []

  for (const char of value) {
    const glyph = GLYPHS[char]

    if (!glyph) {
      cursor += PIXEL * 2
      continue
    }

    glyph.forEach((row, r) => {
      for (const run of row.matchAll(/1+/g)) {
        rects.push(rect(cursor + (run.index ?? 0) * PIXEL, y + r * PIXEL, run[0].length * PIXEL, PIXEL, fill))
      }
    })
    cursor += PIXEL * 4
  }

  return rects.join('')
}

/** Lettering with a dark shadow, readable on light and dark themes alike. */
const lettering = (value: string, x: number, y: number, fill: string) =>
  pixels(value, x + 0.25, y + 0.25, LABEL_SHADOW) + pixels(value, x, y, fill)

const levelLabel = (level: number) => lettering(`LV ${level}`, 0.8, 0.3, LABEL)

const BANNER = [
  '<g class="lvup">',
  lettering('LV UP!', 9.8, 0.3, LEVEL_UP),
  star([9, 1.2], 0.7, LEVEL_UP),
  star([19.6, 1], 0.7, LEVEL_UP),
  '</g>',
].join('')

// ---------- Poses ----------

const pose = ({ bob, lean, look, lift, hand, angle, eyes: eyeKind = 'open', planted = false, effects = [] }: Pose) => {
  const has = (effect: Effect) => effects.includes(effect)
  const [hx, hy] = hand === 'left' ? LEFT_HAND : RIGHT_HAND
  // A planted sword stands where it was put, whatever he does.
  const grip: Point = planted ? PLANTED : [hx + lean, hy + bob]

  const front = [
    // Each swing's lines run from where the blade was a beat ago to where it is.
    has('slash') ? sweep(grip, -18, angle, SLASH_LINES) : '',
    has('fade') ? sweep(grip, -2, angle, FADE_LINES) : '',
    has('big') ? sweep(grip, -15, angle + 12, BIG_LINES) : '',
    has('sparkle') ? star(turn(TIP, grip, angle), 1.2) : '',
    has('impact') ? IMPACT : '',
  ].join('')

  return [
    has('aura') ? aura(lean, bob) : '',
    // The sword goes first: at rest its blade passes behind the head.
    sword(grip, angle),
    legs(bob, lift),
    boots(lift),
    torso(lean, bob),
    arms(lean, bob, planted ? null : hand),
    eyes(lean + look, bob, eyeKind),
    hair(lean, bob),
    front ? `<g fill="none" shape-rendering="geometricPrecision">${front}</g>` : '',
    has('alert') ? ALERT : '',
  ].join('')
}

const REST: Pose = { bob: 0, lean: 0, look: 0, lift: [0, 0], hand: 'left', angle: -18 }
const READY: Pose = { bob: 0, lean: 0, look: 1, lift: [0, 0], hand: 'right', angle: -6 }

/** Watching the butterfly on his sword's tip, delighted. */
const WATCH: Pose = { ...REST, look: 1, eyes: 'happy' }

/** Asleep beside the planted sword, sitting on his heels, breathing slowly. */
const SLEEPING: readonly Pose[] = [
  { ...REST, bob: 2.2, lean: 0.5, eyes: 'closed', planted: true, angle: 90 },
  { ...REST, bob: 2.45, lean: 0.5, eyes: 'closed', planted: true, angle: 90 },
]

/** Woken by a turn: a jump, wide eyes and a "!", sword already in hand. */
const STARTLED: Pose = { ...READY, bob: -1, lift: [1, 1], eyes: 'wide', effects: ['alert'] }

/** Four steps of a walk towards `direction` (1 is right), the sword on the shoulder. */
const walk = (direction: 1 | -1): readonly Pose[] => [
  { ...REST, look: direction, lift: [0.6, 0] },
  { ...REST, look: direction, bob: -0.4 },
  { ...REST, look: direction, lift: [0, 0.6] },
  { ...REST, look: direction, bob: -0.4 },
]

/** A four-beat swing: wind up, slash, follow through, back on guard. */
const FIGHT: readonly Pose[] = [
  { ...READY, angle: -18, lean: -0.5, bob: -0.3 },
  { ...READY, angle: -2, lean: 0.6, effects: ['slash'] },
  { ...READY, angle: 10, lean: 0.6, bob: 0.4, effects: ['fade'] },
  READY,
]

/** The leaping slash once the gauge is full: each beat's pose, length and squad. */
const LIMIT: readonly (readonly [Pose, number, Squad | null])[] = [
  [{ ...READY, angle: -16, lean: -0.5, bob: 0.5, effects: ['aura'] }, 800, 'stand'],
  [{ ...READY, angle: -15, bob: -2, lift: [2, 2], effects: ['aura'] }, 600, 'stand'],
  [{ ...READY, angle: 0, bob: -1, lift: [1, 1], effects: ['big'] }, 500, 'flash'],
  [{ ...READY, angle: 12, lean: 0.6, bob: 0.6, effects: ['impact'] }, 1500, 'fly'],
  [READY, 1400, null],
]

/** The victory pose once a turn ends, and how long each beat lasts. */
const VICTORY: readonly (readonly [Pose, number])[] = [
  [{ ...READY, angle: 0 }, 500],
  [{ ...READY, angle: -18, eyes: 'happy', effects: ['sparkle'] }, 500],
  [{ ...REST, eyes: 'happy', effects: ['sparkle'] }, VICTORY_MS - 1000],
]

// ---------- Animation ----------

/** Poses shown one after another, each a quarter of its loop. */
const frames = (kind: 'f' | 'w', poses: readonly Pose[]) =>
  poses.map((p, i) => `<g class="${kind} ${kind}${i + 1}">${pose(p)}</g>`).join('')

/**
 * Keyframes for beats laid end to end from `offset` (milliseconds into an
 * animation `total` long): each beat's layer shows only during its own beat.
 */
const beats = (name: string, durations: readonly number[], offset: number, total: number) => {
  let at = offset

  return durations
    .map((duration, i) => {
      const start = (at / total) * 100
      const end = ((at + duration) / total) * 100
      at += duration

      return `@keyframes ${name}${i + 1}{0%{opacity:0}${n(start)}%{opacity:1}${n(end)}%{opacity:0}100%{opacity:0}}`
    })
    .join('')
}

const BLINK = [
  '.eye{transform-box:fill-box;transform-origin:center;animation:blink 4s infinite}',
  '@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.25)}}',
].join('')

// Walk and swing frames: negative delays start each quarter in step.
const FRAMES = [
  '.w,.f{animation:frame .6s steps(1,end) infinite}',
  '.f{animation-duration:.8s}',
  '.w2{animation-delay:-.45s}.w3{animation-delay:-.3s}.w4{animation-delay:-.15s}',
  '.f2{animation-delay:-.6s}.f3{animation-delay:-.4s}.f4{animation-delay:-.2s}',
  '@keyframes frame{0%{opacity:1}25%{opacity:0}100%{opacity:0}}',
].join('')

// The walk: the track moves across the band, and one layer shows at a time.
// Percentages in the track's translation are of the whole drawing's width.
const WALK = [
  `.track{transform-box:view-box;animation:track ${CYCLE_MS}ms linear infinite}`,
  `@keyframes track{0%,${WALK_RIGHT}%{transform:translateX(0)}${AT_RIGHT}%,${WALK_LEFT}%{transform:translateX(calc(100% - ${SPRITE_WIDTH}px))}100%{transform:translateX(0)}}`,
  `.stay,.right,.left{animation:${CYCLE_MS}ms steps(1,end) infinite}`,
  '.stay{animation-name:stay}.right{animation-name:right}.left{animation-name:left}',
  `@keyframes stay{0%{opacity:1}${WALK_RIGHT}%{opacity:0}${AT_RIGHT}%{opacity:1}${WALK_LEFT}%{opacity:0}100%{opacity:0}}`,
  `@keyframes right{0%{opacity:0}${WALK_RIGHT}%{opacity:1}${AT_RIGHT}%{opacity:0}100%{opacity:0}}`,
  `@keyframes left{0%{opacity:0}${WALK_LEFT}%{opacity:1}100%{opacity:1}}`,
].join('')

// A soldier's turn as shares of the two soldiers' loop: marching in, standing,
// struck on the third swing's slash, then flying off. The second soldier runs
// half a loop behind. Translations are in sprite units, the drawing's own.
const share = (ms: number) => n((ms / TROOPER_MS) * 100)
const [MARCHED, STRUCK, FLOWN, GONE] = [1600, 1800, 2000, 2800].map(share)
const TROOPING = [
  `.trooper{transform-box:fill-box;transform-origin:center;animation:trooper ${TROOPER_MS}ms linear infinite}`,
  `@keyframes trooper{0%{transform:translate(${MARCH}px,0);opacity:1}${MARCHED}%{transform:translate(0,0)}${FLOWN}%{transform:translate(0,0);opacity:1}${GONE}%{transform:translate(12px,-10px) rotate(220deg);opacity:0}100%{transform:translate(12px,-10px) rotate(220deg);opacity:0}}`,
  `.smarch{animation:smarch ${TROOPER_MS}ms steps(1,end) infinite}@keyframes smarch{0%{opacity:1}${MARCHED}%{opacity:0}100%{opacity:0}}`,
  `.sstand{animation:sstand ${TROOPER_MS}ms steps(1,end) infinite}@keyframes sstand{0%{opacity:0}${MARCHED}%{opacity:1}${STRUCK}%{opacity:0}${FLOWN}%{opacity:1}100%{opacity:1}}`,
  `.shit{animation:shit ${TROOPER_MS}ms steps(1,end) infinite}@keyframes shit{0%{opacity:0}${STRUCK}%{opacity:1}${FLOWN}%{opacity:0}100%{opacity:0}}`,
  '.m{animation:march .4s steps(1,end) infinite}.m2{animation-delay:-.2s}',
  '@keyframes march{0%{opacity:1}50%{opacity:0}100%{opacity:0}}',
  `.tb,.tb .smarch,.tb .sstand,.tb .shit{animation-delay:-${TROOPER_MS / 2000}s}`,
].join('')

// The fighting loop: swings, soldiers and the filling gauge, then the leaping slash.
const LIMIT_CLASSES = LIMIT.map((_, i) => `.l${i + 1}`).join(',')
const FIGHTING = [
  `.fight,.gauge{animation:fight ${LIMIT_MS}ms steps(1,end) infinite}`,
  `@keyframes fight{0%{opacity:1}${LIMIT_AT}%{opacity:0}100%{opacity:0}}`,
  ...LIMIT.map((_, i) => `.l${i + 1}{animation:l${i + 1} ${LIMIT_MS}ms steps(1,end) infinite}`),
  beats('l', LIMIT.map(([, ms]) => ms), (LIMIT_AT / 100) * LIMIT_MS, LIMIT_MS),
  `.fill{transform-box:fill-box;transform-origin:left center;animation:fill ${LIMIT_MS}ms linear infinite}`,
  `@keyframes fill{0%{transform:scaleX(0)}${GAUGE_FULL}%{transform:scaleX(1)}100%{transform:scaleX(1)}}`,
  // Two gentle pulses once the gauge is full.
  `.glow{opacity:0;animation:glow ${LIMIT_MS}ms linear infinite}`,
  `@keyframes glow{0%,${GAUGE_FULL}%{opacity:0}${GAUGE_FULL + 0.8}%{opacity:.45}${GAUGE_FULL + 1.6}%{opacity:0}${GAUGE_FULL + 2.4}%{opacity:.45}${GAUGE_FULL + 3.2}%{opacity:0}100%{opacity:0}}`,
  TROOPING,
  // While he fights he stands where the walk left him.
  '.track{animation-play-state:paused}',
].join('')

// The victory pose plays once, then the resting pose shows.
const VICTORY_CLASSES = VICTORY.map((_, i) => `.v${i + 1}`).join(',')
const VICTORIOUS = [
  ...VICTORY.map((_, i) => `.v${i + 1}{animation:v${i + 1} ${VICTORY_MS}ms steps(1,end) 1 both}`),
  beats('v', VICTORY.map(([, ms]) => ms), 0, VICTORY_MS),
  `.after{animation:after ${VICTORY_MS}ms steps(1,end) 1 both}`,
  '@keyframes after{0%{opacity:0}100%{opacity:1}}',
].join('')

// The level-up banner rises over his head and fades, once.
const LEVELLING = [
  `.lvup{animation:lvup ${LEVEL_UP_MS}ms linear 1 both}`,
  '@keyframes lvup{0%{transform:translateY(1.8px);opacity:0}10%{opacity:1}70%{opacity:1}100%{transform:translateY(0);opacity:0}}',
].join('')

// Idle at each end of the walk: a butterfly flies in, perches on the sword's
// tip while Clawd watches it, happy, and flies off. Shares of the walking loop:
// it visits from 5 to 15 seconds in (the left end) and 36 to 46 (the right end).
const IDLE = [
  `.rp,.rw,.flutter{animation:${CYCLE_MS}ms steps(1,end) infinite}`,
  '.rp{animation-name:rp}.rw{animation-name:rw}',
  '@keyframes rp{0%{opacity:1}13.33%{opacity:0}21.67%{opacity:1}65%{opacity:0}73.33%{opacity:1}100%{opacity:1}}',
  '@keyframes rw{0%{opacity:0}13.33%{opacity:1}21.67%{opacity:0}65%{opacity:1}73.33%{opacity:0}100%{opacity:0}}',
  '.flutter{animation-name:flutter;animation-timing-function:linear}',
  '@keyframes flutter{0%,8.33%{transform:translate(14px,4px);opacity:0}8.34%{opacity:1}10.83%{transform:translate(7px,-1.5px);opacity:1}',
  '13.33%,21.67%{transform:translate(0,0);opacity:1}25%{transform:translate(10px,-3px);opacity:0}59.99%{transform:translate(14px,4px);opacity:0}',
  '60%{opacity:1}62.5%{transform:translate(7px,-1.5px);opacity:1}65%,73.33%{transform:translate(0,0);opacity:1}',
  '76.67%{transform:translate(10px,-3px);opacity:0}100%{transform:translate(14px,4px);opacity:0}}',
  '.bf{animation:flap .35s steps(1,end) infinite}.bf2{animation-delay:-.175s}',
  '@keyframes flap{0%{opacity:1}50%{opacity:0}100%{opacity:0}}',
].join('')

// Asleep: slow breathing, Zs drifting up from his head, and the bed placed at
// the end of the band where he fell asleep.
const SLEEPY = [
  '.zz{animation:breathe 2.4s steps(1,end) infinite}.zz2{animation-delay:-1.2s}',
  '@keyframes breathe{0%{opacity:1}50%{opacity:0}100%{opacity:0}}',
  '.z{animation:drift 3s linear infinite}.z2{animation-delay:-1s}.z3{animation-delay:-2s}',
  '@keyframes drift{0%{transform:translate(0,0);opacity:0}15%{opacity:1}80%{opacity:1}100%{transform:translate(2.5px,-3.5px);opacity:0}}',
  `.far{transform-box:view-box;transform:translateX(calc(100% - ${SPRITE_WIDTH}px))}`,
].join('')

/** The awake drawing gives way to the sleeping one, once, when he falls asleep. */
const dozing = ({ after, elapsed }: Sleep) =>
  [
    `.awake{animation:awake ${n(after)}s steps(1,end) 1 both}@keyframes awake{0%{opacity:1}100%{opacity:0}}`,
    `.sleep{animation:asleep ${n(after)}s steps(1,end) 1 both}@keyframes asleep{0%{opacity:0}100%{opacity:1}}`,
    `.awake,.sleep{animation-delay:-${n(elapsed)}s}`,
  ].join('')

/** The start plays once at the beginning of a turn that woke him, then the fight shows. */
const startled = (startle: number) =>
  [
    `.startle{animation:startle ${WAKE_MS}ms steps(1,end) 1 both}@keyframes startle{0%{opacity:1}100%{opacity:0}}`,
    `.woke{animation:woke ${WAKE_MS}ms steps(1,end) 1 both}@keyframes woke{0%{opacity:0}100%{opacity:1}}`,
    `.startle,.woke{animation-delay:-${n(startle)}s}`,
  ].join('')

// With reduced motion Clawd stays at the left end, still: resting, or on guard
// facing one soldier; no butterfly and no dozing off.
const STILL_ANIMATIONS =
  '.track,.stay,.right,.left,.w,.f,.eye,.fight,.gauge,.fill,.glow,.after,.trooper,.smarch,.sstand,.shit,.m,.lvup,.rp,.rw,.flutter,.bf,.awake,.sleep,.zz,.z,.startle,.woke,.meadow,.city,.clouds,.reactors,.smoke'
const HIDDEN = '.right,.left,.gauge,.glow,.f1,.f2,.f3,.tb,.smarch,.shit,.lvup,.rw,.flutter,.sleep,.startle'
const REDUCED = [
  '@media (prefers-reduced-motion:reduce){',
  `${STILL_ANIMATIONS},${LIMIT_CLASSES},${VICTORY_CLASSES}{animation:none}`,
  `${HIDDEN},${LIMIT_CLASSES},${VICTORY_CLASSES}{opacity:0}}`,
].join('')

const GAUGE = [
  rect(8.2, 0.2, 9.5, 1.3, GAUGE_EDGE),
  rect(8.5, 0.45, 8.9, 0.8, GAUGE_BG),
  rect(8.5, 0.45, 8.9, 0.8, GAUGE_FILL, 'fill'),
  rect(8.5, 0.45, 8.9, 0.3, GAUGE_SHINE, 'fill'),
  rect(8.2, 0.2, 9.5, 1.3, '#ffffff', 'glow'),
].join('')

const WALKING = `<g class="right">${frames('w', walk(1))}</g><g class="left">${frames('w', walk(-1))}</g>`

const FIGHT_LAYERS = [
  `<g class="fight">${TROOPERS}${frames('f', FIGHT)}</g>`,
  ...LIMIT.map(([p, , kind], i) => `<g class="l${i + 1}">${kind ? squad(kind) : ''}${pose(p)}</g>`),
].join('')

/** At rest, the plain pose and the one watching the butterfly, taking turns. */
const REST_POSES = `<g class="rp">${pose(REST)}</g><g class="rw">${pose(WATCH)}</g>`

const RESTING_LAYERS = `<g class="stay">${REST_POSES}${BUTTERFLY}</g>${WALKING}`

const VICTORY_LAYERS = [
  '<g class="stay">',
  ...VICTORY.map(([p], i) => `<g class="v${i + 1}">${pose(p)}</g>`),
  `<g class="after">${REST_POSES}</g>`,
  BUTTERFLY,
  '</g>',
  WALKING,
].join('')

const ZZZ = [1, 2, 3].map(i => `<g class="z z${i}">${lettering('Z', 20.2, 3.8, LABEL)}</g>`).join('')
const SLEEP_LAYERS = SLEEPING.map((p, i) => `<g class="zz zz${i + 1}">${pose(p)}</g>`).join('') + ZZZ

// ---------- Scenery ----------
//
// Behind Clawd, across the whole band and still while he walks: a meadow by day
// while he rests, an industrial city at night while he fights. Each landscape is
// a tile repeated by an SVG pattern, so it costs the same at any band width.
// Coordinates here are CSS pixels; the ground is the band's bottom edge.

/** Wider than any band, so a drifting layer never shows its end. */
const OVERSCAN = BAND_WIDTH + 480

const tile = (id: string, width: number, content: string) =>
  `<pattern id="${id}" width="${width}" height="${HEIGHT}" patternUnits="userSpaceOnUse">${content}</pattern>`

/** A band-wide layer filled with one of the patterns or gradients. */
const layer = (fill: string, cls?: string, width: number | string = '100%') =>
  `<rect x="0" y="0" width="${width}" height="${HEIGHT}" fill="url(#${fill})"${cls ? ` class="${cls}"` : ''}/>`

const MEADOW_DEFS = [
  '<linearGradient id="cs-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fbfd6"/><stop offset="1" stop-color="#dce8e4"/></linearGradient>',
  tile(
    'cs-clouds',
    480,
    [[60, 14, 22, 6], [82, 11, 14, 6], [250, 20, 26, 6], [272, 17, 14, 5], [400, 10, 18, 5]]
      .map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#ffffff" fill-opacity=".75"/>`)
      .join(''),
  ),
  tile(
    'cs-mountains',
    480,
    [
      '<polygon points="0,46 40,32 75,40 120,20 165,38 210,28 260,42 300,24 350,36 395,22 440,38 480,46 480,72 0,72" fill="#a8b9c8"/>',
      '<polygon points="120,20 112,26 128,26" fill="#eef3f6"/><polygon points="300,24 293,29 307,29" fill="#eef3f6"/><polygon points="395,22 387,28 403,28" fill="#eef3f6"/>',
    ].join(''),
  ),
  tile('cs-hills', 360, '<path d="M0 56Q60 46 120 53T240 51T360 56V72H0Z" fill="#9dbd8c"/>'),
  tile(
    'cs-grass',
    48,
    [
      '<rect x="0" y="64" width="48" height="8" fill="#82a96c"/>',
      '<polygon points="4,64 6,59 8,64" fill="#6f9a5c"/><polygon points="20,64 23,58 25,64" fill="#6f9a5c"/><polygon points="38,64 40,60 42,64" fill="#6f9a5c"/>',
      '<rect x="12" y="66" width="2" height="2" fill="#f3a6c8"/><rect x="31" y="68" width="2" height="2" fill="#f6e08a"/>',
    ].join(''),
  ),
].join('')

const MEADOW = [
  '<g class="meadow">',
  layer('cs-day'),
  layer('cs-clouds', 'clouds', OVERSCAN),
  layer('cs-mountains'),
  layer('cs-hills'),
  layer('cs-grass'),
  '</g>',
].join('')

/** Tall buildings on the raised plate, as x, top and width; they stand on it at y 26. */
const PLATE_TOWERS = [[30, 14, 18], [70, 8, 10], [150, 12, 24], [240, 6, 12], [300, 16, 20], [350, 10, 14]] as const
/** The far skyline under the plate, as x, top and width; it reaches the ground. */
const SKYLINE = [[0, 40, 30], [34, 30, 22], [60, 44, 26], [90, 34, 18], [112, 24, 14], [130, 38, 28], [162, 30, 20], [186, 42, 24], [214, 28, 16], [234, 36, 30], [268, 32, 22]] as const
const STACKS = [108, 268] as const

const CITY_DEFS = [
  '<linearGradient id="cs-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11162a"/><stop offset=".75" stop-color="#262b42"/><stop offset="1" stop-color="#3a3850"/></linearGradient>',
  tile(
    'cs-stars',
    200,
    [[12, 5], [47, 12], [83, 3], [121, 9], [158, 6], [186, 14]].map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#e8ecff" fill-opacity=".6"/>`).join(''),
  ),
  tile(
    'cs-skyline',
    300,
    [
      ...SKYLINE.map(([x, top, w]) => `<rect x="${x}" y="${top}" width="${w}" height="${HEIGHT - top}" fill="#242b42"/>`),
      // A few lit windows.
      ...SKYLINE.flatMap(([x, top, w], i) => [0, 1].map(k => `<rect x="${x + 3 + ((i * 7 + k * 9) % Math.max(1, w - 6))}" y="${top + 4 + k * 7}" width="2" height="2" fill="#cfae5a" fill-opacity=".5"/>`)),
    ].join(''),
  ),
  tile(
    'cs-plate',
    400,
    [
      ...PLATE_TOWERS.map(([x, top, w]) => `<rect x="${x}" y="${top}" width="${w}" height="${26 - top}" fill="#343c56"/>`),
      ...PLATE_TOWERS.flatMap(([x, top, w]) => [`<rect x="${x + 2}" y="${top + 3}" width="2" height="2" fill="#f0d27a" fill-opacity=".7"/>`, `<rect x="${x + w - 4}" y="${top + 8}" width="2" height="2" fill="#f0d27a" fill-opacity=".5"/>`]),
      ...STACKS.flatMap(x => [`<rect x="${x}" y="2" width="6" height="24" fill="#30374b"/>`, `<rect x="${x}" y="2" width="6" height="1.5" fill="#e0574a"/>`]),
      '<rect x="0" y="26" width="400" height="5" fill="#353d55"/><rect x="0" y="26" width="400" height="1" fill="#4a5472"/>',
      ...Array.from({ length: 10 }, (_, k) => `<rect x="${10 + k * 40}" y="31.5" width="2" height="1" fill="#f0d27a"/>`),
      '<rect x="40" y="31" width="8" height="41" fill="#232a3c"/><rect x="240" y="31" width="8" height="41" fill="#232a3c"/>',
      // The slums under the plate, a few warm lights.
      ...[[90, 50], [130, 58], [190, 46], [300, 54], [350, 60]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2" height="2" fill="#e9b25a" fill-opacity=".6"/>`),
      '<rect x="0" y="66" width="400" height="6" fill="#161a24"/><rect x="0" y="66" width="400" height="1" fill="#2b3144"/>',
    ].join(''),
  ),
  // The reactors' green glow at the stacks' feet, and their smoke.
  tile('cs-reactors', 400, STACKS.map(x => `<ellipse cx="${x + 3}" cy="26" rx="11" ry="3.5" fill="#7dffb4" fill-opacity=".55"/>`).join('')),
  tile('cs-smoke', 400, STACKS.map(x => `<ellipse cx="${x + 4}" cy="1" rx="4.5" ry="2.5" fill="#5e6479" fill-opacity=".6"/>`).join('')),
].join('')

const CITY = [
  '<g class="city">',
  layer('cs-night'),
  layer('cs-stars'),
  layer('cs-skyline'),
  layer('cs-plate'),
  layer('cs-reactors', 'reactors'),
  layer('cs-smoke', 'smoke'),
  '</g>',
].join('')

/** How long the scenery takes to change from one landscape to the other. */
export const SCENE_FADE_MS = 1_200

const SCENERY_CSS = [
  '.clouds{animation:clouds 120s linear infinite}@keyframes clouds{from{transform:translateX(0)}to{transform:translateX(-480px)}}',
  '.reactors{animation:reactors 3s ease-in-out infinite}@keyframes reactors{0%,100%{opacity:.55}50%{opacity:1}}',
  '.smoke{animation:smoke 5s linear infinite}@keyframes smoke{0%{transform:translateY(4px);opacity:0}30%{opacity:.8}100%{transform:translateY(-3px);opacity:0}}',
].join('')

/**
 * The scenery: the landscape for now, fading in over the other one when the
 * change happened `fade` seconds ago and is still under way.
 */
const scenery = (now: 'meadow' | 'city', fade?: number) => {
  const isFading = fade !== undefined && fade * 1000 < SCENE_FADE_MS
  const [under, over] = now === 'city' ? [MEADOW, CITY] : [CITY, MEADOW]

  return {
    layer: `<defs>${MEADOW_DEFS}${CITY_DEFS}</defs>${isFading ? under : ''}${over}`,
    css:
      SCENERY_CSS +
      (isFading
        ? `.${now}{animation:scene ${SCENE_FADE_MS}ms ease-out 1 both;animation-delay:-${n(fade)}s}@keyframes scene{0%{opacity:0}100%{opacity:1}}`
        : ''),
  }
}

const CSS = BLINK + FRAMES + WALK

/** The level-up banner and its delay, when a new level was reached recently. */
const banner = ({ levelUp }: Hud) =>
  levelUp !== undefined && levelUp * 1000 < LEVEL_UP_MS
    ? { layer: BANNER, css: LEVELLING + `.lvup{animation-delay:-${n(levelUp)}s}` }
    : { layer: '', css: '' }

/** A count with thousands separators: 34560 is "34,560". */
const thousands = (count: number) => String(Math.round(count)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

/**
 * What hovering over Clawd shows: his level and, when the count is known, the
 * tokens so far and where the next level starts.
 */
export const tooltip = ({ level, tokens }: Hud) => {
  const heading = `Clawd Strife · Level ${level}`

  if (tokens === undefined) {
    return heading
  }

  const progress = level >= MAX_LEVEL ? 'max level' : `next level at ${thousands(tokensForLevel(level + 1))}`

  return `${heading}\n${thousands(tokens)} tokens · ${progress}`
}

/**
 * The walking track: Clawd's layers in sprite units, moved across the band by
 * the walk. Its title is the tooltip shown while the pointer is over him.
 */
const track = (layers: string, hud: Hud) =>
  `<g class="track"><title>${tooltip(hud)}</title><g transform="scale(${UNIT})">${layers}</g></g>`

/** Where he sleeps: at the end of the band he reached, with the same tooltip. */
const bed = (side: Sleep['side'], hud: Hud) =>
  `<g class="bed${side === 'right' ? ' far' : ''}"><title>${tooltip(hud)}</title><g transform="scale(${UNIT})">${SLEEP_LAYERS}${levelLabel(hud.level)}</g></g>`

/** The whole drawing, its animations started the given seconds in. */
const svg = (body: string, css: string) =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="${HEIGHT}" shape-rendering="crispEdges">`,
    `<style>${CSS}${css}${REDUCED}</style>`,
    body,
    '</svg>',
  ].join('')

const walkDelay = (walk: number) => `.track,.stay,.right,.left,.rp,.rw,.flutter{animation-delay:-${n(walk)}s}`

/**
 * Fighting while the agent works. `walk` is how far into the walking loop he
 * stopped, `fight` how long he has been fighting, both in seconds. `startle`
 * is how long ago a turn woke him, when it did; `fade`, how long ago the
 * scenery began changing to the city, when a rest gave way to this turn.
 */
export const fighting = (walk: number, fight: number, hud: Hud, scene: { startle?: number; fade?: number } = {}): Sprite => {
  const { startle, fade } = scene
  const levelUp = banner(hud)
  const backdrop = scenery('city', fade)
  const delay = `.fight,.gauge,.fill,.glow,${LIMIT_CLASSES}{animation-delay:-${n(fight % (LIMIT_MS / 1000))}s}`
  const isStartled = startle !== undefined && startle * 1000 < WAKE_MS
  const layers = `${FIGHT_LAYERS}<g class="gauge">${GAUGE}${levelLabel(hud.level)}</g>${levelUp.layer}`

  return {
    source: svg(
      backdrop.layer + track(isStartled ? `<g class="woke">${layers}</g><g class="startle">${pose(STARTLED)}</g>` : layers, hud),
      backdrop.css + FIGHTING + walkDelay(walk) + delay + levelUp.css + (isStartled ? startled(startle) : ''),
    ),
    alt: `Clawd Strife at level ${hud.level}: Clawd with spiky blond hair, a dark sleeveless sweater and a huge sword, ${isStartled ? 'woken with a start, then ' : ''}fighting soldiers in blue uniforms while the agent works; a gauge over his head fills and he lands a big leaping slash`,
  }
}

/**
 * Resting while no turn runs. `walk` is how far into the walking loop, in
 * seconds. `victory`, how long ago the last turn ended, plays the victory pose
 * while that is recent, as `fade` changes the scenery back to the meadow;
 * `sleep` says when and where he falls asleep.
 */
export const resting = (walk: number, hud: Hud, idle: { victory?: number; sleep?: Sleep; fade?: number } = {}): Sprite => {
  const { victory, sleep, fade } = idle
  const levelUp = banner(hud)
  const backdrop = scenery('meadow', fade)
  const isVictorious = victory !== undefined && victory * 1000 < VICTORY_MS
  const isAsleep = sleep !== undefined && sleep.elapsed >= sleep.after
  const awake = track((isVictorious ? VICTORY_LAYERS : RESTING_LAYERS) + levelLabel(hud.level) + levelUp.layer, hud)
  const css = [
    backdrop.css,
    isVictorious ? VICTORIOUS + `.after,${VICTORY_CLASSES}{animation-delay:-${n(victory)}s}` : '',
    IDLE,
    walkDelay(walk),
    levelUp.css,
    sleep ? SLEEPY + dozing(sleep) : '',
  ].join('')

  return {
    source: svg(backdrop.layer + (sleep ? `<g class="awake">${awake}</g><g class="sleep">${bed(sleep.side, hud)}</g>` : awake), css),
    alt: isAsleep
      ? `Clawd Strife at level ${hud.level}, asleep beside his planted sword, Zzz`
      : `Clawd Strife at level ${hud.level}${isVictorious ? ' striking a victory pose with his huge sword, then' : ','} resting with it on his shoulder, walking across now and then and watching a butterfly land on its tip`,
  }
}
