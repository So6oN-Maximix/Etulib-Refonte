<script lang="ts">
    import type { PageProps } from "./$types";
    import { page } from "$app/state";
    import { goto } from "$app/navigation";
    import Autocomplete from "#lib/components/Autocomplete.svelte";
    import { searchCities, searchSubjects } from "#lib/autocomplete";
    import { FORMAT_MODE, FORMAT_LEVEL } from "#lib/constants";

    let { data }: PageProps = $props();

    // svelte-ignore state_referenced_locally
    let course = $state(data.query.course);
    // svelte-ignore state_referenced_locally
    let city = $state(data.query.cityName);
    // svelte-ignore state_referenced_locally
    let cityCode = $state(data.query.location);
    // svelte-ignore state_referenced_locally
    let cityPicked = $state(data.query.cityName);
    // svelte-ignore state_referenced_locally
    let selectedLevels = $state<string[]>(data.query.levels.length > 0 ? data.query.levels : (data.user.student?.level ? [data.user.student.level] : [])); 
    // svelte-ignore state_referenced_locally
    let courseType = $state(data.query.courseType);
    // svelte-ignore state_referenced_locally
    let maxPrice = $state(40);
    // svelte-ignore state_referenced_locally
    let sort = $state(data.query.sort);

    let filtersOpen = $state(false);

    function getPageUrl(targetPage: number) {
        const url = new URL(page.url.href);
        if (targetPage <= 1) url.searchParams.delete("page");
        else url.searchParams.set("page", String(targetPage));
        return `${url.pathname}${url.search}`;
    }

    function updateLevelFilter() {
		const url = new URL(page.url.href);
		url.searchParams.delete("levels");
		for (const level of selectedLevels) url.searchParams.append("levels", level);
		url.searchParams.delete("page");
		goto(`${url.pathname}${url.search}`);
	}
    function updateModeFilter() {
		const url = new URL(page.url.href);
		url.searchParams.delete("courseType");
		url.searchParams.append("courseType", courseType);
		url.searchParams.delete("page");
		goto(`${url.pathname}${url.search}`);
	}
    function updateSort() {
		const url = new URL(page.url.href);
		url.searchParams.delete("sort");
		if (sort != "price_asc") url.searchParams.append("sort", sort);
		url.searchParams.delete("page");
		goto(`${url.pathname}${url.search}`);
	}

    // svelte-ignore state_referenced_locally
    let radius = $state(data.query.radius ?? "10");
    const hasCity = $derived(city.trim().length > 0 && city.trim().toLowerCase() !== "en ligne");

    const coursePart = $derived(data.query.course ? ` de ${data.query.course.toLowerCase()}` : "");
    const cityPart = $derived(data.query.cityName ? ` à ${data.query.cityName}${Number(data.query.radius) > 0 ? ` (+ ${data.query.radius} km)` : ""}` : "");
    const levelPart = $derived(data.query.levels.length > 0 ? ` pour le ${data.query.levels.map(level => FORMAT_LEVEL[level].slice(3)).join(", ")}` : "");

    $effect(() => {
        course = data.query.course;
        city = data.query.cityName;
        cityCode = data.query.location;
        cityPicked = data.query.cityName;
        radius = data.query.radius ?? "10";
    });
</script>

<svelte:head>
    <title>Recherche – Etulib</title>
</svelte:head>

<section class="page-head seyes">
    <div class="container">
        <div class="page-head-inner">
            <h1>Trouver un professeur</h1>
            <form class="search-box" role="search">
                {#each selectedLevels as level}
                    <input type="hidden" name="levels" value={level} />
                {/each}
                <input type="hidden" name="courseType" value={courseType} />
                <input type="hidden" name="maxPrice" value={maxPrice} />
                <label class="field" style="position: relative;">
                    <span>Matière</span>
                    <Autocomplete bind:value={course} search={searchSubjects} id="course-input" name="course" minChars={1} debounceMs={0} placeholder="Maths, anglais, philosophie…" />
                </label>
                <label class="field" style="position: relative;">
                    <span>Lieu</span>
                    <Autocomplete bind:value={city} search={searchCities} id="city-input" name="cityName" placeholder="Ville, code postal ou en ligne"
                        onselect={option => { cityCode = option.key; cityPicked = option.label; }} />
                    <input type="hidden" name="location" value={city === cityPicked ? cityCode : ""}>
                </label>
                {#if hasCity}
                    <label class="field radius-field">
                        <span>Rayon</span>
                        <select name="radius" bind:value={radius} aria-label="Rayon de recherche autour de la ville">
                            <option value="0">0 km</option>
                            <option value="5">+ 5 km</option>
                            <option value="10">+ 10 km</option>
                            <option value="20">+ 20 km</option>
                            <option value="50">+ 50 km</option>
                        </select>
                    </label>
                {/if}
                <button type="submit" class="btn-search">Rechercher</button>
            </form>
        </div>
    </div>
</section>

<div class="container layout">
    <aside class="filters" aria-label="Filtres">
        <button type="button" class="filters-toggle" aria-expanded={filtersOpen} aria-controls="filters-body"
            onclick={() => (filtersOpen = !filtersOpen)}>
            Filtres
            <span aria-hidden="true">{filtersOpen ? "▲" : "▼"}</span>
        </button>
        <div class="filters-body" id="filters-body" class:open={filtersOpen}>
            <fieldset><legend>Niveau</legend>
                {#each ["PRIMAIRE", "COLLEGE", "LYCEE", "SUP"] as level}
                    {@const lowerCaseLevel = FORMAT_LEVEL[level as keyof typeof FORMAT_LEVEL].slice(3)}
                    <label><input type="checkbox" value={level} bind:group={selectedLevels} onchange={updateLevelFilter} />{lowerCaseLevel.charAt(0).toUpperCase() + lowerCaseLevel.slice(1)}</label>
                {/each}
            </fieldset>
            <fieldset><legend>Type de cours</legend>
                {#each Object.keys(FORMAT_MODE) as mode}
                    {@const lowerCaseMode = FORMAT_MODE[mode as keyof typeof FORMAT_MODE]}
                    <label><input type="radio" name="mode" value={mode} bind:group={courseType} onchange={updateModeFilter} />{mode === "TOUS" ? "Tous" : lowerCaseMode.charAt(0).toUpperCase() + lowerCaseMode.slice(1)}</label>
                {/each}
            </fieldset>
            <fieldset><legend>Tarif maximum</legend>
                <input type="range" min="15" max="60" bind:value={maxPrice} aria-label="Tarif maximum">
                <output id="pv">{maxPrice} €/h</output>
            </fieldset>
            <fieldset><legend>Note minimale</legend>
                <label><input type="radio" name="note" checked> Toutes</label>
                <label><input type="radio" name="note"> 4,5 et plus</label>
            </fieldset>
        </div>
    </aside>

    <section class="results" aria-live="polite">
        <div class="results-bar">
            <p>
                <b>{data.total} professeur{data.total > 1 ? "s" : ""}</b>
                {(coursePart + cityPart + levelPart).length <= 45 ? coursePart + cityPart + levelPart : (coursePart + cityPart + levelPart).slice(0, 45) + " ..."}
            </p>
            <label>Trier par 
                <select bind:value={sort} onchange={updateSort}>
                    <option value="price_asc">Prix croissant</option>
                    <option value="best_rating">Meilleure note</option>
                    <option value="availabilities">Disponibilité</option>
                </select>
            </label>
        </div>
        {#if data.tutors.length > 0}
        <ul class="tutors">
            {#each data.tutors as tutor}
            <li>
                <span class="avatar">{(tutor.firstName[0] + tutor.lastName[0]).toUpperCase()}</span>
                <div class="who">
                    <h3>{tutor.firstName} {tutor.lastName.toUpperCase()}</h3>
                    <p>{tutor.bio}</p>
                    <div class="tags">
                        {#each tutor.modes as mode}
                        { const modeFormat = FORMAT_MODE[mode as keyof typeof FORMAT_MODE]; }
                        <span>{modeFormat.charAt(0).toUpperCase() + modeFormat.slice(1)}</span>
                        {/each}
                        <span class="free">Libre {tutor.nextAvailability?.label.toLowerCase()}</span>
                    </div>
                </div>
                <div class="meta">
                    {#if tutor.rating !== null}
                    <span class="stars" style="--r:{tutor.rating.toFixed(1)}" role="img" aria-label="Note de {tutor.rating.toFixed(1)} sur 5"></span>
                    <span><b>{tutor.rating.toFixed(1)}</b> <small>({tutor.reviewCount} avis)</small></span>
                    {:else}
                    <span class="no-rating">Pas encore d'avis</span>
                    {/if}
                </div>
                <div class="price">{tutor.minRate} €<small>/heure</small></div>
                <a href="/tutor?id={tutor.id}" class="btn-line">Voir les créneaux</a>
            </li>
            {/each}
        </ul>
        {/if}
        {#if data.pagination.totalPages > 1}
        <nav class="pager" aria-label="Pagination">
            {#if data.pagination.currentPage > 1}
                <a href={getPageUrl(data.pagination.currentPage - 1)}>Précédent</a>
            {/if}

            {#each Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1) as pageNum}
                <a 
                    href={getPageUrl(pageNum)} 
                    aria-current={pageNum === data.pagination.currentPage ? "page" : undefined}
                >
                    {pageNum}
                </a>
            {/each}

            {#if data.pagination.currentPage < data.pagination.totalPages}
                <a href={getPageUrl(data.pagination.currentPage + 1)}>Suivant</a>
            {/if}
        </nav>
        {/if}
    </section>
</div>

<style>
    .filters fieldset {
        border: 0;
        border-bottom: 1px solid var(--line);
        padding: 0 0 1.25rem;
        margin-bottom: 1.25rem
    }

    .filters legend {
        font-family: "Bricolage Grotesque", sans-serif;
        font-weight: 600;
        color: var(--ink);
        margin-bottom: .6rem
    }

    .filters label {
        display: flex;
        align-items: center;
        gap: .6rem;
        padding: .2rem 0;
        cursor: pointer
    }

    .filters input {
        accent-color: var(--ink)
    }

    .filters input[type=range] {
        width: 100%
    }

    .filters output {
        font-weight: 600;
        color: var(--ink)
    }

    .results-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        flex-wrap: wrap;
        margin-bottom: 1rem;
        color: var(--muted)
    }

    .results-bar b {
        color: var(--ink)
    }

    .tags .free {
        border-color: var(--ink);
        color: var(--ink);
        font-weight: 600
    }

    .pager {
        display: flex;
        gap: .4rem;
        margin-top: 2rem
    }

    .pager a {
        min-width: 40px;
        padding: .45rem .8rem;
        text-align: center;
        border: 1px solid var(--line);
        border-radius: 6px;
        font-weight: 500
    }

    .pager a[aria-current] {
        background: var(--ink);
        border-color: var(--ink);
        color: #fff
    }

    .no-rating {
        font-size: .9rem;
        font-style: italic;
        color: var(--muted);
    }

    .filters-toggle {
        display: none;
    }

    @media (max-width: 900px) {
        .filters-toggle {
            display: flex;
            justify-content: space-between;
            align-items: center;
            width: 100%;
            padding: .7rem 1rem;
            background: #fff;
            border: 1.5px solid var(--ink);
            border-radius: 6px;
            font: inherit;
            font-weight: 600;
            color: var(--ink);
        }

        .filters-body {
            display: none;
        }

        .filters-body.open {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            column-gap: 1.25rem;
            margin-top: 1rem;
        }

        .pager {
            flex-wrap: wrap;
        }
    }
</style>