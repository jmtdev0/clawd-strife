// Clawd Strife's level, from the output tokens model responses generated, in
// every session since the mod was installed: it climbs fast at first and slower
// and slower after, as a square root does. Level 2 comes at 1,200 tokens, 5 at
// 19,200, 10 at 97,200, 50 at about 2.9 million and the top, 99, at about 11.5
// million.

export const MAX_LEVEL = 99
const TOKENS_PER_STEP = 1_200

export const levelFor = (tokens: number) =>
  Math.min(MAX_LEVEL, 1 + Math.floor(Math.sqrt(Math.max(0, tokens) / TOKENS_PER_STEP)))

/** The tokens a level starts at: the inverse of `levelFor`. */
export const tokensForLevel = (level: number) => TOKENS_PER_STEP * (Math.max(1, level) - 1) ** 2
