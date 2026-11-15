/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { Settings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import type { PluginNative } from "@utils/types";

import { generateCss, type StudioParams, themeFileName } from "./template";

const logger = new Logger("FluxThemeStudio");

const KEY = "FluxThemeStudio_themes";

export const Native = IS_WEB ? null : VencordNative.pluginHelpers.FluxThemeStudio as PluginNative<typeof import("./native")>;

let themes: Record<string, StudioParams> = {};
let loaded = false;

export async function loadThemes() {
    if (!loaded) {
        themes = (await DataStore.get<Record<string, StudioParams>>(KEY)) ?? {};
        loaded = true;
    }
    return themes;
}

export const getThemes = () => themes;

export async function saveTheme(params: StudioParams, previousFileName?: string): Promise<string> {
    const fileName = themeFileName(params);
    const css = generateCss(params);

    if (previousFileName && previousFileName !== fileName) await removeTheme(previousFileName);

    if (Native) {
        const result = await Native.writeTheme(fileName, css);
        if (!result.ok) throw new Error(result.error);
    } else {
        await VencordNative.themes.uploadTheme(fileName, css);
    }

    themes = { ...themes, [fileName]: params };
    await DataStore.set(KEY, themes);
    return fileName;
}

export async function removeTheme(fileName: string) {
    disableTheme(fileName);
    try {
        await VencordNative.themes.deleteTheme(fileName);
    } catch (err) {
        logger.warn(`Could not delete ${fileName}`, err);
    }
    const { [fileName]: _, ...rest } = themes;
    themes = rest;
    await DataStore.set(KEY, themes);
}

export function enableTheme(fileName: string) {
    Settings.enabledThemes = [...Settings.enabledThemes.filter(theme => theme !== fileName), fileName];
}

export function disableTheme(fileName: string) {
    if (isThemeEnabled(fileName))
        Settings.enabledThemes = Settings.enabledThemes.filter(theme => theme !== fileName);
}

export const isThemeEnabled = (fileName: string) => Settings.enabledThemes.includes(fileName);
