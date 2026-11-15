/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isObject } from "@utils/misc";

export interface StudioColors {
    bg: string;
    accent: string;
    accentHi: string;
    text: string;
    muted: string;
    accent2?: string;
    accent3?: string;
}

export interface StudioParams {
    v: 1;
    name: string;
    colors: StudioColors;
    roundness: number;
    sparkles: boolean;
    bgUrl: string;
    pattern: string;
    font: string;
    opacity: number;
    blur: number;
}

export const HEX_RE = /^#[0-9a-f]{6}$/i;
export const NAME_RE = /^[\w\-'!&. ]{1,40}$/;
export const MAX_ROUNDNESS = 24;
export const MAX_BLUR = 24;
export const MAX_BG_URL_LEN = 300;
export const BG_URL_RE = /^https:\/\/[^\s"'<>()\\]+$/i;
export const FILE_PREFIX = "FluxThemeStudio - ";

const svg = (body: string, size: number) =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'>${body}</svg>`)}")`;

export const PATTERNS: Record<string, (color: string) => string> = {
    dots: color => svg(`<circle cx='4' cy='4' r='1.4' fill='${color}' fill-opacity='.28'/>`, 24),
    diagonal: color => svg(`<path d='M-4 20 20 -4M4 28 28 4' stroke='${color}' stroke-opacity='.18' stroke-width='1'/>`, 24),
    grid: color => svg(`<path d='M32 0H0V32' fill='none' stroke='${color}' stroke-opacity='.16' stroke-width='1'/>`, 32),
    lattice: color => svg(`<path d='M0 0 28 28M28 0 0 28' stroke='${color}' stroke-opacity='.14' stroke-width='1'/>`, 28)
};
export const PATTERN_IDS = Object.keys(PATTERNS);

export const FONTS: Record<string, { label: string; stack: string; }> = {
    rounded: { label: "Rounded", stack: "ui-rounded, 'Nunito', 'Varela Round', 'gg sans', sans-serif" },
    system: { label: "System", stack: "system-ui, 'Segoe UI', 'gg sans', sans-serif" },
    serif: { label: "Serif", stack: "ui-serif, Georgia, 'Times New Roman', serif" },
    mono: { label: "Mono", stack: "ui-monospace, 'Cascadia Code', Consolas, monospace" }
};
export const FONT_IDS = Object.keys(FONTS);

export function defaultParams(): StudioParams {
    return {
        v: 1,
        name: "My Theme",
        colors: {
            bg: "#0d1017",
            accent: "#5865f2",
            accentHi: "#8b95ff",
            text: "#e8ebf5",
            muted: "#7c849c"
        },
        roundness: 14,
        sparkles: true,
        bgUrl: "",
        pattern: "",
        font: "",
        opacity: 78,
        blur: 0
    };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

const isRecord = (value: unknown): value is Record<string, unknown> => isObject(value);

export function isValidBgUrl(url: string) {
    return url.length <= MAX_BG_URL_LEN && BG_URL_RE.test(url);
}

export function sanitizeParams(raw: unknown): StudioParams {
    if (!isRecord(raw) || !isRecord(raw.colors))
        throw new Error("That is not a valid Studio theme.");

    const colors: StudioColors = { bg: "", accent: "", accentHi: "", text: "", muted: "" };
    for (const key of ["bg", "accent", "accentHi", "text", "muted"] as const) {
        const value = String(raw.colors[key] ?? "").toLowerCase();
        if (!HEX_RE.test(value)) throw new Error("That is not a valid Studio theme.");
        colors[key] = value;
    }
    for (const key of ["accent2", "accent3"] as const) {
        const value = String(raw.colors[key] ?? "").toLowerCase();
        if (HEX_RE.test(value)) colors[key] = value;
    }

    const name = String(raw.name ?? "").trim().slice(0, 40);
    if (!NAME_RE.test(name)) throw new Error("That theme has an invalid name.");

    const roundness = Math.round(Number(raw.roundness));
    if (!Number.isFinite(roundness) || roundness < 0 || roundness > MAX_ROUNDNESS)
        throw new Error("That is not a valid Studio theme.");

    const legacyUrl = isRecord(raw.bg) && raw.bg.kind === "url" ? raw.bg.url : "";
    const bgUrl = String(raw.bgUrl ?? legacyUrl ?? "");
    const legacyGlass = raw.opacity == null && raw.blur == null && raw.glass !== undefined;

    return {
        v: 1,
        name,
        colors,
        roundness,
        sparkles: Boolean(raw.sparkles),
        bgUrl: isValidBgUrl(bgUrl) ? bgUrl : "",
        pattern: PATTERN_IDS.includes(String(raw.pattern)) ? String(raw.pattern) : "",
        font: FONT_IDS.includes(String(raw.font)) ? String(raw.font) : "",
        opacity: legacyGlass ? (raw.glass ? 78 : 100) : clampInt(raw.opacity, 0, 100, 100),
        blur: legacyGlass ? 0 : clampInt(raw.blur, 0, MAX_BLUR, 0)
    };
}

function hexToHsl(hex: string): [number, number, number] {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l * 100];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h: number;
    switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
        case g: h = (b - r) / d + 2; break;
        default: h = (r - g) / d + 4;
    }
    return [h * 60, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
    s = Math.min(100, Math.max(0, s)) / 100;
    l = Math.min(98, Math.max(0, l)) / 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
    return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function shiftLightness(hex: string, delta: number): string {
    const [h, s, l] = hexToHsl(hex);
    return hslToHex(h, s, l + delta);
}

export function hexToRgbTriplet(hex: string): string {
    return `${parseInt(hex.slice(1, 3), 16)} ${parseInt(hex.slice(3, 5), 16)} ${parseInt(hex.slice(5, 7), 16)}`;
}

export interface DerivedPalette {
    bg: string[];
    line: string;
    surfaceHighest: string;
    accent: string;
    accentHi: string;
    accent2: string;
    accent3: string;
    accentStrong: string;
    accentDeep: string;
    text: string;
    muted: string;
    soft: string;
}

export function derivePalette(params: StudioParams): DerivedPalette {
    const { bg, accent, accentHi, accent2, accent3, text, muted } = params.colors;
    return {
        bg: [-1, 0, 3, 5, 8, 11].map(d => shiftLightness(bg, d)),
        line: shiftLightness(bg, 14),
        surfaceHighest: shiftLightness(bg, 17),
        accent,
        accentHi,
        accent2: accent2 || accent,
        accent3: accent3 || accentHi,
        accentStrong: shiftLightness(accent, -4),
        accentDeep: shiftLightness(accent, -9),
        text,
        muted,
        soft: shiftLightness(muted, 14)
    };
}

function appMountBackdrop(p: DerivedPalette, bg1: string, params: StudioParams): string {
    const layers: string[] = [];

    if (params.sparkles) {
        const a = encodeURIComponent(p.accent);
        const hi = encodeURIComponent(p.accentHi);
        layers.push(
            `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none'%3E%3Cg stroke='${a}' stroke-opacity='.32' stroke-width='.7'%3E%3Cpath d='M100 8 192 100 100 192 8 100Z'/%3E%3Cpath d='M100 30 170 100 100 170 30 100Z' stroke-dasharray='3 4' stroke-opacity='.55'/%3E%3C/g%3E%3Cg stroke='${hi}' stroke-opacity='.22' stroke-width='.6'%3E%3Ccircle cx='170' cy='30' r='92'/%3E%3Ccircle cx='170' cy='30' r='76' stroke-dasharray='2 5'/%3E%3C/g%3E%3Cg stroke='${hi}' stroke-opacity='.6' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M28 44h12M34 38v12'/%3E%3Cpath d='M58 132h9M62.5 127.5v9'/%3E%3Cpath d='M148 152h9M152.5 147.5v9'/%3E%3C/g%3E%3C/svg%3E") no-repeat right -140px top -160px / 640px 640px`,
            `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none'%3E%3Cg stroke='${hi}' stroke-width='.7'%3E%3Ccircle cx='100' cy='100' r='88' stroke-opacity='.30' stroke-dasharray='3 5'/%3E%3Ccircle cx='100' cy='100' r='62' stroke-opacity='.18'/%3E%3C/g%3E%3Cg stroke='${hi}' stroke-opacity='.5' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M150 60h10M155 55v10'/%3E%3C/g%3E%3C/svg%3E") no-repeat left -200px bottom -220px / 560px 560px`,
            `radial-gradient(1000px 620px at 10% -12%, rgb(${hexToRgbTriplet(p.accent)} / 13%), transparent 62%)`,
            `radial-gradient(880px 700px at 98% 34%, rgb(${hexToRgbTriplet(p.accentHi)} / 9%), transparent 58%)`
        );
    }

    if (params.pattern) layers.push(`${PATTERNS[params.pattern](p.accentHi)} repeat`);
    if (params.bgUrl) layers.push(`url("${params.bgUrl}") no-repeat center / cover fixed`);

    if (!layers.length) return "";

    layers.push(bg1);
    return `#app-mount {
    background: ${layers.join(",\n        ")};
}

#app-mount [class*="bg_"] {
    background: transparent;
}`;
}

function fontCss(id: string): string {
    if (!FONTS[id]) return "";
    return `:root {
    --font-primary: ${FONTS[id].stack};
    --font-display: ${FONTS[id].stack};
}

`;
}

function blurCss(blur: number): string {
    if (blur <= 0) return "";
    return `[class*="chatContent"],
[class*="messagesWrapper"],
[class*="sidebar_"],
[class*="guilds_"] {
    backdrop-filter: blur(${blur}px);
}

[class*="menu_"],
[class*="layerContainer"],
[class*="popout"],
[role="menu"] {
    backdrop-filter: none !important;
}`;
}

function opaqueFallback(bg0: string, bg1: string, bg2: string, bg3: string): string {
    return `@media (prefers-reduced-transparency: reduce) {
    .theme-dark,
    .theme-darker,
    .theme-midnight,
    .visual-refresh.theme-dark,
    .visual-refresh .theme-dark {
        --background-primary: ${bg3};
        --background-secondary: ${bg2};
        --background-secondary-alt: ${bg2};
        --background-tertiary: ${bg1};
        --background-base-lowest: ${bg0};
        --background-base-lower: ${bg1};
        --background-base-low: ${bg2};
        --bg-overlay-chat: ${bg3};
        --bg-base-primary: ${bg3};
        --bg-base-secondary: ${bg2};
        --bg-base-tertiary: ${bg1};
    }

    #app-mount { background: ${bg1}; }
    [class*="chatContent"], [class*="messagesWrapper"], [class*="sidebar_"], [class*="guilds_"] { backdrop-filter: none; }
}`;
}

export function themeFileName(params: StudioParams): string {
    return `${FILE_PREFIX}${params.name}.theme.css`;
}

export function generateCss(params: StudioParams): string {
    const p = derivePalette(params);
    const [bg0, bg1, bg2, bg3, bg4, bg5] = p.bg;
    const r = params.roundness;

    const accentRgb = hexToRgbTriplet(p.accent);
    const opacity = clampInt(params.opacity, 0, 100, 78);
    const surface = (solid: string, alpha: number) =>
        opacity >= 100 ? solid : `rgb(${hexToRgbTriplet(solid)} / ${Math.round(alpha * opacity / 78)}%)`;

    const primary = surface(bg3, 78);
    const secondary = surface(bg2, 72);
    const tertiary = surface(bg1, 60);
    const lowest = surface(bg0, 55);

    return `/**
 * @name ${params.name}
 * @author FluxThemeStudio
 * @description Made with FluxThemeStudio in FluxCord.
 * @version 1.0.0
*/

/* flux-theme-studio:${btoa(encodeURIComponent(JSON.stringify(params)))} */

${fontCss(params.font)}:root {
    --fts-bg-0: ${bg0};
    --fts-bg-1: ${bg1};
    --fts-bg-2: ${bg2};
    --fts-bg-3: ${bg3};
    --fts-bg-4: ${bg4};
    --fts-bg-5: ${bg5};
    --fts-line: ${p.line};
    --fts-accent: ${p.accent};
    --fts-accent-strong: ${p.accentStrong};
    --fts-accent-hi: ${p.accentHi};
    --fts-accent-2: ${p.accent2};
    --fts-accent-3: ${p.accent3};
    --fts-soft: ${p.soft};
    --fts-muted: ${p.muted};
}

.theme-dark,
.theme-darker,
.theme-midnight,
.visual-refresh.theme-dark,
.visual-refresh .theme-dark {
    --background-primary: ${primary};
    --background-secondary: ${secondary};
    --background-secondary-alt: ${secondary};
    --background-tertiary: ${tertiary};
    --background-floating: var(--fts-bg-2);
    --background-nested-floating: var(--fts-bg-2);
    --background-mobile-primary: var(--fts-bg-3);
    --background-mobile-secondary: var(--fts-bg-2);
    --background-accent: var(--fts-bg-5);
    --background-modifier-hover: rgb(${accentRgb} / 7%);
    --background-modifier-active: rgb(${accentRgb} / 10%);
    --background-modifier-selected: rgb(${accentRgb} / 13%);
    --background-modifier-accent: var(--fts-line);
    --channeltextarea-background: var(--fts-bg-4);
    --modal-background: var(--fts-bg-2);
    --modal-footer-background: var(--fts-bg-1);
    --activity-card-background: var(--fts-bg-2);
    --background-message-hover: rgb(${accentRgb} / 4%);
    --background-message-highlight: rgb(${hexToRgbTriplet(p.accentHi)} / 9%);

    --background-base-lowest: ${lowest};
    --background-base-lower: ${tertiary};
    --background-base-low: ${secondary};
    --background-surface-high: var(--fts-bg-4);
    --background-surface-higher: var(--fts-bg-5);
    --background-surface-highest: ${p.surfaceHighest};
    --bg-overlay-chat: ${primary};
    --bg-base-primary: ${primary};
    --bg-base-secondary: ${secondary};
    --bg-base-tertiary: ${tertiary};
    --bg-surface-raised: var(--fts-bg-2);
    --bg-surface-overlay: var(--fts-bg-2);
    --border-subtle: var(--fts-line);
    --border-faint: rgb(${hexToRgbTriplet(p.line)} / 60%);

    --header-primary: ${p.text};
    --header-secondary: var(--fts-soft);
    --text-normal: ${p.text};
    --text-muted: var(--fts-muted);
    --text-link: var(--fts-accent-3);
    --channels-default: var(--fts-muted);
    --channel-icon: var(--fts-muted);
    --interactive-normal: var(--fts-soft);
    --interactive-hover: ${p.text};
    --interactive-active: ${p.text};
    --interactive-muted: ${shiftLightness(p.muted, -18)};

    --brand-experiment: var(--fts-accent);
    --brand-experiment-360: var(--fts-accent-hi);
    --brand-experiment-500: var(--fts-accent);
    --brand-experiment-560: var(--fts-accent-strong);
    --brand-experiment-600: ${p.accentDeep};
    --brand-260: ${shiftLightness(p.accentHi, 12)};
    --brand-360: var(--fts-accent-hi);
    --brand-500: var(--fts-accent);
    --brand-560: var(--fts-accent-strong);
    --brand-600: ${p.accentDeep};
    --mention-foreground: var(--fts-accent-hi);
    --mention-background: rgb(${accentRgb} / 14%);
    --info-help-foreground: var(--fts-accent-hi);
    --control-brand-foreground: var(--fts-accent);
    --control-brand-foreground-new: var(--fts-accent);
    --focus-primary: var(--fts-accent);

    --scrollbar-auto-thumb: var(--fts-bg-5);
    --scrollbar-auto-track: transparent;
    --scrollbar-thin-thumb: var(--fts-bg-5);
    --scrollbar-thin-track: transparent;
    --scrollbar-auto-scrollbar-color-thumb: var(--fts-bg-5);
    --scrollbar-auto-scrollbar-color-track: transparent;
}

${appMountBackdrop(p, bg1, params)}

[class*="channelTextArea"] [class*="themedBackground"],
[class*="channelTextArea"] [class*="scrollableContainer"] {
    background: var(--fts-bg-4);
}

[class*="channelTextArea"] [class*="scrollableContainer"] {
    border: 1px solid var(--fts-line);
    border-radius: ${r}px;
}

[class*="containerDefault"] [class*="modeSelected"] [class*="link"],
[class*="containerDefault"] [class*="modeSelected"] [class*="name_"] {
    color: ${p.text};
}

[class*="sidebar"] [class*="unreadMentionsIndicator"] span,
span[class*="unread_"] {
    background: var(--fts-accent-2) !important;
}

[class*="embedFull"],
[class*="wrapper"][class*="standardEmbed"] {
    background: var(--fts-bg-2);
    border-color: var(--fts-line);
    border-radius: ${Math.max(4, r - 2)}px;
}

[class*="codeContainer"] code,
code[class*="inline"] {
    background: var(--fts-bg-1);
    border-color: var(--fts-line);
}

[class*="tooltipPrimary"] {
    background-color: var(--fts-bg-5);
    color: ${p.text};
}

[class*="notice"][class*="colorDefault"] {
    background: var(--fts-bg-5);
}

${blurCss(clampInt(params.blur, 0, MAX_BLUR, 0))}

${opaqueFallback(bg0, bg1, bg2, bg3)}
`;
}
