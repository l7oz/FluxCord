# Third party notices

## Kittycord

Some FluxCord plugins are ported from Kittycord, a Discord client mod licensed under GPL-3.0-or-later (Copyright (c) Vendicated and contributors, and the Kittycord contributors).

Source: https://github.com/KittyCord-Production/Kittycord at commit `320c20f3572035bb3a9382f3614003fe37e29716`.

| FluxCord plugin | Location | Upstream plugin |
|---|---|---|
| MassMover | `src/fluxplugin/massMover` | [`massMover`](https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/massMover) |
| VoiceFakeDetector | `src/plugins/VoiceFakeDetector` | [`voiceFakeDetector`](https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/voiceFakeDetector) |
| VoiceCount | `src/plugins/VoiceCount` | [`voiceCount`](https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/voiceCount) |
| UsageStats | `src/fluxplugin/usageStats.desktop` | [`usageStats`](https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/usageStats) |
| FluxThemeStudio | `src/fluxplugin/fluxThemeStudio` | [`kittycordStudio`](https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/kittycordStudio) |
| FluxMotion | `src/fluxplugin/fluxMotion` | [`kittyMotion`](https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/kittyMotion) |

These ports are modified versions and are distributed under FluxCord's license, GPL-3.0-or-later (see `LICENSE`). FluxCord is not affiliated with or endorsed by Kittycord, and uses none of its branding, artwork or servers.

## ShowHiddenChannels (BetterDiscord)

The handling of channels Discord now hides server-side in `src/plugins/showHiddenChannels` (the obfuscated-channel notice, creation date and admin roles on the lock screen) follows [JustOptimize/ShowHiddenChannels v6.16](https://github.com/JustOptimize/ShowHiddenChannels/releases/tag/v6.16) (commit `8966eb2dde3100a35cfbade458ff73c4ea005fba`), licensed under GPL-3.0. FluxCord's plugin remains its own Vencord-based implementation.
