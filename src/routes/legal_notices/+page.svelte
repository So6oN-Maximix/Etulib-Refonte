<script lang="ts">
    const LAST_UPDATE = "12 décembre 2026";
    const CONTACT_EMAIL = "contact@etulib.fr";

    type Row = { label: string; value: string; href?: string };

    const EDITOR: Row[] = [
        { label: "Nom ou dénomination", value: "[Nom de la société ou de l'éditeur]" },
        { label: "Forme juridique", value: "[SAS, SARL, association, entrepreneur individuel…]" },
        { label: "Capital social", value: "[Montant en €, si société]" },
        { label: "Siège social", value: "[Adresse complète]" },
        { label: "SIRET / RCS", value: "[N° SIRET et ville du RCS]" },
        { label: "N° de TVA", value: "[FR00 000 000 000, si assujetti]" },
        { label: "Directeur de la publication", value: "[Prénom NOM]" },
        { label: "E-mail", value: CONTACT_EMAIL, href: `/legal_notices` },
        { label: "Téléphone", value: "[Numéro, facultatif]" }
    ];

    const HOST: Row[] = [
        { label: "Hébergeur", value: "[Nom de l'hébergeur]" },
        { label: "Adresse", value: "[Adresse complète de l'hébergeur]" },
        { label: "Site web", value: "[https://…]" },
        { label: "Téléphone", value: "[Numéro de l'hébergeur]" }
    ];

    const MEDIATION: Row[] = [
        { label: "Médiateur de la consommation", value: "[Nom du médiateur]" },
        { label: "Coordonnées", value: "[Adresse postale ou site web du médiateur]" }
    ];

    const isTodo = (value: string) => value.startsWith("[");
</script>

<svelte:head>
    <title>Mentions légales – Etulib</title>
    <meta name="description" content="Mentions légales de la plateforme Etulib : éditeur, hébergeur, propriété intellectuelle et données personnelles." />
</svelte:head>

{#snippet rows(list: Row[])}
    <dl class="rows">
        {#each list as row}
            <div class="row">
                <dt>{row.label}</dt>
                <dd class:todo={isTodo(row.value)}>
                    {#if row.href}<a href={row.href}>{row.value}</a>{:else}{row.value}{/if}
                </dd>
            </div>
        {/each}
    </dl>
{/snippet}

<section class="page-head seyes">
    <div class="container">
        <div class="page-head-inner">
            <span class="note">Transparence</span>
            <h1>Mentions légales</h1>
            <p class="head-sub">Qui édite et héberge Etulib, et comment nous contacter</p>
            <p class="head-sub">Dernière mise à jour : {LAST_UPDATE}</p>
        </div>
    </div>
</section>

<div class="container legal">
    <section id="editeur">
        <h2>Éditeur du site</h2>
        <p>Le site Etulib est édité par :</p>
        {@render rows(EDITOR)}
    </section>

    <section id="hebergement">
        <h2>Hébergement</h2>
        <p>Le site est hébergé par :</p>
        {@render rows(HOST)}
    </section>

    <section id="propriete">
        <h2>Propriété intellectuelle</h2>
        <p>La marque Etulib, le logo, la charte graphique, les textes, les images et le code du site sont protégés par le droit de la propriété intellectuelle. Toute reproduction, représentation ou adaptation, totale ou partielle, sans l'autorisation écrite de l'éditeur est interdite.</p>
        <p>Les contenus publiés par les utilisateurs (présentations de tuteurs, avis, messages, documents) restent la propriété de leurs auteurs, dans les conditions prévues par les <a href="/cgu#echanges">conditions d'utilisation</a>.</p>
    </section>

    <section id="donnees">
        <h2>Données personnelles et cookies</h2>
        <p>Le traitement de vos données personnelles est décrit dans les <a href="/cgu#donnees">conditions d'utilisation</a>. Conformément au RGPD et à la loi Informatique et Libertés, vous disposez d'un droit d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité. Pour l'exercer, écrivez-nous à <a href="/legal_notices">{CONTACT_EMAIL}</a>. Vous pouvez aussi introduire une réclamation auprès de la <a href="https://www.cnil.fr" target="_blank" rel="noopener">CNIL</a>.</p>
        <p>Etulib n'utilise que des cookies strictement nécessaires au fonctionnement du service : un cookie de session pour vous maintenir connecté, et un cookie temporaire pour afficher la confirmation d'une réservation. Ils ne servent ni à la publicité ni au suivi, et ne nécessitent donc pas de consentement.</p>
    </section>

    <section id="responsabilite">
        <h2>Responsabilité et liens externes</h2>
        <p>L'éditeur s'efforce de fournir des informations exactes et à jour, mais ne peut garantir l'absence d'erreur ou d'interruption du site. Le site peut contenir des liens vers des sites tiers, dont l'éditeur n'est pas responsable du contenu.</p>
        <p>Etulib met en relation des familles et des tuteurs indépendants. Les modalités de cette mise en relation sont précisées dans les <a href="/cgu">conditions d'utilisation</a>.</p>
    </section>

    <section id="mediation">
        <h2>Médiation de la consommation</h2>
        <p>Conformément au Code de la consommation, en cas de litige non résolu avec nous, un consommateur peut recourir gratuitement à un médiateur :</p>
        {@render rows(MEDIATION)}
    </section>

    <section id="droit">
        <h2>Droit applicable</h2>
        <p>Les présentes mentions légales sont soumises au droit français. Pour toute question, vous pouvez nous écrire via la <a href="/contact">page de contact</a>.</p>
    </section>
</div>

<style>
    .head-sub {
        color: var(--muted);
        max-width: 640px;
    }

    .page-head-inner .note {
        transform: rotate(-2deg);
        margin-bottom: .35rem;
    }

    .legal {
        max-width: 820px;
        padding-top: 2.5rem;
        padding-bottom: 5rem;
    }

    .legal section {
        margin-bottom: 3.25rem;
        scroll-margin-top: 96px;
    }

    .legal h2 {
        font-size: 1.4rem;
        margin-bottom: 1rem;
    }

    .legal p {
        max-width: 680px;
        margin-bottom: .9rem;
    }

    .legal p a {
        color: var(--ink);
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    /* fiches d'identité */
    .rows {
        margin: 1.25rem 0 0;
        border-top: 1px solid var(--line);
    }

    .row {
        display: grid;
        grid-template-columns: 220px 1fr;
        gap: 1.25rem;
        padding: .8rem 0;
        border-bottom: 1px solid var(--line);
    }

    .row dt {
        font-weight: 600;
        color: var(--ink);
    }

    .row dd {
        color: var(--text);
        overflow-wrap: anywhere;
    }

    .row dd a {
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    /* champ encore à renseigner */
    .row dd.todo {
        justify-self: start;
        padding: 0 .5rem;
        background: #fdf0ef;
        border: 1px dashed var(--red);
        border-radius: 4px;
        color: #a3271e;
        font-size: .95rem;
    }

    @media (max-width: 800px) {
        .row {
            grid-template-columns: 1fr;
            gap: .15rem;
        }
    }
</style>