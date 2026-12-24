<script lang="ts">
	import {
		DAYS, START, SLOTS, SLOT_MODES, SLOT_MODE_LABELS,
		cellsToRanges, rangesToCells,
		type Cell, type Range, type SlotMode
	} from "#lib/planner";

	let { ranges = $bindable([]) }: { ranges?: Range[] } = $props();

	let cells = $state<Cell[]>(rangesToCells(ranges));
	let brush = $state<SlotMode>("TOUS"); // mode appliqué quand on peint

	type Drag = { d: number; s: number; value: Cell; snap: Cell[] };
	let drag: Drag | null = null;
	let last = -1;

	function cellIndexAt(e: PointerEvent): number | null {
		const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-i]");
		return el ? Number(el.dataset.i) : null;
	}

	function select(i: number) {
		if (!drag) return;
		const [d1, d2] = [drag.d, i % 7].sort((a, b) => a - b);
		const [s1, s2] = [drag.s, Math.floor(i / 7)].sort((a, b) => a - b);
		const next = [...drag.snap];
		for (let s = s1; s <= s2; s++) {
			for (let d = d1; d <= d2; d++) next[s * 7 + d] = drag.value;
		}
		cells = next;
		ranges = cellsToRanges(next);
	}

	function onpointerdown(e: PointerEvent) {
		const i = cellIndexAt(e);
		if (i === null) return;
		e.preventDefault();
		// Case déjà peinte avec le mode actif : on efface. Sinon on peint (ou on change le mode).
		const value: Cell = cells[i] === brush ? null : brush;
		drag = { d: i % 7, s: Math.floor(i / 7), value, snap: [...cells] };
		last = i;
		select(i);
	}

	function onpointermove(e: PointerEvent) {
		if (!drag) return;
		const i = cellIndexAt(e);
		if (i !== null && i !== last) {
			last = i;
			select(i);
		}
	}

	function stop() {
		drag = null;
		last = -1;
	}
</script>

<svelte:window {onpointermove} onpointerup={stop} onpointercancel={stop} />

<div class="planner-wrap">
	<div class="brush" role="radiogroup" aria-label="Type de créneau à appliquer">
		{#each SLOT_MODES as mode}
			<button
				type="button"
				role="radio"
				class="brush-btn"
				aria-checked={brush === mode}
				onclick={() => (brush = mode)}
			>
				<span class="swatch" data-mode={mode}></span>
				{SLOT_MODE_LABELS[mode]}
			</button>
		{/each}
	</div>

	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="planner" {onpointerdown}>
		<div></div>
		{#each DAYS as day}
			<div class="day">{day}</div>
		{/each}
		{#each Array(SLOTS) as _slot, s}
			<div class="hour">{s % 2 ? "" : `${START + s / 2} h`}</div>
			{#each DAYS as _day, d}
				{@const mode = cells[s * 7 + d]}
				<div
					class="cell"
					class:hr={s % 2 === 0}
					class:on={mode !== null}
					data-mode={mode}
					data-i={s * 7 + d}
					title={mode ? SLOT_MODE_LABELS[mode] : undefined}
				></div>
			{/each}
		{/each}
	</div>
</div>

<style>
	.planner-wrap {
		--mode-online: var(--ink);
		--mode-home: #d9a323;
		max-width: 640px;
	}

	/* sélecteur de mode (sert aussi de légende) */
	.brush {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.brush-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.9rem;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 6px;
		font: inherit;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--text);
	}

	.brush-btn:hover {
		border-color: var(--ink);
	}

	.brush-btn[aria-checked="true"] {
		border-color: var(--ink);
		background: var(--tint);
		font-weight: 600;
		color: var(--ink);
		box-shadow: 0 0 0 2px var(--tint);
	}

	.swatch {
		width: 14px;
		height: 14px;
		border-radius: 3px;
		border: 1px solid rgba(27, 42, 107, 0.25);
	}

	/* couleurs partagées entre la légende et la grille */
	.swatch[data-mode="EN_LIGNE"],
	.planner .cell[data-mode="EN_LIGNE"] {
		background: var(--mode-online);
	}

	.swatch[data-mode="DOMICILE"],
	.planner .cell[data-mode="DOMICILE"] {
		background: var(--mode-home);
	}

	/* « les deux » : hachures, lisibles même sans distinguer les couleurs */
	.swatch[data-mode="TOUS"] {
		background: repeating-linear-gradient(
			45deg,
			var(--mode-online) 0 8px,
			var(--mode-home) 8px 16px
		);
	}
	.planner .cell[data-mode="TOUS"] {
		background: transparent;
	}

	.planner {
		position: relative;
		isolation: isolate;
		display: grid;
		padding: 0 1rem 1rem 0;
		grid-template-columns: 48px repeat(7, minmax(0, 1fr));
		background: #fff;
		border: 1.5px solid var(--ink);
		border-radius: 6px;
		box-shadow: 5px 5px 0 rgba(27, 42, 107, 0.12);
		overflow: hidden;
		user-select: none;
		touch-action: none;
	}

	.planner::before {
		content: "";
		position: absolute;
		z-index: -1;
		top: 0;
		left: 48px;
		right: 1rem;
		bottom: 1rem;
		background: repeating-linear-gradient(
			45deg,
			var(--mode-online) 0 10px,
			var(--mode-home) 10px 20px
		);
	}

	.planner .day {
		padding: 0.5rem 0;
		text-align: center;
		font: 600 0.85rem "Bricolage Grotesque", sans-serif;
		color: var(--ink);
		background: var(--tint);
		border-bottom: 1.5px solid var(--ink);
	}

	.planner .hour {
		height: 22px;
		padding: 2px 0.4rem 0 0;
		text-align: right;
		font-size: 0.72rem;
		line-height: 1;
		color: var(--muted);
	}

	.planner .cell {
		height: 22px;
		background: #fff;
		border-top: 1px solid var(--grid);
		border-left: 1px solid var(--grid);
		cursor: pointer;
	}

	.planner .cell.hr {
		border-top-color: var(--grid-main);
	}

	.planner .cell:not(.on):hover {
		background: var(--tint);
	}

	.planner .cell.on {
		border-color: rgba(255, 255, 255, 0.22);
	}

	/* garde la couleur du mode au survol d'une case déjà peinte */
	.planner .cell.on:hover {
		box-shadow: inset 0 0 0 999px rgba(255, 255, 255, 0.3);
	}

	.planner .cell:nth-child(8n) {
		border-right: 1px solid var(--grid);
	}

	.planner .cell:nth-last-child(-n + 7) {
		border-bottom: 1px solid var(--grid);
	}

	.planner .day:nth-child(8) {
		border-right: 1px solid var(--grid);
	}

	@media (max-width: 600px) {
		.planner { grid-template-columns: 34px repeat(7, minmax(0, 1fr)); padding: 0 .25rem .5rem 0 }
		.planner::before { left: 34px; right: .25rem; bottom: .5rem }
		.planner .day { font-size: .72rem }
		.planner .hour { font-size: .65rem }
	}
</style>