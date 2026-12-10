<script lang="ts">
    const CONTACT_EMAIL = "contact@etulib.fr";

    const SUBJECTS = [
        "Question générale",
        "Problème avec mon compte",
        "Réservation ou cours",
        "Je suis tuteur",
        "Signaler un utilisateur ou un contenu",
        "Mes données personnelles",
        "Autre"
    ];

    let name = $state("");
    let email = $state("");
    let subject = $state(SUBJECTS[0]);
    let message = $state("");
    let sent = $state(false);

    function send(event: SubmitEvent) {
        event.preventDefault();
        const body = `${message.trim()}\n\n—\n${name.trim()} (${email.trim()})`;
        const subjectLine = `[Etulib] ${subject}`;
        window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjectLine)}&body=${encodeURIComponent(body)}`;
        sent = true;
    }
</script>

<svelte:head>
    <title>Contact – Etulib</title>
    <meta name="description" content="Une question, un souci ou une suggestion ? Contactez l'équipe Etulib." />
</svelte:head>

<section class="page-head seyes">
    <div class="container">
        <div class="page-head-inner">
            <span class="note">On vous répond !</span>
            <h1>Nous contacter</h1>
            <p class="head-sub">Une question, un souci ou une idée ? Écrivez-nous, nous vous répondons en général sous 48 heures ouvrées.</p>
        </div>
    </div>
</section>

<div class="container contact-layout">
    <div class="contact-card">
        <h2>Envoyer un message</h2>
        <form class="form" onsubmit={send}>
            <label>Nom<input type="text" name="name" autocomplete="name" bind:value={name} required></label>
            <label>Adresse e-mail<input type="email" name="email" autocomplete="email" bind:value={email} required></label>
            <label class="full">Sujet
                <select name="subject" bind:value={subject}>
                    {#each SUBJECTS as option}
                        <option value={option}>{option}</option>
                    {/each}
                </select>
            </label>
            <label class="full">Message
                <textarea name="message" maxlength="1500" placeholder="Dites-nous tout…" bind:value={message} required></textarea>
            </label>
            {#if sent}
                <p class="form-msg ok full" role="status">
                    Votre application de messagerie devrait s'ouvrir avec le message prêt à envoyer. Sinon, écrivez-nous directement à <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
                </p>
            {/if}
            <div class="form-actions">
                <button type="submit" class="btn-search">Envoyer</button>
                <span class="form-hint">{message.length} / 1500</span>
            </div>
        </form>
    </div>

    <aside class="contact-side" aria-label="Autres moyens d'obtenir de l'aide">
        <div class="side-block">
            <h3>Par e-mail</h3>
            <p>Pour toute demande, vous pouvez aussi nous écrire directement.</p>
            <a href="/contact" class="link-quiet">{CONTACT_EMAIL}</a>
        </div>
        <div class="side-block">
            <h3>Réponses rapides</h3>
            <p>Beaucoup de questions courantes sont déjà traitées sur la page d'accueil.</p>
            <a href="/#faq" class="link-quiet">Voir les questions fréquentes</a>
        </div>
        <div class="side-block">
            <h3>Vos données</h3>
            <p>Pour exercer vos droits (accès, rectification, suppression), choisissez le sujet « Mes données personnelles ».</p>
            <a href="/cgu#donnees" class="link-quiet">En savoir plus</a>
        </div>
    </aside>
</div>

<style>
    @import "#lib/styles/profiles.css";

    .head-sub {
        color: var(--muted);
        max-width: 640px;
    }

    .page-head-inner .note {
        transform: rotate(-2deg);
        margin-bottom: .35rem;
    }

    .contact-layout {
        display: grid;
        grid-template-columns: 1.4fr 1fr;
        gap: 3rem;
        padding-top: 2.5rem;
        padding-bottom: 5rem;
        align-items: start;
    }

    .contact-card {
        background: #fff;
        border: 1.5px solid var(--ink);
        border-radius: 6px;
        padding: 2rem;
        box-shadow: 5px 5px 0 rgba(27, 42, 107, .12);
    }

    .contact-card h2 {
        font-size: 1.4rem;
        margin-bottom: 1.25rem;
    }

    .form-hint {
        font-size: .85rem;
        color: var(--muted);
    }

    .form-msg a {
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    .contact-side {
        display: flex;
        flex-direction: column;
        gap: 1.75rem;
        padding-left: 1.5rem;
        border-left: 2px solid var(--margin);
    }

    .side-block h3 {
        font-size: 1.1rem;
        margin-bottom: .35rem;
    }

    .side-block p {
        color: var(--muted);
        margin-bottom: .4rem;
    }

    @media (max-width: 800px) {
        .contact-layout {
            grid-template-columns: 1fr;
            gap: 2rem;
        }

        .contact-card {
            padding: 1.5rem;
        }
    }
</style>