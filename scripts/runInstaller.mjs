/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import "./checkNodeVersion.js";

import { execFileSync, execSync } from "child_process";
import { chmodSync, createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync } from "fs";
import { dirname, join } from "path";
import { Readable } from "stream";
import { finished } from "stream/promises";
import { fileURLToPath } from "url";

const BASE_URL = "https://github.com/l7oz/FluxCord/releases/latest/download/";

const BASE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE_DIR = join(BASE_DIR, "dist", "Installer");
const ETAG_FILE = join(FILE_DIR, "etag.txt");

function byArch(files) {
    return files[process.arch] ?? files.default;
}

function getFilename() {
    switch (process.platform) {
        case "win32":
            return byArch({
                arm64: "FlxuilotlCli-arm64.exe",
                default: "FlxuilotlCli.exe"
            });
        case "darwin":
            return byArch({
                x64: "FlxuilotlCli-x64",
                arm64: "FlxuilotlCli-arm64",
                default: "FlxuilotlCli-universal"
            });
        case "linux":
            return byArch({
                arm64: "FlxuilotlCli-linux-arm64",
                default: "FlxuilotlCli-linux"
            });
        default:
            throw new Error("Unsupported platform: " + process.platform);
    }
}

async function ensureBinary() {
    const filename = getFilename();
    console.log("Downloading " + filename);

    mkdirSync(FILE_DIR, { recursive: true });

    const outputFile = join(FILE_DIR, filename);
    const etag = existsSync(outputFile) && existsSync(ETAG_FILE)
        ? readFileSync(ETAG_FILE, "utf-8")
        : null;

    const res = await fetch(BASE_URL + filename, {
        headers: {
            "User-Agent": "FluxCord (https://github.com/l7oz/FluxCord)",
            "If-None-Match": etag
        }
    });

    if (res.status === 304) {
        console.log("Up to date, not redownloading!");
        return outputFile;
    }
    if (!res.ok)
        throw new Error(`Failed to download installer: ${res.status} ${res.statusText}`);

    writeFileSync(ETAG_FILE, res.headers.get("etag"));

    const body = Readable.fromWeb(res.body);
    await finished(body.pipe(createWriteStream(outputFile, {
        mode: 0o755,
        autoClose: true
    })));

    console.log("Finished downloading!");

    return outputFile;
}



const installerBin = await ensureBinary();

console.log("Now running Installer...");

const argStart = process.argv.indexOf("--");
const args = argStart === -1 ? [] : process.argv.slice(argStart + 1);

try {
    execFileSync(installerBin, args, {
        stdio: "inherit",
        env: {
            ...process.env,
            EQUICORD_USER_DATA_DIR: BASE_DIR,
            EQUICORD_DIRECTORY: join(BASE_DIR, "dist/desktop"),
            EQUICORD_DEV_INSTALL: "1"
        }
    });
} catch {
    console.error("Something went wrong. Please check the logs above.");
}

// Discord's new Windows launcher can run "phoenix", a WebView2 client that never loads
// resources/app.asar, so the injected Electron build is skipped. Pin the launcher to the
// Electron build ("app") while FluxCord is installed. The launcher rewrites the file on start,
// so it is made read-only. Uninstalling restores the original file.
function pinElectronDistribution(restore) {
    if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return;

    for (const channel of ["Discord", "DiscordPTB", "DiscordCanary", "DiscordDevelopment"]) {
        const file = join(process.env.LOCALAPPDATA, channel, "launcher_settings.toml");
        const backup = file + ".fluxcord-backup";
        if (!existsSync(file)) continue;

        try {
            chmodSync(file, 0o666);
            if (restore) {
                if (existsSync(backup)) {
                    writeFileSync(file, readFileSync(backup));
                    rmSync(backup);
                    console.log(`Restored the Discord launcher setting for ${channel}.`);
                }
                continue;
            }

            const settings = readFileSync(file, "utf-8");
            if (!/^\s*distribution\s*=\s*"(phoenix|app)"/m.test(settings)) continue;

            if (!existsSync(backup)) writeFileSync(backup, settings);
            writeFileSync(file, settings.replace(/^(\s*distribution\s*=\s*)"phoenix"/m, '$1"app"'));
            chmodSync(file, 0o444);
            console.log(`Pinned ${channel} to its Electron build so FluxCord can load. Restart ${channel} if it is running.`);
        } catch (e) {
            console.error(`Could not update the launcher setting for ${channel}:`, e.message);
        }
    }
}

if (args.includes("--install") || args.includes("--repair")) pinElectronDistribution(false);
else if (args.includes("--uninstall")) pinElectronDistribution(true);
