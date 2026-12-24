<script lang="ts">
    import type { PageProps } from "./$types";
    import Autocomplete from "#lib/components/Autocomplete.svelte";
    import { searchCities, searchSubjects } from "#lib/autocomplete";

    let { data }: PageProps = $props();
    
    let course = $state("");
    let cityName = $state("");
    let cityCode = $state("");
    let cityPicked = $state("");
</script>

<svelte:head>
    <title>Etulib</title>
</svelte:head>

<section class="hero">
    <div class="container">
        <div class="hero-content">
            <h1>Révélez votre potentiel avec le bon professeur.</h1>
            <p>Réservez des cours de soutien scolaire en ligne ou près de chez vous, en quelques clics et en toute confiance.</p>

            <form method="GET" action="/research" class="search-box" role="search">
                <label class="field" style="position: relative;">
                    <span>Matière</span>
                    <Autocomplete bind:value={course} search={searchSubjects} id="course-input" name="course" minChars={1} debounceMs={0} placeholder="Maths, anglais, philosophie…" />
                </label>
                <label class="field" style="position: relative;">
                    <span>Lieu</span>
                    <Autocomplete bind:value={cityName} search={searchCities} id="city-input" name="cityName" placeholder="Ville, code postal ou en ligne" onselect={option => { cityCode = option.key; cityPicked = option.label; }}/>
                    <input type="hidden" name="location" value={cityName === cityPicked ? cityCode : ""}>
                </label>
                <button type="submit" class="btn-search">Rechercher</button>
            </form>

            <div class="levels">
                <span>Pour quel niveau ?</span>
                <a href="/research?levels=PRIMAIRE">Primaire</a><a href="/research?levels=COLLEGE">Collège</a><a href="/research?levels=LYCEE">Lycée</a><a href="/research?levels=SUP">Prépa et supérieur</a>
            </div>
        </div>
    </div>
</section>

<section class="section" id="matieres">
    <div class="container split">
        <div class="split-head">
            <h2>Les matières les plus demandées</h2>
            <p>Plus de 40 matières, de la grande section à la terminale et au-delà. Choisissez la vôtre, on s'occupe de trouver le bon profil.</p>
        </div>
        <nav class="toc" aria-label="Matières">
            {#each Object.entries(data.courses) as [subject, number]}
            <a href="/research?course={subject}"><span>{subject}</span><i></i><b>{number} prof{number > 1 ? "s" : ""}</b></a>
            {/each}
        </nav>
    </div>
</section>

<section class="section tinted" id="methode">
    <div class="container">
        <h2>Comment ça marche ?</h2>
        <ol class="steps">
            <li><span class="num">1</span><h3>Cherchez</h3><p>Filtrez par matière, niveau, lieu et budget. Chaque fiche affiche les avis et les créneaux libres.</p></li>
            <li><span class="num">2</span><h3>Réservez</h3><p>Choisissez un horaire, en ligne ou à domicile. La première séance sert à vérifier que le courant passe.</p></li>
            <li><span class="num">3</span><h3>Progressez</h3><p>Le professeur partage un compte rendu après chaque cours. Vous suivez les progrès depuis votre espace.</p></li>
        </ol>
    </div>
</section>

<section class="section" id="profs">
    <div class="container">
        <h2>Des professeurs disponibles cette semaine</h2>
        <ul class="tutors">
            {#each data.firstTutors as tutor}
            <li>
                <span class="avatar">{(tutor.firstName[0] + tutor.lastName[0]).toUpperCase()}</span>
                <div class="who"><h3>{tutor.firstName} {tutor.lastName.toUpperCase()}</h3><p>{tutor.subjects.join(", ")} - {tutor.levels.map(level => level === "SUP" ? "Supérieur" : level.charAt(0) + level.slice(1).toLowerCase()).join(", ")}.</p></div>
                <div class="meta">
                    <span class="stars" style="--r:4.9" role="img" aria-label="Note de 4,9 sur 5"></span>
                    <span><b>4,9</b> <small>(126 avis)</small></span>
                </div>
                <div class="price">{tutor.minRate} €<small>/heure</small></div>
                <a href="/tutor?id={tutor.tutor!.id}" class="btn-line">Voir les créneaux</a>
            </li>
            {/each}
        </ul>
    </div>
</section>

<section class="section tinted" id="engagements">
    <div class="container">
        <h2>Nos engagements</h2>
        <div class="pledges">
            <div><h3>Des profils vérifiés</h3><p>Identité, diplômes et casier judiciaire sont contrôlés avant la mise en ligne de chaque profil.</p></div>
            <div><h3>Satisfait ou remboursé</h3><p>Si la première séance ne vous convient pas, elle ne vous est pas facturée.</p></div>
            <div><h3>Paiement sécurisé</h3><p>Vous payez sur la plateforme. Le professeur est rémunéré après le cours.</p></div>
        </div>
    </div>
</section>

<section class="section" id="faq">
    <div class="container split">
        <div class="split-head"><h2>Questions fréquentes</h2></div>
        <div class="faq">
            <details><summary>Les cours ont-ils lieu en ligne ou à domicile ?</summary><p>Les deux sont possibles. Le mode est indiqué sur chaque fiche, et beaucoup de professeurs proposent les deux.</p></details>
            <details><summary>Comment sont choisis les professeurs ?</summary><p>Chaque candidature est examinée : diplômes, expérience et entretien de présentation avant publication.</p></details>
            <details><summary>Puis-je changer de professeur ?</summary><p>À tout moment, sans frais. Il suffit de réserver un créneau avec un autre profil.</p></details>
            <details><summary>Comment annuler un cours ?</summary><p>Depuis votre espace, jusqu'à 24 heures avant l'heure prévue.</p></details>
        </div>
    </div>
</section>

<section class="cta" id="devenir-tuteur">
    <div class="container cta-inner">
        <div><h2>Vous enseignez ? Rejoignez Etulib.</h2><p>Fixez vos tarifs, choisissez vos horaires et concentrez-vous sur vos élèves.</p></div>
        <a href="/signup" class="btn-light">Devenir tuteur</a>
    </div>
</section>

<style>
    .hero {
        position: relative;
        padding: 5rem 0 5.5rem;
        border-bottom: 1px solid var(--line);
        background-color: var(--paper);
        background-image: linear-gradient(var(--grid-main) 1px, transparent 1px), linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
        background-size: 100% 32px, 100% 8px, 32px 100%
    }

    .hero::before {
        content: "";
        position: absolute;
        top: 0;
        bottom: 0;
        left: max(1rem, calc((100vw - var(--max))/2 + 1rem));
        width: 2px;
        background: var(--margin)
    }

    .hero-content {
        max-width: 780px;
        padding-left: 2.25rem
    }

    .hero h1 {
        font-size: clamp(2.2rem, 5vw, 3.6rem);
        margin-bottom: 1.25rem
    }

    .hero p {
        font-size: 1.15rem;
        color: var(--muted);
        max-width: 540px;
        margin-bottom: 2.25rem
    }

    .levels {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .5rem;
        margin-top: 3rem;
        font-size: .95rem;
        color: var(--muted)
    }

    .levels span {
        margin-right: .5rem
    }

    .levels a {
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: .3rem .95rem;
        font-weight: 500;
        color: var(--ink)
    }

    .levels a:hover {
        border-color: var(--ink)
    }

    /* sections */
    .section {
        padding: 5.5rem 0
    }

    .section h2 {
        font-size: clamp(1.6rem, 3vw, 2.2rem);
        margin-bottom: 2.5rem
    }

    .split {
        display: grid;
        grid-template-columns: 1fr 1.3fr;
        gap: 4rem;
        align-items: start
    }

    .split-head h2 {
        margin-bottom: 1rem
    }

    .split-head p {
        color: var(--muted);
        max-width: 380px
    }

    /* sommaire des matières */
    .toc a {
        display: flex;
        align-items: baseline;
        gap: .6rem;
        padding: .8rem 0;
        border-bottom: 1px solid var(--line);
        font-size: 1.15rem;
        font-weight: 500
    }

    .toc i {
        flex: 1;
        border-bottom: 2px dotted #b9c0de;
        transform: translateY(-4px)
    }

    .toc b {
        font-size: .9rem;
        font-weight: 500;
        color: var(--muted)
    }

    .toc a:hover span {
        color: var(--ink);
        text-decoration: underline;
        text-underline-offset: 4px
    }

    /* étapes */
    .steps {
        list-style: none;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 3rem
    }

    .num {
        display: block;
        font-size: 3.5rem;
        font-weight: 700;
        color: var(--ink);
        line-height: 1;
        margin-bottom: 1rem
    }

    .steps h3 {
        font-size: 1.3rem;
        margin-bottom: .5rem
    }

    .steps p {
        color: var(--muted)
    }

    /* engagements */
    .pledges {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 3rem
    }

    .pledges div {
        border-top: 2px solid var(--ink);
        padding-top: 1.1rem
    }

    .pledges h3 {
        font-size: 1.2rem;
        margin-bottom: .5rem
    }

    .pledges p {
        color: var(--muted)
    }

    /* faq */
    .faq details {
        border-bottom: 1px solid var(--line);
        padding: 1.1rem 0
    }

    .faq summary {
        cursor: pointer;
        font-weight: 600;
        font-size: 1.05rem;
        list-style: none;
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        color: var(--ink)
    }

    .faq summary::-webkit-details-marker {
        display: none
    }

    .faq summary::after {
        content: "+";
        font-size: 1.4rem;
        line-height: 1
    }

    .faq details[open] summary::after {
        content: "−"
    }

    .faq p {
        margin-top: .7rem;
        color: var(--muted);
        max-width: 560px
    }

    /* cta */
    .cta {
        background: var(--ink);
        color: #fff;
        padding: 4rem 0
    }

    .cta-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 2rem
    }

    .cta h2 {
        color: #fff;
        font-size: clamp(1.5rem, 3vw, 2rem);
        margin-bottom: .5rem
    }

    .cta p {
        color: #c6cdee
    }

    .btn-light {
        background: #fff;
        color: var(--ink);
        font-weight: 600;
        padding: .85rem 1.6rem;
        border-radius: 6px;
        white-space: nowrap
    }

    .btn-light:hover {
        background: var(--tint)
    }

    @media (max-width: 800px) {
        .hero { padding: 2.5rem 0 3rem }
        .hero::before { display: none }
        .hero-content { padding-left: 0 }
        .section { padding: 3rem 0 }
        .split, .steps, .pledges { grid-template-columns: minmax(0, 1fr); gap: 2rem }
        .cta-inner { flex-direction: column; align-items: flex-start }
    }
</style>