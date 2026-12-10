export const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;
export const START = 0; // première heure affichée
export const END = 24; // dernière heure affichée
export const SLOTS = (END - START) * 2; // créneaux de 30 min

export const SLOT_MODES = ["TOUS", "EN_LIGNE", "DOMICILE"] as const;
export type SlotMode = (typeof SLOT_MODES)[number];

export const SLOT_MODE_LABELS: Record<SlotMode, string> = {
	EN_LIGNE: "En ligne",
	DOMICILE: "À domicile",
	TOUS: "Les deux"
};

export type Range = { day: number; start: string; end: string, mode: SlotMode };
export type Cell = SlotMode | null; // null = non disponible

export function isSlotMode(value: unknown): value is SlotMode { return typeof value === "string" && (SLOT_MODES as readonly string[]).includes(value); }

export function slotAcceptsCourse(slotMode: SlotMode, courseMode: SlotMode): boolean { return slotMode === "TOUS" || courseMode === "TOUS" || slotMode === courseMode; }

export function slotToTime(s: number): string {
	const m = START * 60 + s * 30;
	return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function timeToSlot(t: string): number {
	const m = /^(\d{2}):(\d{2})$/.exec(t);
	if (!m) return NaN;
	return (Number(m[1]) * 60 + Number(m[2]) - START * 60) / 30;
}

export function rangesToCells(ranges: Range[]): Cell[] {
	const cells = Array<Cell>(7 * SLOTS).fill(null);
	for (const r of ranges) {
		const mode = isSlotMode(r.mode) ? r.mode : "TOUS";
		for (let s = timeToSlot(r.start); s < timeToSlot(r.end); s++) {
			if (s >= 0 && s < SLOTS && r.day >= 0 && r.day < 7) cells[s * 7 + r.day] = mode;
		}
	}
	return cells;
}

export function cellsToRanges(cells: Cell[]): Range[] {
	const out: Range[] = [];
	for (let d = 0; d < 7; d++) {
		let start: number | null = null;
		let startMode: Cell = null;
		for (let s = 0; s <= SLOTS; s++) {
			const mode = s < SLOTS ? cells[s * 7 + d] : null;
			if (start !== null && mode !== startMode) {
				out.push({ day: d, start: slotToTime(start), end: slotToTime(s), mode: startMode! });
				start = null;
			}
			if (mode !== null && start === null) {
				start = s;
				startMode = mode;
			}
		}
	}
	return out;
}

export function parseRanges(raw: string): Range[] | null {
	let data: unknown;
	try { data = JSON.parse(raw); }
	catch { return null; }
	if (!Array.isArray(data) || data.length > 7 * SLOTS) return null;

	const cells = Array<Cell>(7 * SLOTS).fill(null);
	for (const r of data) {
		if (!r || typeof r !== "object") return null;
		const { day, start, end, mode = "TOUS" } = r as Record<string, unknown>;
		if (!Number.isInteger(day) || (day as number) < 0 || (day as number) > 6) return null;
		if (typeof start !== "string" || typeof end !== "string") return null;
		if (!isSlotMode(mode)) return null;
		const s = timeToSlot(start);
		const e = timeToSlot(end);
		if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e > SLOTS || s >= e) return null;
		for (let i = s; i < e; i++) cells[i * 7 + (day as number)] = mode;
	}
	return cellsToRanges(cells);
}

export function timeToMinutes(t: string): number {
	const [h, m] = t.split(":").map(Number);
	return h * 60 + m;
}
 
export function minutesToTime(min: number): string { return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`; }