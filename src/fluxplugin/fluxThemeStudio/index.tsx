/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { BaseText } from "@components/BaseText";
import { Button } from "@components/Button";
import ErrorBoundary from "@components/ErrorBoundary";
import { classNameFactory } from "@utils/css";
import { t } from "@utils/fluxI18n";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";
import type { Message, MessageAttachment } from "@vencord/discord-types";
import { Alerts, showToast, Toasts } from "@webpack/common";

import { fetchTheme, findThemeAttachment } from "./share";
import { enableTheme, loadThemes, saveTheme } from "./store";
import { openStudio, PreviewPane } from "./StudioModal";

const logger = new Logger("FluxThemeStudio");
const cl = classNameFactory("vc-fts-");

async function startImport(attachment: MessageAttachment) {
    try {
        const { params, sender } = await fetchTheme(attachment);
        Alerts.show({
            title: t(`إضافة ثيم ${sender}؟`, `Add ${sender}'s theme?`),
            body: (
                <>
                    <PreviewPane params={params} />
                    <BaseText>
                        {t(
                            `"${params.name}" سيُحفظ في مجلد الثيمات. تُستورد الألوان والإعدادات فقط، وليس أي كود CSS من الملف.`,
                            `"${params.name}" will be saved to your themes folder. Only its colors and settings are imported, never CSS from the file.`
                        )}
                    </BaseText>
                </>
            ),
            confirmText: t("إضافة وتطبيق", "Add & apply"),
            secondaryConfirmText: t("إضافة فقط", "Just add"),
            cancelText: t("إلغاء", "Cancel"),
            onConfirm: async () => {
                enableTheme(await saveTheme(params));
                showToast(t(`تم تطبيق "${params.name}".`, `"${params.name}" applied.`), Toasts.Type.SUCCESS);
            },
            onConfirmSecondary: async () => {
                await saveTheme(params);
                showToast(t(`أُضيف "${params.name}" إلى ثيماتك.`, `"${params.name}" added to your Studio themes.`), Toasts.Type.SUCCESS);
            }
        });
    } catch (e) {
        logger.warn("Failed to read shared theme", e);
        showToast(t("تعذرت قراءة هذا الثيم.", "Could not read that theme."), Toasts.Type.FAILURE);
    }
}

const ThemeImportCard = ErrorBoundary.wrap(({ message }: { message: Message; }) => {
    const attachment = findThemeAttachment(message.attachments);
    if (!attachment) return null;

    return (
        <div className={cl("card")}>
            <BaseText weight="semibold" className={cl("grow")}>
                {t(`${message.author.username} شارك ثيماً مصنوعاً بـ FluxThemeStudio`, `${message.author.username} shared a FluxThemeStudio theme`)}
            </BaseText>
            <Button size="small" onClick={() => startImport(attachment)}>{t("معاينة وإضافة", "Preview & add")}</Button>
        </div>
    );
}, { noop: true });

export default definePlugin({
    name: "FluxThemeStudio",
    description: t(
        "اصنع ثيم ديسكورد خاصاً بك من بضعة ألوان: اختر لوحة الألوان والاستدارة واللمعات، ويولّد FluxCord الثيم ويطبقه لك دون كتابة CSS. شارك ثيماتك مع أصدقائك ليستوردوها بنقرة.",
        "Build your own Discord theme from a few colors: pick a palette, roundness and sparkles, and FluxCord generates and applies the theme for you. No CSS needed. Share your themes with friends for one click import."
    ),
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Appearance", "Customisation"],
    dependencies: ["MessageAccessoriesAPI"],

    toolboxActions: {
        [t("فتح استوديو الثيمات", "Open Theme Studio")]: openStudio
    },

    settingsAboutComponent: () => (
        <Button onClick={openStudio}>{t("فتح استوديو الثيمات", "Open Theme Studio")}</Button>
    ),

    renderMessageAccessory: ({ message }) => <ThemeImportCard message={message} />,

    start() {
        void loadThemes();
    }
});
