# FluxCord

[![Tests](https://github.com/l7oz/FluxCord/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/l7oz/FluxCord/actions/workflows/test.yml)
[![Latest release](https://img.shields.io/github/v/release/l7oz/FluxCord?style=flat)](https://github.com/l7oz/FluxCord/releases/latest)
[![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue?style=flat)](./LICENSE)

FluxCord is a Discord client mod built on [Vencord](https://github.com/Vendicated/Vencord) and [Equicord](https://github.com/Equicord/Equicord), with more than 550 plugins, a built-in theme system and full Arabic support.

[العربية](./README-ar.md)

## Features

- **Over 550 plugins** in three collections, all switchable from Settings → Plugins
- **Themes**: local theme files, online themes and QuickCSS, plus FluxThemeStudio for building a theme from a few colors without writing CSS
- **Arabic mode**: an Arabic interface for FluxCord's own settings and plugins, with correct right to left text
- **Desktop and Web**: works in the Discord desktop app (Stable, PTB, Canary) and as a browser extension or userscript
- **Settings backup**: back up and restore your plugin settings and themes

## Plugins

| Folder | Collection | Count |
|---|---|---|
| [`src/plugins`](./src/plugins) | Vencord plugins | 260 |
| [`src/equicordplugins`](./src/equicordplugins) | Equicord plugins | 196 |
| [`src/fluxplugin`](./src/fluxplugin) | FluxCord plugins | 130 |

Some plugins only exist on desktop or only on web, so the number you see in the client can be lower.

### New in 1.2.5

| Plugin | What it does |
|---|---|
| **FluxThemeStudio** | Build a theme from a color palette, roundness, blur and a sparkle backdrop with a live preview. Export, import and share themes in chat. |
| **FluxMotion** | Smooth transitions when switching channels, servers and settings pages and when opening modals and popouts. Respects reduced motion. |
| **MassMover** | Right click a voice channel to move everyone, or only one role, into it. Needs the Move Members permission and asks before moving. |
| **UsageStats** | Optional anonymous install counting. Off by default and sends nothing until a stats server exists. |

VoiceFakeDetector now labels its marks as indicators rather than proof. These plugins, along with VoiceCount, are ported from Kittycord; see [Credits](#credits).

## Installing

1. Download the installer from the [latest release](https://github.com/l7oz/FluxCord/releases/latest).
2. Close Discord and run the installer.
3. Pick the Discord install to patch and start Discord again.

To remove FluxCord, run the installer with `--uninstall`. After a Discord update, run it with `--repair` to apply FluxCord again.

## Building from source

### Requirements

- [Git](https://git-scm.com/download)
- [Node.js](https://nodejs.org/) 22 or newer
- pnpm: `npm i -g pnpm`

> [!WARNING]
> Do not use an admin or root terminal for the steps below. It can break your Discord or FluxCord install.

### Steps

```shell
git clone https://github.com/l7oz/FluxCord
cd FluxCord
pnpm install --frozen-lockfile
pnpm build
pnpm inject
```

`pnpm inject` downloads the installer and points Discord at your local build. Restart Discord after injecting. After later changes, run `pnpm build` again and restart Discord.

| Command | What it does |
|---|---|
| `pnpm build` | Build the desktop version into `dist/` |
| `pnpm watch` | Rebuild on every change |
| `pnpm buildWeb` | Build the browser extension and userscript into `dist/` |
| `pnpm inject` | Install your local build into Discord |
| `pnpm uninject` | Remove FluxCord from Discord |
| `pnpm repair` | Apply FluxCord again after a Discord update |
| `pnpm testTsc` | Type check the project |
| `pnpm lint` | Run ESLint |

For the web build, load the matching ZIP from `dist/` using your browser's guide for unpacked or custom extensions. The Firefox ZIP needs Firefox Developer Edition.

## Troubleshooting

**FluxCord does not show up after injecting, especially in PTB or Canary.**
Discord is moving Windows users to a new client called "phoenix". It does not load client mods. `pnpm inject` and `pnpm repair` switch Discord's launcher back to the Electron version, which FluxCord can load, and `pnpm uninject` undoes the switch. Run `pnpm repair`, then fully quit Discord from the system tray and start it again. If Discord no longer has an Electron version installed (no `app-*` folder in `%LOCALAPPDATA%\DiscordPTB`), FluxCord cannot load in it.

**Discord updated and FluxCord is gone.**
Run the installer with `--repair`, or `pnpm repair` for a source build.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). New plugins go in `src/fluxplugin/<pluginName>/index.tsx` and are picked up automatically.

## Credits

- [Vendicated](https://github.com/Vendicated) and contributors for [Vencord](https://github.com/Vendicated/Vencord)
- The [Equicord](https://github.com/Equicord/Equicord) team for the fork FluxCord builds on
- [Kittycord](https://github.com/KittyCord-Production/Kittycord) for the plugins listed in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). FluxCord is not affiliated with Kittycord.

## License

FluxCord is licensed under the [GNU General Public License v3.0 or later](./LICENSE).

## Disclaimer

Discord is a trademark of Discord Inc. and is mentioned only to describe what FluxCord works with. FluxCord is not affiliated with or endorsed by Discord Inc. Vencord is not connected to FluxCord, so all donation links go to Vendicated.

<details>
<summary>Using FluxCord violates Discord's Terms of Service</summary>

Client modifications are against Discord's Terms of Service.

Discord has generally not banned people just for using client mods, but plugins that automate actions or abuse the API can get an account flagged. MassMover, for example, warns about this before it runs.

If losing your account would be a disaster, do not use any client mod, FluxCord included. Also avoid posting screenshots that show FluxCord in servers where that could get you banned.

</details>
