/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Paragraph } from "@components/Paragraph";
import { t } from "@utils/fluxI18n";
import { useAwaiter } from "@utils/react";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { Alerts } from "@webpack/common";

const Native = VencordNative.pluginHelpers.UsageStats as PluginNative<typeof import("./native")>;

const settings = definePluginSettings({
    consent: {
        type: OptionType.BOOLEAN,
        description: t(
            "شارك إحصاءات استخدام مجهولة: معرّف تثبيت عشوائي ورقم الإصدار فقط، مرة واحدة يومياً على الأكثر.",
            "Share anonymous usage stats: only a random install ID and the version, at most once a day."
        ),
        default: false,
        onChange(value: boolean) {
            if (value) void Native.ping();
            else void Native.forget();
        }
    }
}).withPrivateSettings<{ asked?: boolean; }>();

function About() {
    const [configured] = useAwaiter(Native.isConfigured, { fallbackValue: true });

    return (
        <>
            <Paragraph>
                {t(
                    "لا يُرسل أي شيء قبل موافقتك. عند الموافقة يُرسل معرّف عشوائي لا يرتبط بحسابك ورقم إصدار FluxCord فقط. لا تُجمع رموز الدخول ولا كلمات المرور ولا الرسائل ولا أي بيانات من ديسكورد. إيقاف الخيار يوقف الإرسال فوراً ويحذف المعرّف.",
                    "Nothing is sent until you agree. After that it sends only a random ID that is not linked to your account and the FluxCord version. No tokens, passwords, messages or any other Discord data are collected. Turning it off stops sending immediately and deletes the ID."
                )}
            </Paragraph>
            {!configured && (
                <Paragraph>
                    {t(
                        "لم يتم إعداد خادم الإحصاءات بعد، لذلك لا يُرسل أي شيء مهما كان هذا الخيار.",
                        "The stats backend is not set up yet, so nothing is sent regardless of this toggle."
                    )}
                </Paragraph>
            )}
        </>
    );
}

export default definePlugin({
    name: "UsageStats",
    description: t(
        "اختياري ومجهول: يتيح لـ FluxCord عدّ التثبيتات النشطة والإصدارات. يرسل معرّفاً عشوائياً ورقم الإصدار فقط، مرة يومياً على الأكثر، وبعد موافقتك فقط.",
        "Optional and anonymous: lets FluxCord count active installs and versions. Sends only a random ID and the version, at most once a day, and only after you agree."
    ),
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Privacy"],
    settings,
    settingsAboutComponent: About,

    async start() {
        if (!await Native.isConfigured()) return;
        if (settings.store.consent) return void Native.ping();
        if (settings.store.asked) return;

        settings.store.asked = true;
        Alerts.show({
            title: t("المساعدة في تحسين FluxCord؟", "Help improve FluxCord?"),
            body: t(
                "هل تسمح بعدّ استخدامك لـ FluxCord بشكل مجهول؟ يُرسل معرّف عشوائي ورقم الإصدار فقط، مرة يومياً على الأكثر، بلا حساب ولا رسائل ولا بيانات شخصية. يمكنك تغيير ذلك في أي وقت من إعدادات إضافة UsageStats.",
                "May FluxCord anonymously count that you use it? It sends only a random ID and the version, at most once a day, with no account, no messages and no personal data. You can change this anytime in the UsageStats plugin settings."
            ),
            confirmText: t("نعم", "Yes, sure"),
            cancelText: t("لا شكراً", "No thanks"),
            onConfirm() {
                settings.store.consent = true;
                void Native.ping();
            }
        });
    },

    stop() {
        void Native.cancel();
    }
});
