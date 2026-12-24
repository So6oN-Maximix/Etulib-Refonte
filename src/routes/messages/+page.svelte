<script lang="ts">
    import { tick } from "svelte";
    import { refreshAll } from "$app/navigation";
    import { enhance } from "$app/forms";
    import type { PageProps } from "./$types";
    import { showToast } from "#lib/toast.svelte.ts";
    import { MIME_LABELS } from "#lib/constants.ts";

    let { data }: PageProps = $props();

    let messageText = $state("");
    
    let selectedConvId = $state<number | null>(null);
    const selectedConv = $derived(data.conversations.find(conv => conv.id === selectedConvId) ?? null);
    let readConvIds = $state<number[]>([]);

    async function selectConversation(conv: (typeof data.conversations)[number]) {
        selectedConvId = conv.id;

        if (conv.unread > 0 && !conv.readOnly && !readConvIds.includes(conv.id)) {
            readConvIds = [...readConvIds, conv.id];

            const formData = new FormData();
            formData.append("convId", String(conv.id));

            await fetch("?/markAsRead", {
                method: "POST",
                body: formData
            });
            await refreshAll();
        }
    }

    let chatContainer = $state<HTMLDivElement | null>(null);
    async function scrollToBottom(smooth = false) {
        await tick();
        if (!chatContainer) return;

        chatContainer.scrollTo({
            top: chatContainer.scrollHeight,
            behavior: smooth ? "smooth" : "instant"
        });
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (!messageText.trim() && attachedFiles.length <= 0) return;

            const form = (event.currentTarget as HTMLTextAreaElement).form;
            form?.requestSubmit();
        }
    }

    interface AttachedItem {
        id: string;
        file: File;
        previewUrl: string | null;
    }

    let fileInput = $state<HTMLInputElement | null>(null);
    let attachedFiles = $state<AttachedItem[]>([]);

    function formatFileSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} o`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
    }

    function handleFilesSelected(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        if (!input.files?.length) return;

        const newItems: AttachedItem[] = Array.from(input.files).map((file) => ({
            id: crypto.randomUUID(),
            file,
            previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null
        }));

        attachedFiles = [...attachedFiles, ...newItems];
        input.value = "";
    }

    function removeAttachment(id: string) {
        const target = attachedFiles.find((item) => item.id === id);
        if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
        attachedFiles = attachedFiles.filter((item) => item.id !== id);
    }

    function clearAttachments() {
        for (const item of attachedFiles) {
            if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        }
        attachedFiles = [];
    }

    function formatSize(bytes: number) { return bytes < 1024 * 1024 ? Math.round(bytes / 1024) + " Ko" : (bytes / 1024 / 1024).toFixed(1).replace(".", ",") + " Mo"; }

    function isSameDay(a: Date | string, b: Date | string): boolean {
        const d1 = new Date(a);
        const d2 = new Date(b);
        return (
            d1.getFullYear() === d2.getFullYear() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getDate() === d2.getDate()
        );
    }
</script>

<svelte:head>
    <title>Messages – Etulib</title>
</svelte:head>

<div class="inbox" id="inbox" class:open={selectedConv}>
    <aside class="inbox-side" aria-label="Conversations" id="conversation">
        <div class="inbox-side-head">
            <h1>Messages</h1>
            <input type="search" id="thread-search" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation">
        </div>
        {#if data.conversations.length > 0}
        <ul class="threads">
            {#each data.conversations as conv}
            {@const isSelected = selectedConvId === conv.id}
            <li>
                <a href="/" class:unread={conv.unread > 0} aria-current={isSelected ? "true" : undefined} onclick={async event => {
                    event.preventDefault();
                    selectConversation(conv);
                    await scrollToBottom(true);
                }}>
                    <span class="avatar">{(conv.userInfo.user.firstName[0] + conv.userInfo.user.lastName[0]).toUpperCase()}</span>
                    <span class="t-name">
                        {conv.userInfo.user.firstName} {conv.userInfo.user.lastName.toUpperCase()}
                        {#if conv.childName}
                        <small> · {conv.childName}</small>
                        {/if}
                    </span>
                    <span class="t-time">{conv.lastMsg?.sendTime ?? ""}</span>
                    <span class="t-preview">{conv.lastMsg?.body.replace("<b>", "").replace("</b>", "") ?? ""}</span>
                    {#if conv.unread > 0}
                    <span class="badge">{conv.unread}</span>
                    {/if}
                </a>
            </li>
            {/each}
        </ul>
        {:else}
        <p class="empty">Aucune conversation pour le moment. Elles apparaissent dès qu'un cours est réservé ou qu'un message est envoyé depuis la fiche d'un professeur.</p>
        {/if}
    </aside>

    <section class="thread" class:read-only={selectedConv?.readOnly} aria-label="Conversation">
    {#if selectedConv}
        <div class="thread-head">
            <button type="button" class="thread-back" aria-label="Retour aux conversations" onclick={() => (selectedConvId = null)}>←</button>
            <span class="avatar">{(selectedConv.userInfo.user.firstName[0] + selectedConv.userInfo.user.lastName[0]).toUpperCase()}</span>
            <div>
                <b>{selectedConv.userInfo.user.firstName} {selectedConv.userInfo.user.lastName.toUpperCase()}</b>
                <small>{selectedConv.userType}{selectedConv.childName ? ` · Cours de ${selectedConv.childName}` : ""}</small>
            </div>
            {#if selectedConv.userType === "Professeur"}
                <a href="/tutor?id={selectedConv.userId}" class="link-quiet">Voir la fiche</a>
            {/if}
        </div>

        {#if selectedConv.readOnly}
            <p class="thread-note">En tant que parent, vous voyez les échanges de {selectedConv.childName} avec son professeur.</p>
        {/if}

        <div class="chat" id="chat" bind:this={chatContainer} aria-live="polite">
            {#each selectedConv.messages as msg, index (msg.id)}
                {@const prevMsg = selectedConv.messages[index - 1]}
                {@const showDaySep = !prevMsg || !isSameDay(prevMsg.createdAt, msg.createdAt)}

                {#if showDaySep}
                    {@const formattedDate = msg.createdAt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                    <p class="day-sep">{formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1)}</p>
                {/if}

                {#if msg.senderId === 0}
                    <div class="system-event">
                        <span>{@html msg.body}</span>
                    </div>
                {:else}
                    <div class="msg {data.user?.profileId === msg.senderId ? "out" : "in"}">
                        {msg.body}
                        {#each msg.attachments as attachment}
                            <div class="msg-file">
                                <span class="file-ext">{MIME_LABELS[attachment.mimeType as keyof typeof MIME_LABELS]}</span>
                                <div class="file-meta">
                                    <a href="/attachments?id={attachment.id}" data-sveltekit-reload>{attachment.originalName}</a>
                                    <p class="file-size">{formatSize(attachment.size)}</p>
                                </div>
                            </div>
                        {/each}
                        <time>{msg.sendTime}</time>
                    </div>
                {/if}
            {/each}
        </div>

        <form method="POST" action="?/sendMsg" enctype="multipart/form-data" class="composer" use:enhance={({ formData }) => {
            for (const item of attachedFiles) formData.append("files", item.file);
            return async ({ result, update }) => {
                if (result.type === "failure") {
                    showToast("Erreur lors de l'envoi du message", "error");
                    return;
                }
                await update({ reset: false });
                messageText = "";
                clearAttachments();
                await scrollToBottom(true);
            };
        }}>
            <div id="attach-preview" class="attachment-preview">
            {#each attachedFiles as item (item.id)}
                <div class="preview-file" class:is-image={Boolean(item.previewUrl)}>
                    {#if item.previewUrl}
                        <img src={item.previewUrl} alt={item.file.name} class="preview-thumb" />
                    {:else}
                        <div class="file-meta">
                            <span class="file-name">{item.file.name}</span>
                            <small class="file-size">{formatFileSize(item.file.size)}</small>
                        </div>
                    {/if}
                    <button
                        type="button"
                        class="remove-file-btn"
                        aria-label="Retirer {item.file.name}"
                        onclick={() => removeAttachment(item.id)}
                    >×</button>
                </div>
            {/each}
            </div>
            <div class="composer-inputs">
                <button type="button" class="btn-line" onclick={() => fileInput?.click()}>Joindre</button>
                <input type="file" bind:this={fileInput} onchange={handleFilesSelected} multiple hidden>
                <textarea name="message" rows="1" bind:value={messageText} onkeydown={handleKeydown} placeholder="Écrire un message…" aria-label="Votre message"></textarea>
                <input name="convId" type="text" value={selectedConvId} hidden>
                <button type="submit" class="btn-search">Envoyer</button>
            </div>
        </form>
    {:else}
        <div class="chat" id="chat" aria-live="polite">
            <div class="chat-empty" id="chat-select">
                <span class="chat-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg></span>
                <p><b>Sélectionnez une conversation</b></p>
                <p>Cliquez sur une conversation à gauche pour afficher vos messages.</p>
            </div>
        </div>
    {/if}
    </section>
</div>

<style>
    .inbox {
        display: grid;
        grid-template-columns: 340px minmax(0, 1fr);
        grid-template-rows: minmax(0, 1fr);
        height: calc(100dvh - 90px);
        min-height: 0;
        background: #fff;
        overflow: hidden;
    }

    /* liste des conversations */
    .inbox-side{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--line)}

    .inbox-side-head{flex-shrink:0;padding:1rem 1rem .8rem}

    .inbox-side-head h1{margin-bottom:.7rem;font-size:1.5rem}

    .inbox-side-head input{width:100%;padding:.55rem .9rem;border:1px solid var(--line);border-radius:999px;background:var(--tint);font:inherit}

    .inbox-side-head input:focus{outline:0;border-color:var(--ink);background:#fff}

    .inbox-side .empty{margin:1rem;font-size:.92rem}

    .threads{flex:1;min-height:0;list-style:none;overflow-y:auto}

    .threads a{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.2rem .8rem;padding:.9rem 1rem;border-bottom:1px solid var(--line)}

    .threads a:hover{background:var(--tint)}

    .threads a[aria-current]{background:var(--tint);box-shadow:inset 3px 0 0 var(--ink)}

    .threads .avatar{grid-row:span 2}

    .t-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:var(--ink)}

    .t-name small{font-weight:400;color:var(--muted)}

    .t-time{font-size:.8rem;color:var(--muted)}

    .t-preview{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.9rem;color:var(--muted)}

    .threads .unread .t-preview{font-weight:600;color:var(--ink)}

    /* conversation : les messages défilent, la barre de saisie reste en bas */
    .thread{display:flex;flex-direction:column;min-width:0;min-height:0}

    .thread-head{flex-shrink:0;display:flex;align-items:center;gap:.8rem;padding:.8rem 1.1rem;border-bottom:1px solid var(--line)}

    .thread-head small{display:block;color:var(--muted)}

    .thread-head .link-quiet{margin-left:auto}

    .thread-back{display:none;padding:.2rem .4rem;background:none;border:0;font-size:1.4rem;line-height:1;color:var(--ink);cursor:pointer}

    .thread-note{flex-shrink:0;padding:.5rem 1.1rem;background:var(--tint);border-bottom:1px solid var(--line);font-size:.88rem;color:var(--muted)}

    .chat{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem;padding:1.1rem;overflow-y:auto;background:var(--paper)}

    .day-sep{align-self:center;margin:.4rem 0;font-size:.8rem;color:var(--muted)}

    .msg{max-width:min(560px,82%);padding:.55rem .85rem;background:#fff;border:1px solid var(--line);border-radius:14px;overflow-wrap:anywhere}

    .msg.out{align-self:flex-end;background:var(--ink);border-color:var(--ink);color:#fff}

    .msg time{display:block;margin-top:.2rem;font-size:.75rem;opacity:.65}

    .msg-file{display:flex;align-items:center;gap:.6rem;margin-top:.4rem}

    .composer {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        background: #fff;
        border-top: 1px solid var(--line);
    }

    .composer-inputs {
        display: flex;
        align-items: flex-end;
        gap: 0.5rem;
        padding: 0.8rem 1rem;
        width: 100%;
    }

    .composer-inputs textarea{flex:1;min-height:44px;max-height:140px;padding:.65rem .9rem;border:1px solid var(--line);border-radius:18px;font:inherit;resize:none}

    .composer-inputs textarea:focus{border-color:var(--ink);outline:0;box-shadow:0 0 0 3px var(--tint)}

    .composer-inputs .btn-search{padding:.7rem 1.4rem;border-radius:6px}

    /* aperçu des pièces jointes avant l'envoi */
    .attachment-preview{display:flex;gap:.75rem;padding:.9rem 1rem .2rem;overflow-x:auto}

    .attachment-preview:empty{display:none}

    .preview-file{position:relative;flex-shrink:0;display:flex;align-items:center;gap:.65rem;max-width:250px;padding:.5rem .9rem .5rem .5rem;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 1px 3px rgba(0,0,0,.06);animation:preview-in .18s ease-out}

    @keyframes preview-in{from{opacity:0;transform:translateY(6px) scale(.96)}to{opacity:1;transform:none}}

    .file-meta{min-width:0}

    .file-size{margin:0;font-size:.78rem;color:var(--muted)}

    .preview-file .file-name{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.9rem;font-weight:600;color:var(--ink)}

    .preview-file small{display:block;font-size:.78rem;color:var(--muted)}

    /* image : vignette seule, sans carte */
    .preview-file.is-image{padding:0;background:none;border:0;box-shadow:none}

    .preview-thumb{display:block;width:72px;height:72px;object-fit:cover;border-radius:14px;border:1px solid var(--line)}

    /* croix ronde dans le coin */
    .remove-file-btn{position:absolute;top:-8px;right:-8px;display:grid;place-items:center;width:22px;height:22px;padding:0;background:var(--ink);border:2px solid #fff;border-radius:50%;font-size:.95rem;line-height:1;color:#fff;cursor:pointer;transition:background .15s,transform .15s}

    .remove-file-btn:hover{background:#ef4444;transform:scale(1.1)}

    @media (max-width:800px) {
        .inbox{grid-template-columns:1fr}
        .thread{display:none}
        .thread-back{display:block}
    }

    /* Badge d'événement système dans la conversation */
    .system-event {
        align-self: center;
        margin: 1rem auto;
        padding: 0.5rem 1.25rem;
        background: var(--tint);
        border: 1px solid var(--line);
        border-radius: 999px;
        font-size: 0.85rem;
        color: var(--muted);
        text-align: center;
        max-width: 90%;
    }

    /* conversation vide */
    .chat-empty{margin:auto;max-width:340px;padding:1rem;text-align:center;color:var(--muted)}

    .chat-empty b{font-family:"Bricolage Grotesque",sans-serif;font-size:1.15rem;color:var(--ink)}

    .chat-empty-icon{display:grid;place-items:center;width:56px;height:56px;margin:0 auto .8rem;border:1.5px dashed var(--ink);border-radius:50%;color:var(--ink)}

    .chat-empty-icon svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}

    .thread.read-only .composer{display:none}

    @media (max-width:800px) {
        .inbox { height: calc(100dvh - 71px) }
        .inbox.open .inbox-side { display: none }
        .inbox.open .thread { display: flex }
        .composer-inputs { padding: .6rem; gap: .4rem }
        .composer-inputs textarea { min-width: 0 }
        .composer-inputs .btn-search, .composer-inputs .btn-line { padding: .7rem .8rem }
    }
</style>