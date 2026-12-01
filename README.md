# Clawd Strife

A Claude Code mod that puts Clawd, dressed as a spiky-haired swordsman, in the band above the prompt.

![Clawd fighting soldiers in the city while the agent works, filling his gauge and landing a leaping slash on a squad](media/fight.gif)

- **While the agent works** he stands his ground in a city at night and fights soldiers in blue uniforms that march in one after another. A gauge over his head fills and, when it is full, he leaps and lands a big slash on a whole squad.
- **When a turn ends** he strikes a short victory pose.
- **At rest** he walks across a meadow by day with the sword on his shoulder. A butterfly perches on the tip of his sword now and then, and if you leave him alone for two minutes he plants the sword, sits down and falls asleep. A new turn wakes him with a start.
- **He levels up** with the output tokens the model generates, quickly at first and slower after (level 2 at 1,200 tokens, 10 at 97,200, 99 at about 11.5 million). The count is kept in the mod's own store, so the level is shared by every session and survives restarts. Hover over him to see his level and tokens.

<table>
  <tr>
    <td><img src="media/city.png" alt="Clawd swinging his sword at a soldier in the city at night"><br>While the agent works</td>
    <td><img src="media/meadow.png" alt="Clawd resting in the meadow with a butterfly on the tip of his sword"><br>At rest, with a butterfly on the sword</td>
  </tr>
  <tr>
    <td><img src="media/levelup.png" alt="Clawd raising his sword in a victory pose under a gold LV UP! banner"><br>Victory pose and level up</td>
    <td><img src="media/asleep.png" alt="Clawd asleep beside his planted sword"><br>Asleep after two minutes alone</td>
  </tr>
</table>

Everything is pixel art drawn as SVG by the mod's code. It draws on the desktop app, the editor and the mobile app; the terminal is left alone. With reduced motion turned on in the system, he holds still.

## Install

At the prompt of a terminal session:

```
/plugin install clawd-strife --marketplace jmtdev0/clawd-strife
```

Answer `y` to add the marketplace, then pick a scope (the user scope loads him in every session).

From a shell:

```
claude plugin install clawd-strife --marketplace jmtdev0/clawd-strife
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `jmtdev0/clawd-strife`, then Add plugin.

## Loading him only in some sessions

If you would rather call him in when you want him, clone this repository to `~/.claude/mods/clawd-strife` and copy `extras/clawd-strife-skill/SKILL.md` to `~/.claude/skills/clawd-strife/SKILL.md`. Then type `/clawd-strife` in any session: the skill links the mod into that session and he appears when the turn ends. All those sessions share the same level.

For a single terminal session you can also run:

```
claude --plugin-dir ~/.claude/mods/clawd-strife
```

## Development

```
claude plugin validate .
claude plugin test .
```

## Notes

A fan-made tribute; it is not affiliated with or endorsed by any game publisher.

## License

MIT
