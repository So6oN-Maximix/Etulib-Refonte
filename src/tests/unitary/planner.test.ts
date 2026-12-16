import { describe, it, expect } from "vitest";
import { slotToTime, timeToSlot, rangesToCells, cellsToRanges, parseRanges, timeToMinutes, minutesToTime, slotAcceptsCourse, START, END } from "../../lib/planner";

describe("Conversions horaires du planner", () => {
	it("convertit correctement un index de slot en heure et inversement", () => {
		const h = String(START).padStart(2, "0");
		expect(slotToTime(0)).toBe(`${h}:00`);
		expect(slotToTime(1)).toBe(`${h}:30`);
		expect(timeToSlot(`${h}:30`)).toBe(1);
		expect(timeToSlot("invalide")).toBeNaN();
	});

	it("convertit les minutes en HH:MM et inversement", () => {
		expect(timeToMinutes("15:30")).toBe(930);
		expect(minutesToTime(930)).toBe("15:30");
	});
});

describe("Grille et fusion des plages (rangesToCells / cellsToRanges)", () => {
	it("fusionne deux créneaux contigus de même mode en une seule plage", () => {
		const ranges = [
			{ day: 0, start: "09:00", end: "10:00", mode: "EN_LIGNE" as const },
			{ day: 0, start: "10:00", end: "11:30", mode: "EN_LIGNE" as const }
		];
		const cells = rangesToCells(ranges);
		expect(cellsToRanges(cells)).toEqual([{ day: 0, start: "09:00", end: "11:30", mode: "EN_LIGNE" }]);
	});

	it("ne fusionne pas deux créneaux contigus de modes différents", () => {
		const ranges = [
			{ day: 0, start: "09:00", end: "10:00", mode: "EN_LIGNE" as const },
			{ day: 0, start: "10:00", end: "11:00", mode: "DOMICILE" as const }
		];
		expect(cellsToRanges(rangesToCells(ranges))).toEqual(ranges);
	});

	it("conserve les trois modes sur un même jour", () => {
		const ranges = [
			{ day: 2, start: "08:00", end: "09:00", mode: "TOUS" as const },
			{ day: 2, start: "09:00", end: "10:00", mode: "DOMICILE" as const },
			{ day: 2, start: "12:00", end: "13:00", mode: "EN_LIGNE" as const }
		];
		expect(cellsToRanges(rangesToCells(ranges))).toEqual(ranges);
	});
});

describe("parseRanges (validation serveur)", () => {
	it("valide et normalise un JSON correct", () => {
		const raw = JSON.stringify([{ day: 2, start: "14:00", end: "16:00", mode: "DOMICILE" }]);
		expect(parseRanges(raw)).toEqual([{ day: 2, start: "14:00", end: "16:00", mode: "DOMICILE" }]);
	});

	it("applique TOUS quand le mode est absent (anciennes données)", () => {
		const raw = JSON.stringify([{ day: 2, start: "14:00", end: "16:00" }]);
		expect(parseRanges(raw)).toEqual([{ day: 2, start: "14:00", end: "16:00", mode: "TOUS" }]);
	});

	it("rejette un mode inconnu", () => {
		expect(parseRanges(JSON.stringify([{ day: 0, start: "09:00", end: "10:00", mode: "VISIO" }]))).toBeNull();
	});

	it("rejette un JSON malformé ou hors bornes", () => {
		expect(parseRanges("not-json")).toBeNull();
		expect(parseRanges(JSON.stringify([{ day: 7, start: "09:00", end: "10:00" }]))).toBeNull();
		expect(parseRanges(JSON.stringify([{ day: 0, start: "12:00", end: "10:00" }]))).toBeNull();
		expect(parseRanges(JSON.stringify([{ day: 0, start: "23:00", end: `${END + 1}:00` }]))).toBeNull();
	});
});

describe("slotAcceptsCourse (compatibilité créneau / cours)", () => {
	it("un créneau « les deux » accepte tout", () => {
		expect(slotAcceptsCourse("TOUS", "EN_LIGNE")).toBe(true);
		expect(slotAcceptsCourse("TOUS", "DOMICILE")).toBe(true);
	});

	it("un créneau spécifique n'accepte que le mode correspondant", () => {
		expect(slotAcceptsCourse("EN_LIGNE", "EN_LIGNE")).toBe(true);
		expect(slotAcceptsCourse("EN_LIGNE", "DOMICILE")).toBe(false);
		expect(slotAcceptsCourse("DOMICILE", "EN_LIGNE")).toBe(false);
	});

	it("un cours proposé dans les deux modes passe sur n'importe quel créneau", () => {
		expect(slotAcceptsCourse("EN_LIGNE", "TOUS")).toBe(true);
		expect(slotAcceptsCourse("DOMICILE", "TOUS")).toBe(true);
	});
});