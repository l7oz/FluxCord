/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as t from "@vencord/discord-types";
import { filters, findByCodeLazy, mapMangledModuleLazy } from "@webpack";

import { Checkbox } from "./components";
import { React, useState } from "./react";

export const Modal: t.Modal = findByCodeLazy("leadingLayout:", "actions:", ".message");

// Discord removed its own ConfirmModal. Its confirm dialogs now render this generic modal with an actions list.
const ActionModal: t.Modal = findByCodeLazy("actionBarInputLayout:");

export const ConfirmModal: t.ConfirmModal = function ConfirmModal({ variant = "critical-primary", confirmText, cancelText = "Cancel", onConfirm, onCancel, onCloseCallback, checkboxProps, ...props }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    React.useEffect(() => () => onCloseCallback?.(), []);

    function cancel() {
        onCancel?.();
        props.onClose();
    }

    async function confirm() {
        let message: string | null = null;
        setLoading(true);
        try {
            await onConfirm?.(text => message = text);
            props.onClose();
        } catch {
            setError(message ?? "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }

    return React.createElement(ActionModal, {
        ...props,
        onClose: cancel,
        notice: error ? { type: "critical", message: error } : props.notice,
        actionBarInput: checkboxProps
            ? React.createElement(Checkbox, {
                value: checkboxProps.checked,
                onChange: (_: unknown, checked: boolean) => checkboxProps.onChange(checked),
                type: "inverted"
            }, checkboxProps.label ?? "Don't show again")
            : props.actionBarInput,
        actions: [
            { text: cancelText, variant: "secondary", onClick: cancel, disabled: loading },
            { text: confirmText, variant: /critical|danger/i.test(variant) ? "critical-primary" : variant, onClick: confirm, loading }
        ]
    });
};

// Modal key: "Media Viewer Modal"
export const openMediaModal: (props: t.MediaModalProps) => void = findByCodeLazy("hasMediaOptions", "shouldHideMediaOptions");

const ModalAPI: t.ModalAPI = mapMangledModuleLazy(".modalKey?", {
    openModalLazy: filters.byCode(".modalKey?"),
    openModal: filters.byCode(",instant:"),
    closeModal: filters.byCode(".onCloseCallback()"),
    closeAllModals: filters.byCode(".getState();for", " in ")
});

export const { openModalLazy, openModal, closeModal, closeAllModals } = ModalAPI;
