/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isObject } from "@utils/misc";
import type { MessageAttachment } from "@vencord/discord-types";
import { moment, UserStore } from "@webpack/common";

import { Native } from "./store";
import { sanitizeParams, type StudioParams } from "./template";

export const FILE_SUFFIX = ".fluxtheme";
const LEGACY_SUFFIX = ".kctheme";
const KINDS = ["fluxcord-theme", "kittycord-theme"];
const MAX_THEME_BYTES = 50_000;

export interface SharedTheme {
    params: StudioParams;
    sender: string;
}

export function buildThemeFile(params: StudioParams): File {
    const envelope = {
        v: 1,
        kind: KINDS[0],
        sender: { username: UserStore.getCurrentUser().username },
        created: Date.now(),
        params
    };
    const slug = params.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "theme";
    return new File([JSON.stringify(envelope)], `fluxcord-theme-${slug}-${moment().format("YYYY-MM-DD")}${FILE_SUFFIX}`, { type: "application/json" });
}

export function findThemeAttachment(attachments: MessageAttachment[]) {
    return attachments.find(({ filename }) => {
        const name = filename.toLowerCase();
        return name.endsWith(FILE_SUFFIX) || name.endsWith(LEGACY_SUFFIX);
    });
}

export function parseThemeFile(text: string): SharedTheme {
    if (text.length > MAX_THEME_BYTES) throw new Error("That theme file is too large.");

    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        throw new Error("That theme file could not be read.");
    }

    if (!isObject(parsed) || !("kind" in parsed) || !KINDS.includes(String(parsed.kind)) || !("params" in parsed))
        throw new Error("That file is not a Studio theme.");

    const sender = "sender" in parsed && isObject(parsed.sender) && "username" in parsed.sender ? parsed.sender.username : null;

    return {
        params: sanitizeParams(parsed.params),
        sender: typeof sender === "string" ? sender.slice(0, 40) : "Someone"
    };
}

export async function fetchTheme(attachment: MessageAttachment): Promise<SharedTheme> {
    if (attachment.size > MAX_THEME_BYTES) throw new Error("That theme file is too large.");

    if (Native) {
        const result = await Native.downloadTheme(attachment.url);
        if (!result.ok) throw new Error("Could not download that file.");
        return parseThemeFile(result.data);
    }

    const res = await fetch(attachment.proxy_url);
    if (!res.ok) throw new Error("Could not download that file.");
    return parseThemeFile(await res.text());
}
