<script lang="ts">
    import { scrollSpy } from "#lib/actions/ScrollSpy";

    const CONTACT_EMAIL = "contact@etulib.fr";
    const LAST_UPDATE = "1er décembre 2026";

    const SECTIONS = [
        { id: "objet", label: "Objet du service" },
        { id: "comptes", label: "Comptes et accès" },
        { id: "familles", label: "Parents et élèves" },
        { id: "tuteurs", label: "Tuteurs" },
        { id: "reservation", label: "Réservation et annulation" },
        { id: "tarifs", label: "Tarifs et paiement" },
        { id: "echanges", label: "Messagerie et documents" },
        { id: "avis", label: "Avis" },
        { id: "interdits", label: "Comportements interdits" },
        { id: "donnees", label: "Données personnelles" },
        { id: "responsabilite", label: "Responsabilité" },
        { id: "resiliation", label: "Suspension et résiliation" },
        { id: "contact", label: "Droit applicable et contact" }
    ];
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
            <p class="head-sub">Les règles du jeu pour les parents, les élèves et les tuteurs</p>
            <p class="head-sub">Dernière mise à jour : {LAST_UPDATE}</p>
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

        <section id="objet">
            <span class="art">Article 1</span>
            <h2>Objet du service</h2>
            <p>Etulib est une plateforme en ligne de mise en relation entre des familles (parents et élèves) et des tuteurs proposant des cours de soutien scolaire, en ligne ou à domicile, de l'école primaire à l'enseignement supérieur.</p>
            <p>Les présentes conditions générales d'utilisation (« CGU ») encadrent l'accès au site et l'utilisation de ses services. En créant un compte, ou en utilisant la plateforme, vous reconnaissez les avoir lues et vous les acceptez.</p>
            <p>Etulib fournit les outils pour :</p>
            <ul>
                <li>rechercher un tuteur par matière, niveau, lieu et mode de cours ;</li>
                <li>consulter les fiches, les disponibilités et les avis ;</li>
                <li>réserver et suivre des séances ;</li>
                <li>échanger par messagerie et partager des documents.</li>
            </ul>
            <p>Le cours lui-même est un contrat entre la famille et le tuteur. Etulib n'est pas l'employeur des tuteurs et ne donne pas elle-même de cours.</p>
        </section>

        <section id="comptes">
            <span class="art">Article 2</span>
            <h2>Comptes et accès</h2>
            <p>Il existe trois types de comptes : parent, élève et tuteur. Pour en créer un, vous renseignez vos nom, prénom et adresse e-mail, et vous choisissez un mot de passe d'au moins 8 caractères. Les élèves indiquent aussi leur date de naissance.</p>
            <p>Vous vous engagez à :</p>
            <ul>
                <li>fournir des informations exactes et à les tenir à jour ;</li>
                <li>ne détenir qu'un seul compte, et ne pas usurper l'identité d'une autre personne ;</li>
                <li>garder votre mot de passe confidentiel, et nous prévenir si vous pensez que votre compte a été compromis.</li>
            </ul>
            <p>Vous êtes responsable de toute activité réalisée depuis votre compte. Les mots de passe sont stockés sous forme chiffrée : nous ne pouvons pas les lire.</p>
        </section>

        <section id="familles">
            <span class="art">Article 3</span>
            <h2>Parents et élèves</h2>
            <p>Un élève mineur ne peut pas créer de compte seul. Le parent ou représentant légal crée un compte parent, puis rattache le profil de son enfant à ce compte. Un élève majeur peut créer un compte élève de manière autonome.</p>
            <p>Le parent reste responsable de l'usage de la plateforme par son enfant : choix du tuteur, réservations, échanges et documents partagés.</p>
            <p>Pour les cours à domicile, le parent s'engage à fournir une adresse exacte, à garantir un cadre adapté à la séance, et à être joignable pendant le cours lorsque l'élève est mineur.</p>
        </section>

        <section id="tuteurs">
            <span class="art">Article 4</span>
            <h2>Tuteurs</h2>
            <p>Le tuteur construit sa fiche : présentation, expériences, matières, niveaux, tarif horaire, durée des séances, modes de cours et disponibilités. Il garantit que ces informations sont sincères et qu'il détient les compétences qu'il affirme avoir.</p>
            <p>Le tuteur s'engage à :</p>
            <ul>
                <li>tenir ses disponibilités à jour pour ne pas recevoir de réservations qu'il ne peut honorer ;</li>
                <li>se présenter à l'heure et préparer ses séances ;</li>
                <li>adopter, en particulier avec les mineurs, un comportement irréprochable ;</li>
                <li>respecter la réglementation applicable à son activité, y compris ses obligations déclaratives, fiscales et sociales, dont il est seul responsable.</li>
            </ul>
            <p>Le tuteur est indépendant. Il fixe librement ses tarifs et organise son travail comme il l'entend, dans le respect des présentes CGU.</p>
        </section>

        <section id="reservation">
            <span class="art">Article 5</span>
            <h2>Réservation et annulation</h2>
            <p>La réservation se fait depuis la fiche d'un tuteur, en choisissant un cours et un créneau libre. Un même créneau ne peut être réservé qu'une seule fois pour un tuteur donné : dès qu'il est pris, il n'est plus proposé.</p>
            <p>Après chaque séance, le tuteur peut renseigner le thème abordé et déposer des documents. La famille retrouve ces informations dans son espace.</p>
            <p>Un cours peut être annulé depuis sa page de détail. Par respect pour le temps de chacun, nous recommandons d'annuler le plus tôt possible, idéalement au moins 24 heures avant la séance, et d'en informer l'autre partie par la messagerie. Des annulations répétées ou de dernière minute peuvent conduire à une restriction de l'accès à la plateforme.</p>
        </section>

        <section id="tarifs">
            <span class="art">Article 6</span>
            <h2>Tarifs et paiement</h2>
            <p>Les tarifs horaires sont fixés par chaque tuteur et affichés sur sa fiche avant toute réservation. L'inscription sur Etulib est gratuite pour les familles.</p>
            <p>Sauf indication contraire sur la plateforme, le règlement des cours est convenu directement entre la famille et le tuteur. Etulib n'est pas partie à cette transaction et n'encaisse pas le prix des séances.</p>
            <p>Si des services payants sont proposés à l'avenir, leurs conditions et leurs prix seront présentés clairement avant tout engagement.</p>
        </section>

        <section id="echanges">
            <span class="art">Article 7</span>
            <h2>Messagerie et documents</h2>
            <p>La messagerie sert à organiser les cours et à échanger sur le suivi de l'élève. Elle n'est pas destinée à la prospection, à la publicité ou à des échanges sans rapport avec le soutien scolaire.</p>
            <p>Les documents peuvent être joints à un message ou déposés sur un cours. Les formats acceptés sont PDF, PNG, JPEG, DOC et DOCX, dans la limite de 10 Mo par fichier et de 10 fichiers par envoi. Les fichiers sont stockés de manière chiffrée et ne sont accessibles qu'aux personnes concernées par le cours ou la conversation.</p>
            <p>Vous ne devez déposer que des documents dont vous avez le droit de disposer. Vous conservez vos droits sur vos contenus ; en les déposant, vous autorisez seulement Etulib à les héberger et à les transmettre aux personnes que vous avez choisies.</p>
        </section>

        <section id="avis">
            <span class="art">Article 8</span>
            <h2>Avis</h2>
            <p>Après un cours, la famille peut publier une note et un commentaire sur le tuteur. Un avis doit refléter une expérience réelle, rester respectueux et se limiter à la qualité du cours.</p>
            <p>Sont exclus les propos injurieux, discriminatoires ou diffamatoires, ainsi que la divulgation d'informations personnelles. Etulib peut retirer un avis qui ne respecte pas ces règles.</p>
        </section>

        <section id="interdits">
            <span class="art">Article 9</span>
            <h2>Comportements interdits</h2>
            <p>Il est interdit, sur la plateforme ou à l'occasion d'un cours organisé via celle-ci, de :</p>
            <ul>
                <li>harceler, menacer, insulter ou discriminer un autre utilisateur ;</li>
                <li>publier un contenu illicite, violent, à caractère sexuel ou portant atteinte aux droits d'autrui ;</li>
                <li>transmettre un fichier malveillant, ou tenter d'accéder aux données ou aux comptes d'autres utilisateurs ;</li>
                <li>collecter des données de manière automatisée (scraping) ou perturber le fonctionnement du site ;</li>
                <li>détourner la plateforme pour démarcher les utilisateurs à d'autres fins que le soutien scolaire ;</li>
                <li>créer de faux avis ou de faux profils.</li>
            </ul>
            <p>Tout signalement peut être adressé à l'équipe via l'adresse indiquée à l'article 13.</p>
        </section>

        <section id="donnees">
            <span class="art">Article 10</span>
            <h2>Données personnelles</h2>
            <p>Etulib collecte uniquement les données nécessaires au fonctionnement du service : identité, coordonnées, ville ou adresse pour les cours à domicile, date de naissance des élèves, informations de profil, historique des cours, messages et documents.</p>
            <p>Ces données servent à gérer votre compte, mettre en relation les familles et les tuteurs, organiser les séances et assurer la sécurité de la plateforme. Elles ne sont ni vendues ni cédées à des tiers à des fins publicitaires.</p>
            <p>Conformément au RGPD et à la loi Informatique et Libertés, vous disposez d'un droit d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité de vos données. Pour l'exercer, écrivez-nous à l'adresse de l'article 13. Vous pouvez aussi saisir la CNIL.</p>
            <p>Les données des élèves mineurs sont traitées avec une attention particulière et ne sont visibles que des tuteurs avec lesquels un cours est organisé.</p>
        </section>

        <section id="responsabilite">
            <span class="art">Article 11</span>
            <h2>Responsabilité</h2>
            <p>Etulib s'efforce d'assurer un accès continu et sûr à la plateforme, mais ne peut garantir l'absence d'interruption ou d'erreur, notamment lors des opérations de maintenance.</p>
            <p>En tant qu'intermédiaire, Etulib ne garantit ni les résultats scolaires, ni la qualité des cours, ni la disponibilité effective d'un tuteur. Elle n'est pas responsable des dommages résultant du comportement d'un utilisateur, de l'exécution d'un cours ou d'un désaccord entre une famille et un tuteur, sauf faute de sa part.</p>
            <p>Nous vous invitons à vérifier les informations des fiches, à lire les avis et à échanger avec le tuteur avant la première séance.</p>
        </section>

        <section id="resiliation">
            <span class="art">Article 12</span>
            <h2>Suspension et résiliation</h2>
            <p>Vous pouvez cesser d'utiliser Etulib et demander la suppression de votre compte à tout moment.</p>
            <p>En cas de manquement aux présentes CGU, Etulib peut, selon la gravité, avertir l'utilisateur, retirer un contenu, suspendre temporairement son compte ou le supprimer définitivement, sans préjudice d'éventuelles poursuites. Sauf urgence, l'utilisateur est informé du motif et peut présenter ses observations.</p>
            <p>La suppression d'un compte entraîne celle des données associées, sous réserve des obligations légales de conservation.</p>
        </section>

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

    .legal p,
    .legal ul {
        max-width: 680px;
    }

    .legal p {
        margin-bottom: .9rem;
    }

    .legal ul {
        margin: 0 0 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: .4rem;
    }

    .legal li::marker {
        color: var(--margin);
    }

    .legal section {
        padding-top: .25rem;
    }

    .art {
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