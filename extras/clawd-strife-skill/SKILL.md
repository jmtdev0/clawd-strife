---
name: clawd-strife
description: Load the Clawd Strife mod (Clawd dressed as a spiky-haired swordsman in the band above the prompt) into the current session. Use only when the user runs /clawd-strife.
disable-model-invocation: true
---

# Load Clawd Strife into this session

This skill expects the mod in `~/.claude/mods/clawd-strife` (on Windows, `%USERPROFILE%\.claude\mods\clawd-strife`). Every session that loads it shares the same level, because the token count is kept in the mod's own store. Load it by linking that folder into this session's mods folder; never copy it, so every session runs the same code.

1. Load the `plugin-authoring` skill with the Skill tool. Its text names this session's mods folder (`~/.claude/dev-mods/<session id>/`) and loading it starts the engine's watch on that folder. Use it only for that: do not write or change any mod.
2. If `<mods folder>/clawd-strife` already exists, tell the user Clawd Strife is already loaded in this session and stop.
3. Link the mod into the mods folder taken from step 1. On Windows, with PowerShell:

   ```powershell
   New-Item -ItemType Directory -Force "<mods folder>" | Out-Null
   New-Item -ItemType Junction -Path "<mods folder>\clawd-strife" -Target "$env:USERPROFILE\.claude\mods\clawd-strife"
   ```

   On macOS or Linux:

   ```sh
   mkdir -p "<mods folder>" && ln -s ~/.claude/mods/clawd-strife "<mods folder>/clawd-strife"
   ```

4. Check that `<mods folder>/clawd-strife/.claude-plugin/plugin.json` can be read through the link.
5. Tell the user in one or two lines that Clawd Strife appears above the prompt when this turn ends, and that if the app asks to turn on the mods written in this session, they should accept.

Do not edit any file under `~/.claude/mods/clawd-strife`.
