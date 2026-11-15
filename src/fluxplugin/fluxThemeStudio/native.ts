/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { THEMES_DIR } from "@main/utils/constants";
import { ensureSafePath } from "@main/utils/ensureSafePath";
import { IpcMainInvokeEvent } from "electron";
import { mkdirSync, writeFileSync } from "fs";

const FILE_NAME_RE = /^FluxThemeStudio - [\w\-'!&. ]{1,40}\.theme\.css$/;
const MAX_CSS_BYTES = 200_000;
const MAX_DOWNLOAD_BYTES = 100_000;
const ALLOWED_HOST = /^(cdn|media)\.discordapp\.(com|net)$/;

type Result<T> = ({ ok: true; } & T) | { ok: false; error: string; };

export async function writeTheme(_: IpcMainInvokeEvent, fileName: unknown, css: unknown): Promise<Result<{}>> {
    if (typeof fileName !== "string" || !FILE_NAME_RE.test(fileName)) return { ok: false, error: "Invalid theme name." };
    if (typeof css !== "string" || css.length > MAX_CSS_BYTES) return { ok: false, error: "Theme is too large." };

    const path = ensureSafePath(THEMES_DIR, fileName);
    if (!path) return { ok: false, error: "Invalid theme path." };

    try {
        mkdirSync(THEMES_DIR, { recursive: true });
        writeFileSync(path, css, "utf-8");
        return { ok: true };
    } catch {
        return { ok: false, error: "Could not write the theme file." };
    }
}

export async function downloadTheme(_: IpcMainInvokeEvent, url: unknown): Promise<Result<{ data: string; }>> {
    if (typeof url !== "string" || !URL.canParse(url)) return { ok: false, error: "Bad URL" };

    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !ALLOWED_HOST.test(parsed.hostname)) return { ok: false, error: "Blocked host" };

    try {
        const res = await fetch(parsed, { redirect: "error", signal: AbortSignal.timeout(15_000) });
        if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
        if (Number(res.headers.get("content-length") ?? "0") > MAX_DOWNLOAD_BYTES) return { ok: false, error: "Too large" };

        const data = await res.text();
        if (data.length > MAX_DOWNLOAD_BYTES) return { ok: false, error: "Too large" };

        return { ok: true, data };
    } catch {
        return { ok: false, error: "Download failed" };
    }
}
