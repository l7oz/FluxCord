# FluxThemeStudio

Build a Discord theme from a few colors without writing CSS.

- Seven palette colors (background, three accents, accent light, text, muted) with derived surface shades
- Roundness, surface opacity, backdrop blur and the sparkle backdrop
- Optional background image by https link, four built in patterns and four system font stacks
- Live preview while you edit
- Save & apply, disable, edit, reset to defaults and delete
- Export a theme to a `.fluxtheme` file and import one back
- Share a theme in the current chat. Other FluxCord users get an import card with a preview

Open it from the plugin's settings page or from the toolbox.

Saved themes are regular `FluxThemeStudio - <name>.theme.css` files in your themes folder (the in browser theme store on Web), so they show up in FluxCord's Themes tab like any other theme. Imported files are parsed as settings and run through the same validator, CSS inside a shared file is never used.

Background images load straight from the link, so the host must be one FluxCord's CSP allows (for example `i.imgur.com` or Discord's CDN).

## Differences from the original

The Kittycord community gallery (browse, publish, like), the curated wallpapers, hosted patterns and hosted fonts all live on Kittycord's own server. FluxCord has no such backend and does not talk to Kittycord's, so those were replaced with local equivalents (generated patterns, system font stacks, file export) or left out (gallery, sending a theme to a friend by DM). `.kctheme` files can still be imported; anything in them that pointed at Kittycord's server is dropped.

## Attribution

Ported from the Kittycord `kittycordStudio` plugin, GPL-3.0-or-later.
Source: https://github.com/KittyCord-Production/Kittycord/tree/main/src/kittycordplugins/kittycordStudio (commit `320c20f3572035bb3a9382f3614003fe37e29716`).
FluxCord is not affiliated with Kittycord.
