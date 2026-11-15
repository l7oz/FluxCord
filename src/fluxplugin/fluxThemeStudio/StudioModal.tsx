/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { BaseText } from "@components/BaseText";
import { Button, TextButton } from "@components/Button";
import { FormSwitch } from "@components/FormSwitch";
import { classNameFactory } from "@utils/css";
import { getCurrentChannel } from "@utils/discord";
import { t } from "@utils/fluxI18n";
import { Logger } from "@utils/Logger";
import { ModalCloseButton, ModalContent, ModalHeader, ModalProps, ModalRoot, ModalSize, openModal } from "@utils/modal";
import { useForceUpdater } from "@utils/react";
import { chooseFile, saveFile } from "@utils/web";
import { Alerts, ColorPicker, DraftType, showToast, Slider, TextInput, Toasts, UploadHandler, useEffect, useState } from "@webpack/common";

import { buildThemeFile, FILE_SUFFIX, parseThemeFile } from "./share";
import { disableTheme, enableTheme, getThemes, isThemeEnabled, loadThemes, removeTheme, saveTheme } from "./store";
import { defaultParams, derivePalette, FONT_IDS, FONTS, HEX_RE, hexToRgbTriplet, isValidBgUrl, MAX_BG_URL_LEN, MAX_BLUR, MAX_ROUNDNESS, NAME_RE, PATTERN_IDS, PATTERNS, type StudioColors, type StudioParams } from "./template";

const logger = new Logger("FluxThemeStudio");
const cl = classNameFactory("vc-fts-");

const COLOR_FIELDS: { key: keyof StudioColors; label: string; hint: string; }[] = [
    { key: "bg", label: t("الخلفية", "Background"), hint: t("أساس كل شيء", "The base of everything") },
    { key: "accent", label: t("اللون المميز", "Accent"), hint: t("الأزرار والإشارات والتمييز", "Buttons, mentions, highlights") },
    { key: "accentHi", label: t("المميز الفاتح", "Accent light"), hint: t("الروابط واللمسات الساطعة", "Links and bright touches") },
    { key: "accent2", label: t("المميز 2", "Accent 2"), hint: t("شارات ونقاط غير المقروء", "Unread badges and dots") },
    { key: "accent3", label: t("المميز 3", "Accent 3"), hint: t("ألوان الروابط", "Link color") },
    { key: "text", label: t("النص", "Text"), hint: t("لون النص الأساسي", "Main text color") },
    { key: "muted", label: t("الخافت", "Muted"), hint: t("العناوين الهادئة والقنوات", "Quiet labels and channels") }
];

const COLOR_FALLBACK: Partial<Record<keyof StudioColors, keyof StudioColors>> = {
    accent2: "accent",
    accent3: "accentHi"
};

interface ColorRowProps {
    label: string;
    hint: string;
    value: string;
    onChange(value: string): void;
}

function ColorRow({ label, hint, value, onChange }: ColorRowProps) {
    const [draft, setDraft] = useState(value);

    useEffect(() => setDraft(value), [value]);

    return (
        <div className={cl("row")}>
            <ColorPicker
                color={parseInt(value.slice(1), 16)}
                onChange={color => color != null && onChange(`#${color.toString(16).padStart(6, "0")}`)}
            />
            <div className={cl("grow")}>
                <BaseText size="sm" weight="semibold">{label}</BaseText>
                <BaseText size="xs" className={cl("hint")}>{hint}</BaseText>
            </div>
            <div className={cl("hex")}>
                <TextInput
                    value={draft}
                    maxLength={7}
                    onChange={(text: string) => {
                        setDraft(text);
                        const hex = text.trim().toLowerCase();
                        if (HEX_RE.test(hex)) onChange(hex);
                    }}
                />
            </div>
        </div>
    );
}

export function PreviewPane({ params }: { params: StudioParams; }) {
    const p = derivePalette(params);
    const surface = (hex: string) => params.opacity >= 100 ? hex : `rgb(${hexToRgbTriplet(hex)} / ${params.opacity}%)`;
    const layers = [
        params.pattern && `${PATTERNS[params.pattern](p.accentHi)} repeat`,
        params.bgUrl && `url("${params.bgUrl}") center / cover`
    ].filter(Boolean);

    return (
        <div
            className={cl("preview")}
            style={{ background: [...layers, p.bg[1]].join(", "), borderColor: p.line, fontFamily: FONTS[params.font]?.stack }}
        >
            <div className={cl("preview-guilds")} style={{ background: surface(p.bg[0]) }}>
                <div className={cl("preview-guild")} style={{ background: p.accent, borderRadius: Math.min(16, params.roundness) }} />
                <div className={cl("preview-guild")} style={{ background: p.bg[5] }} />
                <div className={cl("preview-guild")} style={{ background: p.bg[5] }}>
                    <div className={cl("preview-badge")} style={{ background: p.accent2, borderColor: p.bg[0] }} />
                </div>
            </div>
            <div className={cl("preview-channels")} style={{ background: surface(p.bg[2]) }}>
                <div className={cl("preview-title")} style={{ color: p.text }}>FluxCord</div>
                {["general", "themes", "voice-chat"].map((channel, i) => (
                    <div
                        key={channel}
                        className={cl("preview-channel")}
                        style={{ color: i === 1 ? p.text : p.muted, background: i === 1 ? `${p.accent}22` : "transparent" }}
                    >
                        # {channel}
                    </div>
                ))}
            </div>
            <div className={cl("preview-chat")} style={{ background: surface(p.bg[3]) }}>
                <div className={cl("preview-messages")}>
                    <div>
                        <span className={cl("preview-author")} style={{ color: p.accentHi }}>nova</span>
                        <span style={{ color: p.text }}> {t("شاهد هذا", "check this out")} </span>
                        <span style={{ color: p.accent3 }}>example.com</span>
                    </div>
                    <div>
                        <span className={cl("preview-author")} style={{ color: p.soft }}>atlas</span>
                        <span style={{ color: p.text }}> {t("صنعته بنفسي", "made it myself")} </span>
                        <span className={cl("preview-mention")} style={{ color: p.accentHi, background: `${p.accent}24` }}>@nova</span>
                    </div>
                    <div style={{ color: p.muted }}>{t("nova يكتب…", "nova is typing…")}</div>
                </div>
                <div
                    className={cl("preview-input")}
                    style={{ background: surface(p.bg[4]), borderColor: p.line, borderRadius: params.roundness, color: p.muted }}
                >
                    {t("راسل #themes", "Message #themes")}
                </div>
            </div>
        </div>
    );
}

interface ChoiceProps {
    ids: string[];
    value: string;
    noneLabel: string;
    label(id: string): string;
    onChange(id: string): void;
}

function Choices({ ids, value, noneLabel, label, onChange }: ChoiceProps) {
    return (
        <div className={cl("buttons")}>
            {["", ...ids].map(id => (
                <Button key={id} size="small" variant={value === id ? "primary" : "secondary"} onClick={() => onChange(id)}>
                    {id ? label(id) : noneLabel}
                </Button>
            ))}
        </div>
    );
}

interface EditorProps {
    rootProps: ModalProps;
    initial: StudioParams;
    initialFileName?: string;
    onSaved(): void;
}

function EditorModal({ rootProps, initial, initialFileName, onSaved }: EditorProps) {
    const [params, setParams] = useState(initial);
    const [resets, setResets] = useState(0);
    const [busy, setBusy] = useState(false);

    const name = params.name.trim();
    const nameValid = NAME_RE.test(name);
    const bgUrlValid = !params.bgUrl || isValidBgUrl(params.bgUrl);
    const patch = (changes: Partial<StudioParams>) => setParams(prev => ({ ...prev, ...changes }));

    async function save() {
        setBusy(true);
        try {
            enableTheme(await saveTheme({ ...params, name }, initialFileName));
            showToast(t(`تم حفظ "${name}" وتطبيقه.`, `"${name}" saved and applied.`), Toasts.Type.SUCCESS);
            onSaved();
            rootProps.onClose();
        } catch (e) {
            logger.error("Failed to save theme", e);
            showToast(t("تعذر حفظ الثيم.", "Could not save the theme."), Toasts.Type.FAILURE);
        } finally {
            setBusy(false);
        }
    }

    return (
        <ModalRoot {...rootProps} size={ModalSize.MEDIUM}>
            <ModalHeader>
                <BaseText size="lg" weight="semibold" className={cl("title")}>FluxThemeStudio</BaseText>
                <ModalCloseButton onClick={rootProps.onClose} />
            </ModalHeader>
            <ModalContent>
                <PreviewPane params={params} />

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("اسم الثيم", "Theme name")}</BaseText>
                <TextInput value={params.name} onChange={(value: string) => patch({ name: value })} maxLength={40} />
                {!nameValid && (
                    <BaseText size="xs" className={cl("hint")}>
                        {t("استخدم 1 إلى 40 حرفاً إنجليزياً أو رقماً أو مسافة أو - ' ! & .", "Use 1 to 40 letters, numbers, spaces or - ' ! & .")}
                    </BaseText>
                )}

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("الألوان", "Colors")}</BaseText>
                {COLOR_FIELDS.map(({ key, label, hint }) => {
                    const fallback = COLOR_FALLBACK[key];
                    return (
                        <ColorRow
                            key={key}
                            label={label}
                            hint={hint}
                            value={params.colors[key] || (fallback && params.colors[fallback]) || "#000000"}
                            onChange={value => setParams(prev => ({ ...prev, colors: { ...prev.colors, [key]: value } }))}
                        />
                    );
                })}

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("استدارة الحواف", "Roundness")}</BaseText>
                <Slider
                    key={`roundness-${resets}`}
                    initialValue={params.roundness}
                    minValue={0}
                    maxValue={MAX_ROUNDNESS}
                    markers={[0, 4, 8, 12, 16, 20, 24]}
                    stickToMarkers={false}
                    onValueChange={(value: number) => patch({ roundness: Math.round(value) })}
                    onValueRender={(value: number) => `${Math.round(value)}px`}
                />

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("صورة الخلفية", "Background image")}</BaseText>
                <TextInput
                    value={params.bgUrl}
                    onChange={(value: string) => patch({ bgUrl: value.trim() })}
                    placeholder="https://i.imgur.com/wallpaper.png"
                    maxLength={MAX_BG_URL_LEN}
                />
                <BaseText size="xs" className={cl("hint")}>
                    {bgUrlValid
                        ? t("اختياري. رابط https مباشر لصورة من موقع يسمح به FluxCord مثل Imgur أو روابط ديسكورد.", "Optional. A direct https image link from a host FluxCord allows, such as Imgur or Discord's CDN.")
                        : t("استخدم رابط https مباشراً لصورة.", "Use a direct https image link.")}
                </BaseText>

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("النقش", "Pattern")}</BaseText>
                <Choices ids={PATTERN_IDS} value={params.pattern} noneLabel={t("بدون", "None")} label={id => id} onChange={pattern => patch({ pattern })} />

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("الخط", "Font")}</BaseText>
                <Choices ids={FONT_IDS} value={params.font} noneLabel={t("الافتراضي", "Default")} label={id => FONTS[id].label} onChange={font => patch({ font })} />

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("عتامة الأسطح", "Surface opacity")}</BaseText>
                <Slider
                    key={`opacity-${resets}`}
                    initialValue={params.opacity}
                    minValue={0}
                    maxValue={100}
                    markers={[0, 25, 50, 75, 100]}
                    stickToMarkers={false}
                    onValueChange={(value: number) => patch({ opacity: Math.round(value) })}
                    onValueRender={(value: number) => `${Math.round(value)}%`}
                />
                <BaseText size="xs" className={cl("hint")}>
                    {t("100% معتم تماماً وأخف على جهازك. اخفضها لتظهر الخلفية من ورائها.", "100% is fully solid and lightest on your PC. Lower it to let the backdrop show through.")}
                </BaseText>

                <BaseText size="sm" weight="semibold" className={cl("label")}>{t("تمويه الخلفية", "Backdrop blur")}</BaseText>
                <Slider
                    key={`blur-${resets}`}
                    initialValue={params.blur}
                    minValue={0}
                    maxValue={MAX_BLUR}
                    markers={[0, 6, 12, 18, 24]}
                    stickToMarkers={false}
                    onValueChange={(value: number) => patch({ blur: Math.round(value) })}
                    onValueRender={(value: number) => `${Math.round(value)}px`}
                />
                <BaseText size="xs" className={cl("hint")}>
                    {t("يضفي مظهراً زجاجياً على المحادثة والأشرطة الجانبية. يتوقف عندما يطلب النظام تقليل الشفافية.", "Frosts the chat and sidebars. Turns off when your system asks for reduced transparency.")}
                </BaseText>

                <FormSwitch
                    className={cl("label")}
                    title={t("خلفية متلألئة", "Sparkle backdrop")}
                    description={t("ترسم توهجات ناعمة وأشكالاً ولمعات خلف كل شيء.", "Paints soft glows, diamonds and sparkles behind everything.")}
                    value={params.sparkles}
                    onChange={sparkles => patch({ sparkles })}
                    hideBorder
                />

                <div className={cl("footer")}>
                    <TextButton
                        variant="danger"
                        onClick={() => {
                            setParams({ ...defaultParams(), name: params.name });
                            setResets(resets + 1);
                        }}
                    >
                        {t("إعادة الضبط", "Reset")}
                    </TextButton>
                    <TextButton onClick={rootProps.onClose}>{t("إلغاء", "Cancel")}</TextButton>
                    <Button disabled={!nameValid || !bgUrlValid || busy} onClick={save}>{t("حفظ وتطبيق", "Save & apply")}</Button>
                </div>
            </ModalContent>
        </ModalRoot>
    );
}

function shareInChat(params: StudioParams) {
    const channel = getCurrentChannel();
    if (!channel) return showToast(t("افتح محادثة أولاً لمشاركته فيها.", "Open a chat first to post it there."), Toasts.Type.FAILURE);
    UploadHandler.promptToUpload([buildThemeFile(params)], channel, DraftType.ChannelMessage);
}

function StudioListModal({ rootProps }: { rootProps: ModalProps; }) {
    const forceUpdate = useForceUpdater();

    useEffect(() => void loadThemes().then(forceUpdate), []);

    function openEditor(initial: StudioParams, fileName?: string) {
        openModal(props => <EditorModal rootProps={props} initial={initial} initialFileName={fileName} onSaved={forceUpdate} />);
    }

    async function importFile() {
        const file = await chooseFile(`${FILE_SUFFIX},.kctheme,application/json`);
        if (!file) return;
        try {
            openEditor(parseThemeFile(await file.text()).params);
        } catch (e) {
            logger.warn("Failed to import theme", e);
            showToast(t("هذا الملف ليس ثيماً صالحاً.", "That file is not a valid Studio theme."), Toasts.Type.FAILURE);
        }
    }

    function confirmDelete(fileName: string, params: StudioParams) {
        Alerts.show({
            title: t("حذف الثيم؟", "Delete theme?"),
            body: t(`سيُحذف "${params.name}" من مجلد الثيمات نهائياً.`, `This permanently removes "${params.name}" from your themes folder.`),
            confirmText: t("حذف", "Delete"),
            cancelText: t("إلغاء", "Cancel"),
            onConfirm: () => void removeTheme(fileName).then(forceUpdate)
        });
    }

    const themes = Object.entries(getThemes());

    return (
        <ModalRoot {...rootProps} size={ModalSize.MEDIUM}>
            <ModalHeader>
                <BaseText size="lg" weight="semibold" className={cl("title")}>FluxThemeStudio</BaseText>
                <ModalCloseButton onClick={rootProps.onClose} />
            </ModalHeader>
            <ModalContent>
                <BaseText size="sm" className={cl("label")}>
                    {t(
                        "اصنع ثيم ديسكورد خاصاً بك من بضعة ألوان دون كتابة CSS. الثيمات المحفوظة تُطبَّق فوراً وتُحفظ في مجلد الثيمات.",
                        "Build your own Discord theme from a few colors, no CSS needed. Saved themes apply instantly and live in your themes folder."
                    )}
                </BaseText>

                {themes.length === 0 && <BaseText className={cl("label")}>{t("لا توجد ثيمات بعد، أنشئ أول ثيم لك.", "No Studio themes yet, create your first one.")}</BaseText>}

                {themes.map(([fileName, params]) => {
                    const p = derivePalette(params);
                    const enabled = isThemeEnabled(fileName);
                    return (
                        <div key={fileName} className={cl("row")}>
                            <div className={cl("swatches")} style={{ borderColor: p.line }}>
                                {[p.bg[1], p.bg[3], p.accent, p.accentHi, p.text].map((color, i) => (
                                    <div key={i} className={cl("swatch")} style={{ background: color }} />
                                ))}
                            </div>
                            <div className={cl("grow")}>
                                <BaseText weight="semibold">{params.name}</BaseText>
                                {enabled && <BaseText size="xs" className={cl("hint")}>{t("مفعّل", "Active")}</BaseText>}
                            </div>
                            <Button
                                size="small"
                                variant={enabled ? "secondary" : "primary"}
                                onClick={() => {
                                    if (enabled) disableTheme(fileName);
                                    else enableTheme(fileName);
                                    forceUpdate();
                                }}
                            >
                                {enabled ? t("تعطيل", "Disable") : t("تطبيق", "Apply")}
                            </Button>
                            <TextButton onClick={() => openEditor(params, fileName)}>{t("تعديل", "Edit")}</TextButton>
                            <TextButton onClick={() => shareInChat(params)}>{t("مشاركة", "Share")}</TextButton>
                            <TextButton onClick={() => saveFile(buildThemeFile(params))}>{t("تصدير", "Export")}</TextButton>
                            <TextButton variant="danger" onClick={() => confirmDelete(fileName, params)}>{t("حذف", "Delete")}</TextButton>
                        </div>
                    );
                })}

                <div className={cl("footer")}>
                    <TextButton onClick={importFile}>{t("استيراد ملف", "Import file")}</TextButton>
                    <Button onClick={() => openEditor(defaultParams())}>{t("ثيم جديد", "New theme")}</Button>
                </div>
            </ModalContent>
        </ModalRoot>
    );
}

export function openStudio() {
    openModal(props => <StudioListModal rootProps={props} />);
}
