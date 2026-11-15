/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { disableStyle, enableStyle, isStyleEnabled } from "@api/Styles";
import { t } from "@utils/fluxI18n";
import definePlugin, { OptionType } from "@utils/types";

import style from "./style.css?managed";

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const TARGETS = ["channels", "servers", "settings", "modals", "popouts"] as const;
const VARS = [...TARGETS, "duration", "ease", "opacity", "x", "y", "scale"].map(name => `--vc-fluxmotion-${name}`);

const DURATIONS: Record<string, string> = { fast: "140ms", normal: "220ms", slow: "340ms" };
const DISTANCES: Record<string, number> = { fast: 8, normal: 14, slow: 22 };
const EASES: Record<string, string> = {
    smooth: "cubic-bezier(0.16, 1, 0.3, 1)",
    snappy: "cubic-bezier(0.22, 0.61, 0.36, 1)",
    gentle: "ease"
};
const OFFSETS: Record<string, [x: number, y: number]> = {
    up: [0, 1],
    down: [0, -1],
    left: [1, 0],
    right: [-1, 0]
};

function clear() {
    for (const name of VARS) document.documentElement.style.removeProperty(name);
}

function apply() {
    if (!isStyleEnabled(style)) return;
    clear();

    const s = settings.store;
    if (s.respectReducedMotion && reducedMotionQuery.matches) return;

    const root = document.documentElement.style;
    const slides = s.style === "slide" || s.style === "slidefade";
    const distance = slides ? DISTANCES[s.speed] ?? DISTANCES.normal : 0;
    const [x, y] = OFFSETS[s.direction] ?? OFFSETS.up;

    for (const target of TARGETS)
        if (s[target]) root.setProperty(`--vc-fluxmotion-${target}`, "vc-fluxmotion-in");

    root.setProperty("--vc-fluxmotion-duration", DURATIONS[s.speed] ?? DURATIONS.normal);
    root.setProperty("--vc-fluxmotion-ease", EASES[s.easing] ?? EASES.smooth);
    root.setProperty("--vc-fluxmotion-opacity", s.style === "slide" ? "1" : "0");
    root.setProperty("--vc-fluxmotion-x", `${x * distance}px`);
    root.setProperty("--vc-fluxmotion-y", `${y * distance}px`);
    root.setProperty("--vc-fluxmotion-scale", s.style === "scale" ? "0.96" : "1");
}

const settings = definePluginSettings({
    style: {
        type: OptionType.SELECT,
        description: t("طريقة ظهور الواجهات الجديدة", "How new views animate in"),
        options: [
            { label: t("انزلاق مع تلاشٍ", "Slide + fade"), value: "slidefade", default: true },
            { label: t("تلاشٍ", "Fade"), value: "fade" },
            { label: t("انزلاق", "Slide"), value: "slide" },
            { label: t("تكبير", "Scale"), value: "scale" }
        ],
        onChange: apply
    },
    direction: {
        type: OptionType.SELECT,
        description: t("اتجاه الانزلاق (يؤثر على أنماط الانزلاق فقط)", "Which way things slide in (only affects the sliding styles)"),
        options: [
            { label: t("للأعلى", "Up"), value: "up", default: true },
            { label: t("للأسفل", "Down"), value: "down" },
            { label: t("من اليسار", "From the left"), value: "right" },
            { label: t("من اليمين", "From the right"), value: "left" }
        ],
        onChange: apply
    },
    speed: {
        type: OptionType.SELECT,
        description: t("سرعة الحركة", "How quick the animation is"),
        options: [
            { label: t("سريعة", "Fast"), value: "fast" },
            { label: t("عادية", "Normal"), value: "normal", default: true },
            { label: t("بطيئة", "Slow"), value: "slow" }
        ],
        onChange: apply
    },
    easing: {
        type: OptionType.SELECT,
        description: t("إحساس الحركة", "The feel of the motion"),
        options: [
            { label: t("ناعمة", "Smooth"), value: "smooth", default: true },
            { label: t("خاطفة", "Snappy"), value: "snappy" },
            { label: t("هادئة", "Gentle"), value: "gentle" }
        ],
        onChange: apply
    },
    channels: {
        type: OptionType.BOOLEAN,
        description: t("حرّك المحادثة عند تبديل القنوات", "Animate the chat when you switch channels"),
        default: true,
        onChange: apply
    },
    servers: {
        type: OptionType.BOOLEAN,
        description: t("حرّك قائمة القنوات عند تبديل الخوادم", "Animate the channel list when you switch servers"),
        default: true,
        onChange: apply
    },
    settings: {
        type: OptionType.BOOLEAN,
        description: t("حرّك صفحات الإعدادات عند التنقل بينها", "Animate settings pages as you move between them"),
        default: true,
        onChange: apply
    },
    modals: {
        type: OptionType.BOOLEAN,
        description: t("حرّك النوافذ المنبثقة ومربعات الحوار عند فتحها", "Animate modals and dialogs when they open"),
        default: true,
        onChange: apply
    },
    popouts: {
        type: OptionType.BOOLEAN,
        description: t("حرّك الملف الشخصي وبقية القوائم العائمة عند فتحها", "Animate profile and other popouts when they open"),
        default: true,
        onChange: apply
    },
    respectReducedMotion: {
        type: OptionType.BOOLEAN,
        description: t("أوقف الحركات عندما يطلب النظام تقليل الحركة", "Turn animations off when your system asks for reduced motion"),
        default: true,
        onChange: apply
    }
});

export default definePlugin({
    name: "FluxMotion",
    description: t(
        "انتقالات متحركة ناعمة أثناء تنقلك في ديسكورد: تبديل القنوات والخوادم، تصفح الإعدادات، وفتح النوافذ والقوائم العائمة. اختر النمط والاتجاه والسرعة.",
        "Smooth animated transitions as you move around Discord: switching channels and servers, flipping through settings, and opening modals and popouts. Pick the style, direction and speed you like."
    ),
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Appearance"],
    settings,

    start() {
        enableStyle(style);
        apply();
        reducedMotionQuery.addEventListener("change", apply);
    },

    stop() {
        reducedMotionQuery.removeEventListener("change", apply);
        disableStyle(style);
        clear();
    }
});
