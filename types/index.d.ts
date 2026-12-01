/** Clawd Strife's level and when he last reached a new one, in `$.clock.now()`'s milliseconds. */
export type Rank = { level: number; at: number | null }

declare module 'claude-code' {
  interface PluginState {
    'clawd-strife': {
      /** Output tokens the session's model responses generated since the mod loaded. */
      tokens: number
      rank: Rank
    }
  }
}
