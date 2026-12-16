import { expect, vi } from "vitest";
import { isRedirect } from "@sveltejs/kit";

/* ---------- Personnages utilisés dans tous les scénarios ---------- */
export const PERSONAS = {
    camille: { id: 10, role: "PARENT", profileId: 1, firstName: "Camille", lastName: "Martin", email: "camille.martin@example.fr" },
    jules: { id: 20, role: "STUDENT", profileId: 2, firstName: "Jules", lastName: "Martin", email: "jules.martin@example.fr" }, // fils mineur de Camille
    hugo: { id: 30, role: "STUDENT", profileId: 3, firstName: "Hugo", lastName: "Durand", email: "hugo.durand@example.fr" },      // élève majeur
    ines: { id: 40, role: "TUTOR", profileId: 5, firstName: "Inès", lastName: "Bernard", email: "ines.bernard@example.fr" },     // tutrice
    paul: { id: 50, role: "PARENT", profileId: 6, firstName: "Paul", lastName: "Petit", email: "paul.petit@example.fr" }         // parent sans lien avec les autres
} as const;

export type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];

export const asLocals = (user: Persona | null) => ({ user }) as unknown as App.Locals;

/* ---------- Requêtes ---------- */
type Field = string | number | File | File[] | undefined;

export function formData(fields: Record<string, Field>): FormData {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) value.forEach((file) => data.append(key, file));
        else data.append(key, typeof value === "number" ? String(value) : value);
    }
    return data;
}

export const makeCookies = () => ({ get: vi.fn(), set: vi.fn(), delete: vi.fn() });

type EventOptions = { user?: Persona | null; fields?: Record<string, Field>; url?: string; cookies?: ReturnType<typeof makeCookies> };

/** Événement SvelteKit minimal pour appeler une action de formulaire. */
export function actionEvent({ user = null, fields = {}, url = "http://localhost/", cookies = makeCookies() }: EventOptions = {}) {
    return {
        request: new Request(url, { method: "POST", body: formData(fields) }),
        locals: asLocals(user),
        url: new URL(url),
        cookies
    };
}

/** Événement SvelteKit minimal pour appeler un `load`. */
export function loadEvent({ user = null, url = "http://localhost/" }: Pick<EventOptions, "user" | "url"> = {}) { return { locals: asLocals(user), url: new URL(url) }; }

/** Lance l'action `name` d'un fichier +page.server.ts. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const run = (actions: Record<string, unknown>, name: string, event: unknown): Promise<any> => (actions[name] as (e: unknown) => Promise<unknown>)(event);

/* ---------- Assertions ---------- */
/** Vérifie qu'une action échoue avec le statut attendu et (facultatif) un message. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function expectFail(result: any, status: number, message?: string | RegExp) {
    expect(result?.status, "statut HTTP").toBe(status);
    if (message !== undefined) {
        const text = result.data?.error ?? result.data?.message;
        if (message instanceof RegExp) expect(text).toMatch(message);
        else expect(text).toBe(message);
    }
}

/** Vérifie qu'une action redirige. */
export async function expectRedirect(promise: unknown, location: string, status = 303) {
    let thrown: unknown;
    try { await promise; }
    catch (error) { thrown = error; }
    expect(isRedirect(thrown), "une redirection était attendue").toBe(true);
    expect(thrown).toMatchObject({ status, location });
}

/* ---------- Fichiers ---------- */
export const pdf = (name = "cours.pdf") => new File([Buffer.from("%PDF-1.7\n%contenu")], name, { type: "application/pdf" });
export const png = (name = "schema.png") => new File([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])], name, { type: "image/png" });
export const fakePdf = (name = "virus.pdf") => new File([Buffer.from("MZ-ceci-est-un-executable")], name, { type: "application/pdf" });