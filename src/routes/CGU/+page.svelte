<script lang="ts">
    import { scrollSpy } from "#lib/actions/ScrollSpy";
    import cguMarkdown from "#lib/content/cgu.md?raw";
	import { parseLegalMarkdown, type LegalSection } from "#lib/utils";

    const CONTACT_EMAIL = "contact@etulib.fr";

    const SECTIONS: LegalSection[] = [
        { id: "intro", label: "Préambule" },
        { id: "donnees", label: "Responsable du traitement des données" },
        { id: "people", label: "Personnes concernées" },
        { id: "collected", label: "Données personnelles collectées" },
        { id: "treatments", label: "Finalités et bases légales des traitements" },
        { id: "minors", label: "Protection spécifique des mineurs" },
        { id: "reservation", label: "Réservation et paiement des cours" },
        { id: "chat", label: "Messagerie et confidentialité des échanges" },
        { id: "course", label: "Cours en présentiel et en visioconférence" },
        { id: "destinataire", label: "Destinataires des données personnelles" },
        { id: "conservation", label: "Durée de conservation des données" },
        { id: "security", label: "Sécurité des données personnelles" },
        { id: "hosting", label: "Hébergement er transferts de données" },
        { id: "rights", label: "Droits des utilisateurs" },
        { id: "cookies", label: "Cookies et autres traceurs"},
        { id: "engagments", label: "Engagements des utilisateurs"},
        { id: "modification", label: "Modification de la charte"},
        { id: "contact", label: "Contact"}
    ];
    
	const { html, version, lastUpdateText, effectiveDateText } = parseLegalMarkdown(cguMarkdown, SECTIONS);
</script>

<svelte:head>
    <title>Conditions d'utilisation – Etulib</title>
    <meta name="description" content="Les règles d'utilisation de la plateforme Etulib pour les parents, les élèves et les tuteurs." />
</svelte:head>

<section class="page-head seyes">
    <div class="container">
        <div class="page-head-inner">
            <span class="note">À lire tranquillement</span>
            <h1>Conditions d'utilisation</h1>
            <p class="head-sub">Date d'entrée en vigueur : {effectiveDateText}</p>
            <p class="head-sub">Dernière mise à jour : {lastUpdateText}</p>
            <p class="head-sub">Version : {version}</p>
        </div>
    </div>
</section>

<div class="container layout">
    <aside class="side-nav" aria-label="Sommaire des conditions d'utilisation" use:scrollSpy>
        {#each SECTIONS as section, index}
            <a href="#{section.id}" aria-current={index === 0 ? "page" : null}>{section.label}</a>
        {/each}
    </aside>

    <div class="account legal">
        <aside class="summary" aria-labelledby="summary-title">
            <h3 id="summary-title">L'essentiel en quelques lignes</h3>
            <ul>
                <li>Etulib met en relation des familles et des tuteurs de soutien scolaire. Les cours sont donnés par les tuteurs, pas par Etulib.</li>
                <li>Un élève mineur est toujours rattaché au compte d'un parent. Seuls les majeurs peuvent créer un compte élève seuls.</li>
                <li>Les échanges restent courtois, les informations fournies exactes, et les documents échangés se limitent au cadre des cours.</li>
                <li>Vous pouvez supprimer votre compte à tout moment.</li>
            </ul>
            <p class="summary-note">Ce résumé est là pour vous aider. Seules les conditions détaillées ci-dessous font foi.</p>
        </aside>

        {@html html}

        <section id="contact">
            <span class="art">Article 13</span>
            <h2>Droit applicable et contact</h2>
            <p>Etulib peut faire évoluer les présentes CGU, notamment pour tenir compte de nouvelles fonctionnalités ou de changements de la réglementation. Les utilisateurs sont informés des modifications importantes, et la poursuite de l'utilisation du service vaut acceptation de la nouvelle version.</p>
            <p>Les présentes CGU sont soumises au droit français. En cas de litige, nous vous invitons à nous contacter d'abord pour trouver une solution amiable. À défaut, et pour les consommateurs, un médiateur de la consommation peut être saisi. Les tribunaux français sont compétents.</p>

            <div class="contact-card">
                <h3>Une question sur ces conditions ?</h3>
                <p>Notre équipe vous répond par e-mail.</p>
                <a href="/" class="btn-line">{CONTACT_EMAIL}</a>
            </div>
        </section>
    </div>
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

    .legal {
        min-width: 0;
    }

    .legal :global(p),
    .legal :global(ul) {
        max-width: 680px;
    }

    .legal :global(p) {
        margin-bottom: .9rem;
    }

    .legal :global(ul), .legal :global(ol) {
        margin: 0 0 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: .4rem;
    }

    .legal :global(li::marker) {
        color: var(--margin);
    }

    .legal :global(section) {
        padding-top: .25rem;
    }

    :global(.art) {
        display: block;
        margin-bottom: .2rem;
        font-family: "Kalam", cursive;
        font-size: 1.05rem;
        color: var(--red);
    }

    /* encadré de synthèse */
    .summary {
        max-width: 680px;
        margin-bottom: 3.5rem;
        padding: 1.5rem;
        background: #fff;
        border: 1.5px solid var(--ink);
        border-radius: 6px;
        box-shadow: 5px 5px 0 rgba(27, 42, 107, .12);
    }

    .summary h3 {
        font-size: 1.15rem;
        margin-bottom: .75rem;
    }

    .summary ul {
        margin-bottom: .9rem;
    }

    .summary-note {
        margin: 0;
        font-size: .88rem;
        color: var(--muted);
    }

    /* contact */
    .contact-card {
        max-width: 680px;
        margin-top: 1.75rem;
        padding: 1.5rem;
        background: var(--tint);
        border: 1px solid var(--line);
        border-left: 2px solid var(--margin);
        border-radius: 6px;
    }

    .contact-card h3 {
        font-size: 1.15rem;
        margin-bottom: .25rem;
    }

    .contact-card p {
        color: var(--muted);
    }

    .contact-card .btn-line {
        display: inline-block;
        background: #fff;
    }
    
    /* sous-articles */
    :global(.sub-article) {
        max-width: 680px;
        margin: 1.5rem 0 0 .25rem;
        padding-left: 1.15rem;
        border-left: 2px solid var(--line);
    }

    :global(.sub-article h3) {
        display: flex;
        align-items: baseline;
        gap: .5rem;
        margin-bottom: .5rem;
        font-size: 1.1rem;
        color: var(--ink);
    }

    :global(.sub-art) {
        font-family: "Kalam", cursive;
        font-size: 1rem;
        font-weight: 700;
        color: var(--red);
    }

    /* tableaux */
    .legal :global(.table-wrap) {
        max-width: 680px;
        margin: 1.25rem 0 1.5rem;
        overflow-x: auto;
        background: #fff;
        border: 1.5px solid var(--ink);
        border-radius: 6px;
    }

    .legal :global(table) {
        width: 100%;
        border-collapse: collapse;
        font-size: .95rem;
        line-height: 1.45;
    }

    .legal :global(th),
    .legal :global(td) {
        padding: .7rem .9rem;
        text-align: left;
        vertical-align: top;
    }

    .legal :global(th) {
        background: var(--tint);
        color: var(--ink);
        font-weight: 700;
        border-bottom: 1.5px solid var(--ink);
    }

    .legal :global(td) {
        width: 50%;
        border-bottom: 1px solid var(--line);
    }

    .legal :global(td + td),
    .legal :global(th + th) {
        border-left: 1px solid var(--line);
    }

    .legal :global(tbody tr:last-child td) {
        border-bottom: 0;
    }
</style>