# VoiceFakeDetector

Marks people in your voice channel whose reported voice state does not match what their client is doing: shown as self muted or self deafened while Discord still reports them speaking, or (optional) showing a camera icon without ever sending a video stream.

Detection only reads Discord's own `SPEAKING`, `VOICE_STATE_UPDATES` and `RTC_CONNECTION_VIDEO` events. No audio or video is recorded, stored or uploaded. A mark is an indicator, not proof: packet races and disabled incoming video can cause false positives.

## Attribution

Ported from the Kittycord `voiceFakeDetector` plugin, GPL-3.0-or-later.
Source: https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/voiceFakeDetector (commit `320c20f3572035bb3a9382f3614003fe37e29716`).
FluxCord is not affiliated with Kittycord.
