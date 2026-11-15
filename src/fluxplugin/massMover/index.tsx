/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { t } from "@utils/fluxI18n";
import { Logger } from "@utils/Logger";
import { sleep } from "@utils/misc";
import definePlugin, { makeRange, OptionType } from "@utils/types";
import type { Channel } from "@vencord/discord-types";
import { ChannelType } from "@vencord/discord-types/enums";
import { Alerts, ChannelStore, Constants, GuildChannelStore, GuildMemberStore, GuildRoleStore, Menu, PermissionsBits, PermissionStore, RestAPI, SelectedChannelStore, showToast, Toasts, VoiceStateStore } from "@webpack/common";

const logger = new Logger("MassMover");

let moving = false;

const settings = definePluginSettings({
    moveDelay: {
        type: OptionType.SLIDER,
        description: t("عدد الثواني بين كل نقل وآخر لتجنب حدود المعدل.", "Seconds to wait between each move to avoid rate limits."),
        markers: makeRange(0, 3, 0.25),
        default: 0.5,
        stickToMarkers: false
    },
    confirm: {
        type: OptionType.BOOLEAN,
        description: t("اطلب التأكيد قبل نقل الأعضاء.", "Ask for confirmation before moving members."),
        default: true
    }
});

function getVoiceUsers(target: Channel): string[] {
    const guildChannels: { VOCAL: { channel: Channel; }[]; } = GuildChannelStore.getChannels(target.guild_id);
    return guildChannels.VOCAL
        .map(({ channel }) => channel)
        .filter(channel => channel.id !== target.id)
        .flatMap(channel => Object.keys(VoiceStateStore.getVoiceStatesForChannel(channel.id)));
}

async function moveUser(guildId: string, userId: string, channelId: string): Promise<number> {
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            await RestAPI.patch({
                url: Constants.Endpoints.GUILD_MEMBER(guildId, userId),
                body: { channel_id: channelId }
            });
            return 200;
        } catch (e) {
            const { status, body } = e as { status?: number; body?: { retry_after?: number; }; };
            if (status !== 429 || attempt) {
                logger.error(`Failed to move ${userId}`, e);
                return status ?? 0;
            }
            await sleep((body?.retry_after ?? 1) * 1000);
        }
    }
    return 0;
}

async function moveUsers(userIds: string[], target: Channel) {
    if (moving) return showToast(t("هناك عملية نقل جارية بالفعل.", "A move is already running."), Toasts.Type.FAILURE);
    moving = true;

    const { moveDelay } = settings.store;
    let moved = 0;
    let problem = "";

    try {
        for (const userId of userIds) {
            if (!ChannelStore.getChannel(target.id)) {
                problem = t("القناة لم تعد موجودة.", "The channel no longer exists.");
                break;
            }

            const currentId = VoiceStateStore.getVoiceStateForUser(userId)?.channelId;
            if (!currentId || currentId === target.id) continue;

            const status = await moveUser(target.guild_id, userId, target.id);
            if (status === 200) moved++;
            else if (status === 403) {
                problem = t("ليست لديك صلاحية نقل الأعضاء إلى هنا.", "You are missing permission to move members here.");
                break;
            } else if (status === 429) {
                problem = t("ديسكورد يحدّ من الطلبات، حاول لاحقاً.", "Discord is rate limiting you, try again later.");
                break;
            }

            if (moveDelay) await sleep(moveDelay * 1000);
        }
    } finally {
        moving = false;
    }

    const summary = t(`تم نقل ${moved} من ${userIds.length}.`, `Moved ${moved} of ${userIds.length} users.`);
    showToast(problem ? `${summary} ${problem}` : summary, moved && !problem ? Toasts.Type.SUCCESS : Toasts.Type.FAILURE);
}

function requestMove(userIds: string[], target: Channel) {
    if (!settings.store.confirm) return void moveUsers(userIds, target);

    Alerts.show({
        title: t("نقل الأعضاء؟", "Move members?"),
        body: t(
            `سيتم نقل ${userIds.length} عضو إلى "${target.name}". قد يرصد ديسكورد الحسابات التي تؤتمت الإجراءات، فاستخدمه على مسؤوليتك.`,
            `This moves ${userIds.length} members into "${target.name}". Discord can flag accounts that automate actions, so use it at your own risk.`
        ),
        confirmText: t("نقل", "Move"),
        cancelText: t("إلغاء", "Cancel"),
        onConfirm: () => void moveUsers(userIds, target)
    });
}

const ChannelContext: NavContextMenuPatchCallback = (children, { channel }: { channel: Channel; }) => {
    if (!channel || (channel.type !== ChannelType.GUILD_VOICE && channel.type !== ChannelType.GUILD_STAGE_VOICE)) return;
    if (!PermissionStore.can(PermissionsBits.MOVE_MEMBERS, channel)) return;

    const users = getVoiceUsers(channel);

    const myChannelId = SelectedChannelStore.getVoiceChannelId();
    const myChannel = myChannelId == null || myChannelId === channel.id ? null : ChannelStore.getChannel(myChannelId);
    const swapChannel = myChannel?.guild_id === channel.guild_id && PermissionStore.can(PermissionsBits.MOVE_MEMBERS, myChannel) ? myChannel : null;
    const usersHere = swapChannel ? Object.keys(VoiceStateStore.getVoiceStatesForChannel(channel.id)) : [];
    const usersWithMe = swapChannel ? Object.keys(VoiceStateStore.getVoiceStatesForChannel(swapChannel.id)) : [];

    if (!users.length && !usersHere.length && !usersWithMe.length) return;

    const roleIds = new Set<string>();
    for (const userId of users)
        GuildMemberStore.getMember(channel.guild_id, userId)?.roles.forEach(id => roleIds.add(id));
    const roles = GuildRoleStore.getSortedRoles(channel.guild_id).filter(role => roleIds.has(role.id));

    children.splice(-1, 0, (
        <Menu.MenuItem id="vc-mass-move" label={t("نقل جماعي", "Mass Move")}>
            {users.length > 0 && (
                <Menu.MenuItem
                    id="vc-mass-move-everyone"
                    label={t(`انقل الجميع إلى هنا (${users.length})`, `Move everyone here (${users.length})`)}
                    action={() => requestMove(users, channel)}
                />
            )}
            {swapChannel && usersHere.length > 0 && (
                <Menu.MenuItem
                    id="vc-mass-move-pull"
                    label={t(`اسحب هذه القناة إليّ (${usersHere.length})`, `Pull this channel to me (${usersHere.length})`)}
                    action={() => requestMove(usersHere, swapChannel)}
                />
            )}
            {swapChannel && usersWithMe.length > 0 && (
                <Menu.MenuItem
                    id="vc-mass-move-push"
                    label={t(`انقل قناتي إلى هنا (${usersWithMe.length})`, `Move my channel here (${usersWithMe.length})`)}
                    action={() => requestMove(usersWithMe, channel)}
                />
            )}
            {roles.length > 0 && (
                <Menu.MenuItem id="vc-mass-move-role" label={t("انقل رتبة إلى هنا", "Move role here")}>
                    {roles.map(role => (
                        <Menu.MenuItem
                            key={role.id}
                            id={`vc-mass-move-role-${role.id}`}
                            label={role.name}
                            action={() => requestMove(
                                users.filter(userId => GuildMemberStore.getMember(channel.guild_id, userId)?.roles.includes(role.id)),
                                channel
                            )}
                        />
                    ))}
                </Menu.MenuItem>
            )}
        </Menu.MenuItem>
    ));
};

export default definePlugin({
    name: "MassMover",
    description: t(
        "انقر بزر الفأرة الأيمن على قناة صوتية لسحب الجميع، أو أصحاب رتبة معينة، إليها أو لتبديل أعضائها مع قناتك الصوتية. غير مستحسن: قد يرصد ديسكورد الحسابات التي تؤتمت الإجراءات، فاستخدمه على مسؤوليتك.",
        "Right click a voice channel to pull everyone, or everyone with a certain role, into it, or to swap its members with your own voice channel. Not recommended: Discord can flag accounts that automate actions, so use it at your own risk."
    ),
    authors: [{ name: "Kittycord", id: 0n }],
    tags: ["Voice", "Servers"],
    settings,

    contextMenus: {
        "channel-context": ChannelContext
    }
});
