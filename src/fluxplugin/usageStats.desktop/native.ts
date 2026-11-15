/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { DATA_DIR } from "@main/utils/constants";
import { randomUUID } from "crypto";
import { IpcMainInvokeEvent } from "electron";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";

import gitHash from "~git-hash";

// Base URL of the FluxCord stats backend, without a trailing slash. While this is empty the
// plugin never prompts and never makes a network request.
const ENDPOINT: string = "";

const FILE = join(DATA_DIR, "usageStats.json");
const DAY = 24 * 60 * 60 * 1000;

interface PingState {
    id: string;
    lastPing: number;
}

let controller: AbortController | undefined;

function read(): PingState {
    try {
        const data = JSON.parse(readFileSync(FILE, "utf-8"));
        return { id: typeof data.id === "string" ? data.id : "", lastPing: Number(data.lastPing) || 0 };
    } catch {
        return { id: "", lastPing: 0 };
    }
}

export function isConfigured(_: IpcMainInvokeEvent) {
    return ENDPOINT !== "";
}

export async function ping(_: IpcMainInvokeEvent): Promise<boolean> {
    if (!ENDPOINT) return false;

    const state = read();
    if (Date.now() - state.lastPing < DAY) return false;
    state.id ||= randomUUID();

    controller = new AbortController();
    try {
        const res = await fetch(`${ENDPOINT}/ping`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: state.id, version: gitHash.slice(0, 7) }),
            signal: controller.signal
        });
        if (!res.ok) return false;

        state.lastPing = Date.now();
        mkdirSync(DATA_DIR, { recursive: true });
        writeFileSync(FILE, JSON.stringify(state), "utf-8");
        return true;
    } catch {
        return false;
    } finally {
        controller = undefined;
    }
}

export function cancel(_: IpcMainInvokeEvent) {
    controller?.abort();
}

export function forget(_: IpcMainInvokeEvent) {
    controller?.abort();
    rmSync(FILE, { force: true });
}
