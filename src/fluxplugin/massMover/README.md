# MassMover

Right click a voice channel to move everyone in the server's other voice channels into it, move only the members holding a certain role, or swap members between that channel and the one you are in.

Only shown when you have the Move Members permission. Every run asks for confirmation (can be turned off), skips members who already left voice, waits between moves, honours Discord's `retry_after` once and stops on a permission error.

## Attribution

Ported from the Kittycord `massMover` plugin, GPL-3.0-or-later.
Source: https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/massMover (commit `320c20f3572035bb3a9382f3614003fe37e29716`).
FluxCord is not affiliated with Kittycord.
