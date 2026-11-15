# Kittycord plugin porting report

Six plugins from Kittycord were ported to FluxCord. FluxCord is not affiliated with Kittycord.

- Upstream repository: https://github.com/KittyCord-Production/Kittycord
- Upstream commit: `320c20f3572035bb3a9382f3614003fe37e29716`
- Branch: `feat/kittycord-plugin-ports` (nothing committed, nothing injected, nothing published)

## Summary

| Upstream plugin | FluxCord plugin | Location | Desktop | Web | State |
|---|---|---|---|---|---|
| `massMover` | MassMover | `src/fluxplugin/massMover` | yes | yes | New port |
| `voiceFakeDetector` | VoiceFakeDetector | `src/plugins/VoiceFakeDetector` | yes | yes | Already in FluxCord, wording softened |
| `voiceCount` | VoiceCount | `src/plugins/VoiceCount` | yes | yes | Already in FluxCord, unchanged |
| `usageStats` | UsageStats | `src/fluxplugin/usageStats.desktop` | yes | no | New port, inert until a backend exists |
| `kittycordStudio` | FluxThemeStudio | `src/fluxplugin/fluxThemeStudio` | yes | yes | New port, server features replaced or dropped |
| `kittyMotion` | FluxMotion | `src/fluxplugin/fluxMotion` | yes | yes | New port |

## What needs your attention

1. **VoiceCount and VoiceFakeDetector were already ported.** Both existed in `src/plugins` (commit `59b3d6c0e`) with logic identical to upstream. A second copy in `src/fluxplugin` would have registered duplicate plugin names, so none was created. Their `authors` field credits `ewlle`, `kraethis` and `Sharp` and does not mention Kittycord. That field was left alone, and the upstream credit was added as a README in each folder.
2. **UsageStats sends nothing.** FluxCord has no stats backend, so `ENDPOINT` in `native.ts` is an empty string. While it is empty the plugin never prompts and never makes a request, which is exactly how upstream behaves with an unset endpoint. It does not point at Kittycord's server. `PRIVACY_POLICY.md` says FluxCord collects nothing. That stays true as shipped, and must be updated by whoever sets an endpoint.
3. **The theme gallery was not ported.** Browse, publish and like run on Kittycord's server with its own login. FluxCord has no equivalent, see FluxThemeStudio below.
4. **Nothing was tested inside a running Discord client.** The task forbade `pnpm inject`. Type checking, lint, both builds and bundle registration were verified. Menu rendering, settings pages, theme application and animations in a live client were not.
5. **FluxMotion and generated themes use `[class*="…"]` selectors**, which `.rules` forbids for plugin CSS. They are upstream's selectors, known to work there. Swapping them for `findCssClassesLazy` lookups means guessing module signatures that could not be checked without a live client.

## Per plugin

### MassMover

Original features kept: move everyone from the guild's other voice channels into the clicked channel, pull the clicked channel to you, push your channel to it, move only members holding a role, the delay slider, the Move Members permission gate on the `channel-context` menu.

Added for the requirements:

- Confirmation dialog before each run, with a setting to turn it off.
- Members who left voice or are already in the target are skipped.
- Stops if the target channel is deleted mid run.
- A 429 waits for Discord's `retry_after` and retries once; a second 429 stops the run.
- A 403 stops the run with a missing permission message.
- Only one run at a time.

API changes: the raw `/guilds/…/members/…` path became `Constants.Endpoints.GUILD_MEMBER`, channel type numbers became `ChannelType`, object style toasts became `showToast(text, Toasts.Type.*)`.

`.rules` lists automation of user actions under plugins that do not get merged. This one was ported because it was asked for; the description keeps upstream's warning that Discord can flag accounts for it.

### VoiceFakeDetector

Present before this work. Compared with upstream line by line: same `SPEAKING`, `VOICE_STATE_UPDATES` and `RTC_CONNECTION_VIDEO` handlers, same 1.5 s grace window, same fake camera check, same three indicator positions, and the voice row patch was already tightened for FluxCord. No polling, and no audio or video is captured.

Changed: tooltips now read "Possibly faking …", the notification title is "Possible fake voice state" and it says the mark is an indicator, not proof. The description says the same.

### VoiceCount

Present before this work and identical to upstream apart from the header and authors: a count pill next to voice and stage channels, `showUserLimit` and `hideEmpty` settings, red when full. Code unchanged, README added.

### UsageStats

Upstream collects a random install UUID and the 7 character git hash, sent to `<endpoint>/ping` at most once a day from the main process after consent. No account data.

Port:

- Upstream's `src/main/telemetry.ts`, IPC events and `VencordNative.kittycordTelemetry` became a plugin `native.ts`, so no core file changed.
- Consent is a normal boolean plugin setting, default off. The "already asked" flag is a private setting.
- The plugin is not enabled by default (upstream is). With a backend configured, enabling it asks once.
- The install ID is created on the first ping after consent, not before.
- Turning consent off aborts a request in flight and deletes the ID file. Disabling the plugin aborts a request in flight. Pings only start from the plugin, so a disabled plugin sends nothing.
- Desktop only: the request has to come from the main process.

### FluxThemeStudio

| Upstream feature | Port |
|---|---|
| Seven color palette with derived shades | Kept, same derivation math |
| Roundness, surface opacity, backdrop blur, sparkle backdrop | Kept |
| Live preview pane | Kept, sample text made neutral |
| Save & apply, edit, delete | Kept, delete now asks first |
| Disable a theme, reset the editor to defaults | Added |
| Custom background URL | Kept, loads directly instead of through Kittycord's image proxy, so the host must be allowed by FluxCord's CSP |
| Curated wallpapers | Dropped, hosted on Kittycord's server |
| Patterns | Replaced by four generated SVG patterns (dots, diagonal, grid, lattice) |
| Fonts | Replaced by four system font stacks, upstream downloads woff2 files from its server |
| Share to current chat with an import card | Kept, file type `.fluxtheme` |
| Send to a friend by DM | Dropped, posting in the open chat covers DMs |
| Export to file, import from file | Added |
| Community gallery | Dropped, needs Kittycord's server and login |
| Performance mode fallback | Dropped, it targets another Kittycord plugin. The reduced transparency fallback is kept |

`.kctheme` files import too; references to Kittycord hosted assets in them are discarded by the validator.

Themes are written as `FluxThemeStudio - <name>.theme.css` through `native.ts` on desktop (name regex, size cap, `ensureSafePath`) and `VencordNative.themes.uploadTheme` on Web, then toggled through `Settings.enabledThemes`, so they appear in the existing Themes tab. Imported files are treated as settings and validated; CSS inside a file is never used. The background URL validator rejects quotes, parentheses and backslashes so a link cannot break out of `url("…")`.

All Kittycord names, mascot text, emoji and the pink default palette were removed. CSS variables are `--fts-*`.

### FluxMotion

All upstream settings kept: style, direction, speed, easing, five surface toggles, reduced motion.

Changes:

- Upstream toggles about fifteen classes on `<html>`. The port sets CSS variables on the document element (the animation name per surface, offsets, opacity, scale), as `.rules` asks.
- `animation-fill-mode` is `backwards` instead of `both`. Upstream leaves a `transform` on the chat, modal and popout containers after the animation ends, which turns them into containing blocks for fixed position children.
- Settings changed while the plugin is off no longer touch the page.
- `stop()` removes the media query listener, the stylesheet and every variable.

## API replacement matrix

| Kittycord | FluxCord |
|---|---|
| `VencordNative.kittycordTelemetry`, `IpcEvents.*_TELEMETRY_CONSENT`, `src/main/telemetry.ts` | plugin `native.ts` via `VencordNative.pluginHelpers.UsageStats` |
| `@branding` (`BRAND_API`, `themeShareUrl`) | removed, no backend |
| `@kittycordplugins/_shared/kittyAuth`, `authHeaders` | removed with the gallery |
| `_shared/modal` wrappers | `@utils/modal` |
| `_shared/ShareFileModal`, `FriendPicker`, `dm.ts` | `UploadHandler.promptToUpload`, `saveFile`, `chooseFile` |
| `@components/Text` | `@components/BaseText` |
| `<input type="color">` | `ColorPicker` from `@webpack/common` |
| `showToast({ text, variant })` | `showToast(text, Toasts.Type.*)` |
| hard coded strings | `t(ar, en)` from `@utils/fluxI18n` |
| `kc-*` classes and `--kc-*` variables | `vc-fts-*`, `--fts-*`, `--vc-fluxmotion-*` |
| DataStore keys `Kittycord_Studio*` | `FluxThemeStudio_themes` |

No Kittycord global, runtime module or import remains. The only occurrences of the word in the bundle are the `authors` credit and the two legacy import identifiers (`.kctheme`, `kittycord-theme`).

## Files

New:

- `src/fluxplugin/massMover/` : `index.tsx`, `README.md`
- `src/fluxplugin/usageStats.desktop/` : `index.tsx`, `native.ts`, `README.md`
- `src/fluxplugin/fluxMotion/` : `index.tsx`, `style.css`, `README.md`
- `src/fluxplugin/fluxThemeStudio/` : `index.tsx`, `StudioModal.tsx`, `template.ts`, `store.ts`, `share.ts`, `native.ts`, `style.css`, `README.md`
- `src/plugins/VoiceCount/README.md`
- `src/plugins/VoiceFakeDetector/README.md`
- `THIRD_PARTY_NOTICES.md`
- `KITTYCORD_PLUGIN_PORTING_REPORT.md`

Modified:

- `src/plugins/VoiceFakeDetector/index.tsx` : wording only

No dependency was added. No core, build or settings file was touched.

## Licensing

Kittycord is GPL-3.0-or-later, the same license as FluxCord, and its files carry "Copyright (c) Vendicated and contributors". New files use the header the repository's ESLint rule enforces, which keeps that copyright line and the SPDX identifier. The four new plugins list `Kittycord` as author. Each plugin folder has a README with the source link and commit, and `THIRD_PARTY_NOTICES.md` collects them. `LICENSE` is unchanged.

## Privacy

- UsageStats: described above. Off by default, nothing sent as shipped.
- FluxThemeStudio: no network calls except downloading a shared theme attachment from Discord's CDN when you click its import card (host allowlist, 100 KB cap, no redirects, 15 s timeout). A shared file contains the theme settings and the sharer's username.
- VoiceFakeDetector: reads Discord's own voice events in memory only.
- MassMover, VoiceCount, FluxMotion: no storage beyond settings, no third party requests.

## Checks

| Check | Result |
|---|---|
| `pnpm testTsc` | 19 errors, all in files this work did not touch (for example `src/api/i18n.ts`, `src/plugins/fakeNitro`, `browser/VencordNativeStub.ts`). None in the ported plugins |
| ESLint on the six plugin folders | Clean. `--fix` was run on one new file only (`StudioModal.tsx`, import order) |
| `pnpm build` | Passes, one existing duplicate key warning in `src/api/i18n.ts` |
| `pnpm buildWeb` | Passes |
| Registration | Each of the six names appears exactly once in the desktop renderer bundle. Five appear in the web bundle and UsageStats is listed there as excluded for desktop. Both `native.ts` files are in the desktop main bundle |
| stylelint on the two plugin stylesheets | Clean |
| Theme generator | Run in isolation: output has balanced braces and parses in stylelint, invalid names, colors and roundness are rejected, a CSS injection attempt through the background URL is rejected, an upstream format theme imports with its hosted assets stripped |
| In client behaviour | Not tested |

Repository wide autofix, `pnpm inject` and publishing were not run.
