/**
 * Cas d'utilisation – TUTEUR (Inès) : construire son profil, proposer des cours, gérer ses disponibilités,
 * échanger avec ses élèves.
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
import { actions as tutorProfile } from "../../routes/tutor_profile/+page.server";
import { actions as lessonActions } from "../../routes/lesson_details/+page.server";
import { actions as messageActions } from "../../routes/messages/+page.server";
import { decryptMessage } from "#lib/server/crypto";
import { PERSONAS, actionEvent, expectFail, pdf, run, type Persona } from "./helpers";
import { LESSON_URL, arrangeLessonAccess } from "./fixtures";

const { ines, hugo, camille } = PERSONAS;

beforeEach(() => resetPrismaMock());

describe("UC-T1 · Inès propose un cours", () => {
    const course = { title: "Maths – Terminale", subject: "Mathématiques", level: "LYCEE", bio: "Préparation au bac", hourlyRate: "30", duration: "60", mode: "EN_LIGNE" };

    it("le cours est enregistré sur son profil", async () => {
        const result = await run(tutorProfile, "addCourse", actionEvent({ user: ines, fields: course }));

        expect(result).toEqual({ action: "course", success: true });
        expect(prisma.course.create.mock.calls[0][0].data).toEqual({ tutorId: ines.profileId, title: "Maths – Terminale", subject: "Mathématiques", level: "LYCEE", bio: "Préparation au bac", hourlyRate: 30, duration: 60, mode: "EN_LIGNE" });
    });

    it.each([
        ["titre manquant", { title: "" }, "Champs invalides"],
        ["tarif à zéro", { hourlyRate: "0" }, "Champs invalides"],
        ["niveau inconnu", { level: "UNIVERSITE" }, "Niveau invalide"],
        ["mode inconnu", { mode: "VISIO" }, "Mode invalide"]
    ])("%s : refusé, rien n'est créé", async (_label, override, message) => {
        expectFail(await run(tutorProfile, "addCourse", actionEvent({ user: ines, fields: { ...course, ...override } })), 400, message);
        expect(prisma.course.create).not.toHaveBeenCalled();
    });

    it("elle modifie le tarif d'un de ses cours, uniquement sur son propre profil", async () => {
        const result = await run(tutorProfile, "editCourse", actionEvent({ user: ines, fields: { ...course, id: "4", hourlyRate: "35" } }));

        expect(result).toEqual({ action: "course", success: true });
        const update = prisma.course.update.mock.calls[0][0];
        expect(update.where).toEqual({ id: 4, tutorId: ines.profileId });
        expect(update.data.hourlyRate).toBe(35);
    });

    it("une modification sans identifiant de cours est refusée", async () => {
        expectFail(await run(tutorProfile, "editCourse", actionEvent({ user: ines, fields: course })), 400);
        expect(prisma.course.update).not.toHaveBeenCalled();
    });
});

describe("UC-T2 · Inès renseigne son parcours", () => {
    const experience = { title: "Professeure de mathématiques", location: "Lycée Claude Fauriel", startYear: "2019", endYear: "2022" };

    it("elle ajoute une expérience terminée", async () => {
        expect(await run(tutorProfile, "addExp", actionEvent({ user: ines, fields: experience }))).toEqual({ action: "exp", success: true });
        expect(prisma.experience.create.mock.calls[0][0].data).toEqual({ tutorId: ines.profileId, title: "Professeure de mathématiques", location: "Lycée Claude Fauriel", startYear: 2019, endYear: 2022 });
    });

    it("elle ajoute un poste en cours (sans année de fin)", async () => {
        await run(tutorProfile, "addExp", actionEvent({ user: ines, fields: { ...experience, endYear: "" } }));
        expect(prisma.experience.create.mock.calls[0][0].data.endYear).toBeNull();
    });

    it("une année de fin antérieure au début est refusée", async () => {
        expectFail(await run(tutorProfile, "addExp", actionEvent({ user: ines, fields: { ...experience, endYear: "2015" } })), 400, "L'année de fin doit être ultérieure à l'année de début");
        expect(prisma.experience.create).not.toHaveBeenCalled();
    });

    it("des champs manquants sont refusés", async () => {
        expectFail(await run(tutorProfile, "addExp", actionEvent({ user: ines, fields: { ...experience, location: "" } })), 400, /incomplets/);
    });

    it("elle corrige une expérience sans pouvoir toucher à celle d'un autre tuteur", async () => {
        await run(tutorProfile, "editExp", actionEvent({ user: ines, fields: { ...experience, id: "3" } }));
        expect(prisma.experience.update.mock.calls[0][0].where).toEqual({ id: 3, tutorId: ines.profileId });
    });

    it("elle met à jour sa présentation", async () => {
        expect(await run(tutorProfile, "saveBio", actionEvent({ user: ines, fields: { bio: "  Agrégée de mathématiques.  " } }))).toEqual({ action: "bio", success: true });
        expect(prisma.tutorProfile.update).toHaveBeenCalledWith({ where: { userId: ines.id }, data: { bio: "Agrégée de mathématiques." } });
    });

    it("elle met à jour ses coordonnées (le téléphone est normalisé au format international)", async () => {
        const fields = { firstName: "Inès", lastName: "Bernard", email: "  Ines.Bernard@Example.fr ", phone: "0612345678", city: "42218", cityName: "Saint-Étienne" };

        expect(await run(tutorProfile, "saveInfos", actionEvent({ user: ines, fields }))).toEqual({ action: "saveInfos", success: true });
        expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: ines.id }, data: { email: "ines.bernard@example.fr", firstName: "Inès", lastName: "Bernard" } });
        expect(prisma.tutorProfile.update).toHaveBeenCalledWith({ where: { userId: ines.id }, data: { phone: "+33612345678", city: "42218", cityName: "Saint-Étienne" } });
    });

    it.each([
        ["un téléphone invalide", { phone: "123" }, "Téléphone invalide"],
        ["une adresse e-mail invalide", { email: "ines" }, "Adresse e-mail invalide"],
        ["un nom manquant", { lastName: "" }, "Champs invalides"]
    ])("%s est refusé", async (_label, override, message) => {
        const fields = { firstName: "Inès", lastName: "Bernard", email: "ines@example.fr", phone: "0612345678", city: "42218", cityName: "Saint-Étienne" };

        expectFail(await run(tutorProfile, "saveInfos", actionEvent({ user: ines, fields: { ...fields, ...override } })), 400, message);
        expect(prisma.user.update).not.toHaveBeenCalled();
    });
});

describe("UC-T3 · Inès gère ses disponibilités", () => {
    const planner = (ranges: unknown) => actionEvent({ user: ines, fields: { planner: typeof ranges === "string" ? ranges : JSON.stringify(ranges) } });

    it("elle enregistre un créneau à domicile le lundi et un créneau en ligne le mercredi", async () => {
        const result = await run(tutorProfile, "saveAvailability", planner([
            { day: 0, start: "09:00", end: "11:00", mode: "DOMICILE" },
            { day: 2, start: "14:00", end: "16:00", mode: "EN_LIGNE" }
        ]));

        expect(result).toEqual({ success: true });
        expect(prisma.availibility.deleteMany).toHaveBeenCalledWith({ where: { tutorId: ines.profileId } });
        expect(prisma.availibility.createMany).toHaveBeenCalledWith({
            data: [
                { tutorId: 5, day: 0, startMin: 540, endMin: 660, mode: "DOMICILE" },
                { tutorId: 5, day: 2, startMin: 840, endMin: 960, mode: "EN_LIGNE" }
            ]
        });
        expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it("deux plages contiguës de même type sont fusionnées, pas celles de types différents", async () => {
        await run(tutorProfile, "saveAvailability", planner([
            { day: 1, start: "08:00", end: "09:00", mode: "TOUS" },
            { day: 1, start: "09:00", end: "10:00", mode: "TOUS" },
            { day: 1, start: "10:00", end: "11:00", mode: "EN_LIGNE" }
        ]));

        expect(prisma.availibility.createMany.mock.calls[0][0].data).toEqual([
            { tutorId: 5, day: 1, startMin: 480, endMin: 600, mode: "TOUS" },
            { tutorId: 5, day: 1, startMin: 600, endMin: 660, mode: "EN_LIGNE" }
        ]);
    });

    it("elle peut tout effacer pour ne plus recevoir de réservation", async () => {
        expect(await run(tutorProfile, "saveAvailability", planner([]))).toEqual({ success: true });
        expect(prisma.availibility.deleteMany).toHaveBeenCalled();
        expect(prisma.availibility.createMany).toHaveBeenCalledWith({ data: [] });
    });

    it.each([
        ["un JSON illisible", "ceci n'est pas du json"],
        ["un jour inexistant", [{ day: 9, start: "09:00", end: "10:00", mode: "TOUS" }]],
        ["une fin avant le début", [{ day: 0, start: "11:00", end: "09:00", mode: "TOUS" }]],
        ["une heure hors de la grille", [{ day: 0, start: "23:00", end: "25:00", mode: "TOUS" }]],
        ["un type de cours inconnu", [{ day: 0, start: "09:00", end: "10:00", mode: "VISIO" }]],
        ["un créneau qui ne tombe pas sur une demi-heure", [{ day: 0, start: "09:10", end: "10:00", mode: "TOUS" }]]
    ])("%s est refusé, et ses anciennes disponibilités sont conservées", async (_label, ranges) => {
        expectFail(await run(tutorProfile, "saveAvailability", planner(ranges)), 400, "Disponibilités invalides.");
        expect(prisma.$transaction).not.toHaveBeenCalled();
        expect(prisma.availibility.deleteMany).not.toHaveBeenCalled();
    });
});

describe("UC-T4 · Seul un tuteur peut modifier un profil tuteur", () => {
    it.each(["addCourse", "editCourse", "addExp", "editExp", "saveBio", "saveAvailability", "saveInfos"])("%s est interdit à un élève, à un parent et à un visiteur", async (action) => {
        for (const user of [hugo, camille, null]) {
            expectFail(await run(tutorProfile, action, actionEvent({ user, fields: { title: "x", planner: "[]" } })), 403);
        }
        for (const model of ["course", "experience", "tutorProfile", "availibility", "user"]) {
            for (const method of ["create", "update", "deleteMany", "createMany"]) expect(prisma[model][method]).not.toHaveBeenCalled();
        }
    });
});

describe("UC-T5 · Inès échange avec Hugo", () => {
    const send = (fields: Record<string, string | number | File[]>, user: Persona = ines) => run(messageActions, "sendMsg", actionEvent({ user, fields }));

    it("elle lui envoie un message : il est chiffré avant d'être stocké", async () => {
        prisma.conversation.findFirst.mockResolvedValue({ id: 3 });

        expect(await send({ convId: 3, message: "  Bonjour Hugo, on commence par les dérivées ?  " })).toEqual({ success: true });

        const data = prisma.message.create.mock.calls[0][0].data;
        expect(data).toMatchObject({ conversationId: 3, senderId: ines.profileId });
        expect(data.body).not.toContain("dérivées");
        expect(decryptMessage(data.body, 3)).toBe("Bonjour Hugo, on commence par les dérivées ?");
    });

    it("elle joint un PDF à son message", async () => {
        prisma.conversation.findFirst.mockResolvedValue({ id: 3 });

        await send({ convId: 3, message: "", files: [pdf("fiche-revision.pdf")] });

        const data = prisma.message.create.mock.calls[0][0].data;
        expect(data.body).toBe("");
        expect(data.attachments.create[0]).toMatchObject({ originalName: "fiche-revision.pdf", mimeType: "application/pdf", user: { connect: { id: ines.id } } });
    });

    it("un message vide est refusé", async () => {
        expectFail(await send({ convId: 3, message: "   " }), 400, "Message vide");
        expect(prisma.message.create).not.toHaveBeenCalled();
    });

    it("elle ne peut pas écrire dans la conversation de deux autres personnes", async () => {
        prisma.conversation.findFirst.mockResolvedValue(null);

        expectFail(await send({ convId: 99, message: "Coucou" }), 403, "Conversation introuvable");
        expect(prisma.conversation.findFirst.mock.calls[0][0].where).toMatchObject({ id: 99, OR: [{ tutorId: ines.profileId }, { studentId: ines.profileId }] });
        expect(prisma.message.create).not.toHaveBeenCalled();
    });

    it("un parent n'a pas accès à la messagerie en écriture", async () => {
        expectFail(await send({ convId: 3, message: "Bonjour" }, camille), 403);
        expect(prisma.message.create).not.toHaveBeenCalled();
    });

    it("elle dépose un support de cours, puis évalue l'implication de l'élève", async () => {
        arrangeLessonAccess();
        prisma.note.findFirst.mockResolvedValue(null);
        prisma.lesson.findUnique.mockResolvedValue({
            tutor: { userId: ines.id },
            student: { userId: hugo.id }
        });

        await run(lessonActions, "uploadFile", actionEvent({ user: ines, url: LESSON_URL, fields: { document: [pdf("corrige.pdf")] } }));
        expect(prisma.attachment.create.mock.calls[0][0].data).toMatchObject({ originalName: "corrige.pdf", userId: ines.id, lessonId: 3 });

        await run(lessonActions, "note", actionEvent({ user: ines, url: LESSON_URL, fields: { rating: "4", message: "Élève motivé" } }));
        expect(prisma.note.create).toHaveBeenCalledWith({
            data: {
                senderId: ines.id,
                receiverId: hugo.id,
                lessonId: 3,
                note: 4,
                message: "Élève motivé"
            }
        });
    });
});