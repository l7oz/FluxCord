# UsageStats

Optional, anonymous install counting. Off by default: the plugin is not enabled out of the box and its consent toggle starts off.

## What is sent

After you agree, one `POST <endpoint>/ping` at most once every 24 hours with this body and nothing else:

```json
{ "id": "<random UUID generated on this machine>", "version": "<7 character git hash of the build>" }
```

No Discord token, password, user ID, message content or any other Discord data is read or sent. The request is made from the main process and the ID lives in `usageStats.json` inside the FluxCord data folder.

## Stopping

Turning the consent toggle off aborts any request in flight and deletes the ID file. Disabling the plugin aborts any request in flight and no further pings happen.

## Backend

`ENDPOINT` in `native.ts` is empty, because FluxCord does not run a stats backend. While it is empty the plugin never prompts and never makes a network request. Whoever sets it must also update `PRIVACY_POLICY.md`.

## Attribution

Ported from the Kittycord `usageStats` plugin and its `src/main/telemetry.ts`, GPL-3.0-or-later.
Source: https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/usageStats (commit `320c20f3572035bb3a9382f3614003fe37e29716`).
FluxCord is not affiliated with Kittycord and nothing is sent to Kittycord.
