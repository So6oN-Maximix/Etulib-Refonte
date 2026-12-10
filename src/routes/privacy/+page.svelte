<script lang="ts">
    import { scrollSpy } from "#lib/actions/ScrollSpy";
    const CONTACT_EMAIL = "contact@etulib.fr";
    const LAST_UPDATE = "10 décembre 2026";

    const SECTIONS = [
        { id: "responsable", label: "Responsable du traitement" },
        { id: "donnees", label: "Données collectées" },
        { id: "mineurs", label: "Élèves mineurs" },
        { id: "destinataires", label: "Qui accède aux données" },
        { id: "conservation", label: "Durées de conservation" },
        { id: "securite", label: "Sécurité" },
        { id: "cookies", label: "Cookies" },
        { id: "droits", label: "Vos droits" },
        { id: "reclamation", label: "Contact et réclamation" }
    ];

    const DATA = [
        {
            cat: "Compte",
            examples: "Nom, prénom, adresse e-mail, mot de passe (stocké sous forme chiffrée), type de compte",
            purpose: "Créer et sécuriser votre compte, vous identifier",
            base: "Exécution du contrat (CGU)"
        },
        {
            cat: "Profil parent ou élève",
            examples: "Date de naissance de l'élève, niveau, ville ou adresse (cours à domicile), téléphone, présentation",
            purpose: "Trouver un tuteur adapté, organiser les cours, rattacher un élève mineur à son parent",
            base: "Exécution du contrat"
        },
        {
            cat: "Profil tuteur",
            examples: "Présentation, expériences, matières, tarifs, disponibilités, ville, téléphone",
            purpose: "Publier votre fiche et permettre les réservations",
            base: "Exécution du contrat"
        },
        {
            cat: "Cours et avis",
            examples: "Dates, thème, mode (en ligne ou à domicile), note et commentaire",
            purpose: "Réserver, suivre les séances, publier des avis",
            base: "Exécution du contrat"
        },
        {
            cat: "Messages et documents",
            examples: "Messages, fichiers PDF, images, documents Word",
            purpose: "Échanger entre famille et tuteur dans le cadre des cours",
            base: "Exécution du contrat"
        },
        {
            cat: "Données techniques",
            examples: "Cookie de session, adresse IP et journaux de connexion",
            purpose: "Maintenir votre connexion, sécuriser le service, prévenir les abus",
            base: "Intérêt légitime (sécurité) ; cookie strictement nécessaire"
        }
    ];
</script>

<svelte:head>
    <title>Politique de confidentialité – Etulib</title>
    <meta name="description" content="Comment Etulib collecte, utilise et protège vos données personnelles, et comment exercer vos droits." />
</svelte:head>

<section class="page-head seyes">
    <div class="container">
        <div class="page-head-inner">
            <span class="note">Vos données, vos droits</span>
            <h1>Politique de confidentialité</h1>
            <p class="head-sub">Ce que nous collectons, pourquoi, et comment vous gardez la main</p>
            <p class="head-sub">Dernière mise à jour : {LAST_UPDATE}</p>
        </div>
    </div>
</section>

<div class="container layout">
    <aside class="side-nav" aria-label="Sommaire de la politique de confidentialité" use:scrollSpy>
        {#each SECTIONS as section, index}
            <a href="#{section.id}" aria-current={index === 0 ? "page" : null}>{section.label}</a>
        {/each}
    </aside>

    <div class="account legal">
        <aside class="summary" aria-labelledby="summary-title">
            <h3 id="summary-title">L'essentiel en quelques lignes</h3>
            <ul>
                <li>Nous collectons uniquement ce qui sert à faire fonctionner Etulib : compte, profil, cours, messages et documents.</li>
                <li>Vos données ne sont ni vendues, ni utilisées pour de la publicité.</li>
                <li>Les messages et les documents sont chiffrés avant d'être stockés.</li>
                <li>Vous pouvez accéder à vos données, les corriger ou les faire supprimer à tout moment.</li>
            </ul>
            <p class="summary-note">Ce résumé est là pour vous aider. Seules les explications détaillées ci-dessous font foi.</p>
        </aside>

        <section id="responsable">
            <h2>Responsable du traitement</h2>
            <p>Le responsable du traitement de vos données est l'éditeur d'Etulib, dont l'identité figure dans les <a href="/mentions_legales">mentions légales</a>.</p>
            <p>Pour toute question sur vos données, écrivez-nous à <a href="/privacy">{CONTACT_EMAIL}</a>.</p>
        </section>

        <section id="donnees">
            <h2>Données collectées</h2>
            <p>Voici les catégories de données que nous traitons, et pourquoi.</p>
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div class="table-wrap" tabindex="0" role="region" aria-label="Tableau des données collectées">
                <table>
                    <thead>
                        <tr><th>Catégorie</th><th>Exemples</th><th>Finalité</th><th>Base légale</th></tr>
                    </thead>
                    <tbody>
                        {#each DATA as row}
                            <tr>
                                <th scope="row">{row.cat}</th>
                                <td>{row.examples}</td>
                                <td>{row.purpose}</td>
                                <td>{row.base}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>
            <p>Nous n'utilisons ni outil de mesure d'audience, ni traceur publicitaire. Vos données ne servent pas à du profilage ni à des décisions automatisées.</p>
        </section>

        <section id="mineurs">
            <h2>Élèves mineurs</h2>
            <p>Un élève mineur ne crée pas de compte seul : son profil est créé et géré par son parent ou représentant légal, qui fournit les informations le concernant.</p>
            <p>Les données d'un élève mineur sont limitées à ce qui est nécessaire pour organiser les cours. Elles ne sont accessibles qu'aux tuteurs avec lesquels un cours est organisé, et ne sont jamais utilisées à des fins commerciales.</p>
        </section>

        <section id="destinataires">
            <h2>Qui accède aux données</h2>
            <p>Vos données ne sont ni vendues ni cédées. Elles sont accessibles uniquement à :</p>
            <ul>
                <li><b>Les autres utilisateurs concernés :</b> une famille voit la fiche publique d'un tuteur ; un tuteur voit les informations utiles sur les élèves avec lesquels il a un cours, ainsi que les messages et documents échangés avec eux.</li>
                <li><b>Notre hébergeur</b>, <span class="todo">[nom de l'hébergeur, localisation des serveurs]</span>, qui stocke les données pour notre compte.</li>
                <li><b>L'API Géo</b> (<span class="nowrap">geo.api.gouv.fr</span>), un service public, qui reçoit les lettres que vous saisissez dans un champ « ville » pour proposer des suggestions.</li>
                <li><b>Google Fonts</b>, qui fournit les polices du site et reçoit à ce titre l'adresse IP des visiteurs. <span class="todo">[À retirer si les polices sont hébergées sur le site]</span></li>
                <li><b>Les autorités</b>, uniquement si la loi nous y oblige.</li>
            </ul>
            <p>Vos données sont traitées au sein de l'Union européenne. <span class="todo">[À confirmer avec l'hébergeur]</span></p>
        </section>

        <section id="conservation">
            <h2>Durées de conservation</h2>
            <ul>
                <li><b>Compte, profil, cours, avis, messages et documents :</b> tant que votre compte existe, puis supprimés avec lui, sauf obligation légale de conservation.</li>
                <li><b>Compte inactif :</b> <span class="todo">[durée à définir, par exemple 3 ans sans connexion]</span>, puis suppression ou anonymisation.</li>
                <li><b>Session de connexion :</b> 7 jours au plus.</li>
                <li><b>Journaux techniques :</b> <span class="todo">[durée à définir, par exemple 12 mois]</span>.</li>
            </ul>
        </section>

        <section id="securite">
            <h2>Sécurité</h2>
            <p>Nous mettons en œuvre des mesures adaptées pour protéger vos données :</p>
            <ul>
                <li>les mots de passe sont stockés sous forme chiffrée irréversible : nous ne pouvons pas les lire ;</li>
                <li>les messages et les documents sont chiffrés avant d'être enregistrés ;</li>
                <li>les cookies de connexion ne sont pas accessibles aux scripts du navigateur, et sont transmis uniquement en connexion sécurisée en production ;</li>
                <li>l'accès aux données est limité aux personnes qui en ont besoin.</li>
            </ul>
            <p>En cas de violation de données susceptible d'engendrer un risque élevé pour vous, nous vous en informons, ainsi que la CNIL, dans les délais prévus par la loi.</p>
        </section>

        <section id="cookies">
            <h2>Cookies</h2>
            <p>Etulib n'utilise que des cookies strictement nécessaires au fonctionnement du service. Ils ne nécessitent donc pas votre consentement :</p>
            <ul>
                <li><b>Cookie de session :</b> vous garde connecté, pendant 7 jours au plus ;</li>
                <li><b>Cookie de confirmation :</b> affiche la page de confirmation après une réservation, et disparaît au bout de quelques secondes.</li>
            </ul>
        </section>

        <section id="droits">
            <h2>Vos droits</h2>
            <p>Conformément au RGPD et à la loi Informatique et Libertés, vous pouvez à tout moment :</p>
            <ul>
                <li>accéder à vos données et en obtenir une copie ;</li>
                <li>corriger des données inexactes ;</li>
                <li>demander l'effacement de vos données et la suppression de votre compte ;</li>
                <li>vous opposer à un traitement fondé sur notre intérêt légitime, ou demander sa limitation ;</li>
                <li>récupérer vos données dans un format réutilisable (portabilité) ;</li>
                <li>donner des directives sur le sort de vos données après votre décès.</li>
            </ul>
            <p>Pour exercer ces droits, écrivez-nous à <a href="/privacy">{CONTACT_EMAIL}</a>. Nous vous répondons dans un délai d'un mois. En cas de doute sur votre identité, nous pouvons vous demander un justificatif. Pour un élève mineur, les droits sont exercés par son parent ou représentant légal.</p>
        </section>

        <section id="reclamation">
            <h2>Contact et réclamation</h2>
            <p>Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">CNIL</a>.</p>
            <p>Cette politique peut évoluer, par exemple si nous ajoutons une fonctionnalité. Les changements importants vous sont signalés, et la date de mise à jour figure en haut de la page.</p>

            <div class="contact-card">
                <h3>Une question sur vos données ?</h3>
                <p>Notre équipe vous répond par e-mail.</p>
                <a href="/privacy" class="btn-line">{CONTACT_EMAIL}</a>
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

    .legal p,
    .legal ul {
        max-width: 680px;
    }

    .legal p {
        margin-bottom: .9rem;
    }

    .legal a:not(.btn-line) {
        color: var(--ink);
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    .legal ul {
        margin: 0 0 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: .45rem;
    }

    .legal li::marker {
        color: var(--margin);
    }

    .nowrap {
        white-space: nowrap;
    }

    /* champ encore à renseigner */
    .todo {
        padding: 0 .35rem;
        background: #fdf0ef;
        border: 1px dashed var(--red);
        border-radius: 4px;
        color: #a3271e;
        font-size: .92em;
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

    /* tableau des données */
    .table-wrap {
        margin: 1.25rem 0 1.25rem;
        overflow-x: auto;
        border-top: 1px solid var(--line);
    }

    table {
        width: 100%;
        min-width: 620px;
        border-collapse: collapse;
        font-size: .92rem;
    }

    thead th {
        text-align: left;
        padding: .7rem .8rem .7rem 0;
        font-size: .8rem;
        font-weight: 600;
        color: var(--muted);
        border-bottom: 1.5px solid var(--ink);
    }

    tbody th {
        text-align: left;
        font-weight: 600;
        color: var(--ink);
    }

    tbody th,
    tbody td {
        padding: .85rem .8rem .85rem 0;
        vertical-align: top;
        border-bottom: 1px solid var(--line);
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

    @media (max-width: 800px) {
        .layout {
            grid-template-columns: 1fr;
            gap: 1.5rem;
        }

        .side-nav {
            position: static;
            flex-direction: row;
            flex-wrap: wrap;
            gap: .4rem;
            border-left: 0;
        }

        .side-nav a {
            margin-left: 0;
            padding: .3rem .85rem;
            background: #fff;
            border: 1px solid var(--line);
            border-radius: 999px;
            font-size: .88rem;
        }

        .side-nav a[aria-current] {
            border-color: var(--ink);
            background: var(--tint);
        }
    }
</style>