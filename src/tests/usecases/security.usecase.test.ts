/**
 * Cas d'utilisation – SÉCURITÉ ET ACCÈS : qui a le droit de voir quoi ?
 * (visiteur, utilisateur connecté, personne sans lien avec un cours)
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("$app/env/private", () => ({ MESSAGE_KEY_V1: "ab".repeat(32), UPLOAD_DIR: "/tmp/etulib-tests" }));
vi.mock("#lib/server/prisma", async () => ({ prisma: (await import("./prismaMock")).prismaMock }));
vi.mock("#lib/server/uploads", async (importOriginal) => ({
    ...(await importOriginal<typeof import("#lib/server/uploads")>()),
    saveEncrypted: vi.fn(async () => "stored.enc"),
    removeStored: vi.fn(async () => {})
}));

import { prismaMock as prisma, resetPrismaMock } from "./prismaMock";
import { handle } from "../../hooks.server";
import { load as lessonLoad, actions as lessonActions } from "../../routes/lesson_details/+page.server";
import { actions as messageActions } from "../../routes/messages/+page.server";
import { PERSONAS, actionEvent, expectFail, loadEvent, pdf, run } from "./helpers";
import { LESSON_URL, arrangeLessonAccess } from "./fixtures";

const { paul, camille } = PERSONAS;

beforeEach(() => resetPrismaMock());

/** Simule une requête HTTP vers `path` avec (ou sans) cookie de session, et renvoie ce que le serveur répond. */
async function visit(path: string, token?: string) {
    const cookies = { get: vi.fn(() => token), delete: vi.fn() };
    const locals: Record<string, unknown> = {};
    const resolve = vi.fn(async () => new Response("page"));
    const response = await handle({ event: { cookies, locals, url: new URL(`http://localhost${path}`) }, resolve } as never);
    return { response, resolve, locals, cookies };
}

const sessionOf = (role: "PARENT" | "STUDENT" | "TUTOR", expiresAt = new Date(Date.now() + 3600_000)) => ({
    id: "token",
    expiresAt,
    user: {
        id: 10,
        role,
        email: "x@example.fr",
        firstName: "X",
        lastName: "Y",
        passwordHash: "$2b$12$secret",
        parent: role === "PARENT" ? { id: 1 } : null,
        student: role === "STUDENT" ? { id: 2 } : null,
        tutor: role === "TUTOR" ? { id: 5 } : null
    }
});

describe("UC-S1 · Un visiteur non connecté", () => {
    it.each(["/", "/login", "/signup", "/research", "/tutor"])("peut ouvrir %s", async (path) => {
        const { response, resolve } = await visit(path);

        expect(resolve).toHaveBeenCalled();
        expect(response.status).toBe(200);
    });

    it.each(["/messages", "/documents", "/lesson_details", "/tutor_profile", "/parent_profile", "/student_profile", "/attachments", "/reserve_success"])("est renvoyé vers l'accueil s'il ouvre %s", async (path) => {
        const { response, resolve } = await visit(path);

        expect(response.status).toBe(303);
        expect(response.headers.get("Location")).toBe("/");
        expect(resolve).not.toHaveBeenCalled();
    });

    // Les pages d'information sont liées depuis le formulaire d'inscription et le pied de page :
    // un visiteur doit pouvoir les lire sans compte.
    it.each(["/cgu", "/privacy", "/legal_notices", "/contact"])("peut lire la page d'information %s", async (path) => {
        const { response, resolve } = await visit(path);

        expect(resolve).toHaveBeenCalled();
        expect(response.status).toBe(200);
    });
});

describe("UC-S2 · Une personne connectée", () => {
    it.each([
        ["PARENT", 1],
        ["STUDENT", 2],
        ["TUTOR", 5]
    ] as const)("%s : son profil est chargé, sans jamais exposer le hash du mot de passe", async (role, profileId) => {
        prisma.session.findUnique.mockResolvedValue(sessionOf(role));

        const { locals, resolve } = await visit("/messages", "token");

        expect(resolve).toHaveBeenCalled();
        expect(locals.user).toMatchObject({ id: 10, role, profileId });
        expect(locals.user).not.toHaveProperty("passwordHash");
    });

    it("dont la session a expiré est déconnectée : session supprimée, cookie effacé, retour à l'accueil", async () => {
        prisma.session.findUnique.mockResolvedValue(sessionOf("PARENT", new Date(Date.now() - 1000)));

        const { response, cookies, locals } = await visit("/messages", "token");

        expect(prisma.session.delete).toHaveBeenCalledWith({ where: { id: "token" } });
        expect(cookies.delete).toHaveBeenCalledWith("session", { path: "/" });
        expect(locals.user).toBeNull();
        expect(response.status).toBe(303);
    });

    it("avec un faux cookie de session est traitée comme un visiteur", async () => {
        prisma.session.findUnique.mockResolvedValue(null);

        const { response, locals } = await visit("/documents", "cookie-invente");

        expect(locals.user).toBeNull();
        expect(response.status).toBe(303);
    });

    it("Paul ne peut pas ouvrir l'espace élève de Jules en changeant l'identifiant dans l'adresse", async () => {
        prisma.session.findUnique.mockResolvedValue(sessionOf("PARENT"));
        prisma.studentProfile.findFirst.mockResolvedValue(null); // enfant non rattaché à ce parent

        await expect(visit("/student_profile?id=2", "token")).rejects.toMatchObject({ status: 403 });
    });
});

describe("UC-S3 · Paul n'a aucun lien avec le cours de Camille et Jules", () => {
    beforeEach(() => arrangeLessonAccess(false));

    it("il ne peut pas ouvrir la page du cours", async () => {
        await expect(lessonLoad(loadEvent({ user: paul, url: LESSON_URL }) as never)).rejects.toMatchObject({ status: 403 });
        expect(prisma.lesson.findUnique).not.toHaveBeenCalled();
        expect(prisma.attachment.findMany).not.toHaveBeenCalled();
    });

    it.each([
        ["uploadFile", { document: [pdf()] }],
        ["deleteFile", { id: 1 }],
        ["note", { rating: "1", message: "" }]
    ])("il ne peut pas utiliser l'action « %s » sur ce cours", async (action, fields) => {
        expectFail(await run(lessonActions, action, actionEvent({ user: paul, url: LESSON_URL, fields })), 403, "Accès refusé");

        expect(prisma.attachment.create).not.toHaveBeenCalled();
        expect(prisma.attachment.delete).not.toHaveBeenCalled();
        expect(prisma.note.create).not.toHaveBeenCalled();
    });

    it("un visiteur non connecté non plus", async () => {
        await expect(lessonLoad(loadEvent({ user: null, url: LESSON_URL }) as never)).rejects.toMatchObject({ status: 403 });
        expectFail(await run(lessonActions, "uploadFile", actionEvent({ user: null, url: LESSON_URL, fields: { document: [pdf()] } })), 403);
    });

    it("la vérification d'accès cible bien le cours n°3 et la personne connectée", async () => {
        await run(lessonActions, "note", actionEvent({ user: paul, url: LESSON_URL, fields: { rating: "1" } }));

        expect(prisma.lesson.findFirst.mock.calls[0][0].where).toMatchObject({ id: 3 });
        expect(JSON.stringify(prisma.lesson.findFirst.mock.calls[0][0].where)).toContain(String(paul.id));
    });
});

describe("UC-S4 · Messagerie", () => {
    it("un visiteur ne peut pas envoyer de message", async () => {
        expectFail(await run(messageActions, "sendMsg", actionEvent({ user: null, fields: { convId: 3, message: "Bonjour" } })), 403);
        expect(prisma.message.create).not.toHaveBeenCalled();
    });

    it("un parent ne marque aucun message comme lu à la place de son enfant", async () => {
        expect(await run(messageActions, "markAsRead", actionEvent({ user: camille, fields: { convId: 3 } }))).toEqual({ success: true });
        expect(prisma.message.updateMany).not.toHaveBeenCalled();
    });
});