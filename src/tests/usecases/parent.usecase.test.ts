/**
 * Cas d'utilisation – PARENT (Camille) : gérer le profil de son fils Jules (mineur), réserver, suivre un cours.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";

vi.mock("$app/env/private", () => ({ MESSAGE_KEY_V1: "ab".repeat(32), UPLOAD_DIR: "/tmp/etulib-tests" }));
vi.mock("#lib/server/prisma", async () => ({ prisma: (await import("./prismaMock")).prismaMock }));
vi.mock("#lib/server/uploads", async (importOriginal) => ({
    ...(await importOriginal<typeof import("#lib/server/uploads")>()),
    saveEncrypted: vi.fn(async () => "stored.enc"),
    removeStored: vi.fn(async () => {})
}));

import { prismaMock as prisma, resetPrismaMock } from "./prismaMock";
import { actions as parentProfile } from "../../routes/parent_profile/+page.server";
import { actions as tutorPage } from "../../routes/tutor/+page.server";
import { load as lessonLoad, actions as lessonActions } from "../../routes/lesson_details/+page.server";
import { PERSONAS, actionEvent, expectFail, expectRedirect, loadEvent, makeCookies, pdf, run } from "./helpers";
import { LESSON_URL, RESERVATION, arrangeLessonAccess, arrangeReservation } from "./fixtures";

const { camille, paul } = PERSONAS;

beforeEach(() => resetPrismaMock());

describe("UC-P1 · Camille crée le compte de son fils Jules", () => {
    const child = { firstName: "Jules", level: "college", email: "jules.martin@example.fr", birthDate: "2013-09-04", password: "motdepasse123" };

    it("le compte élève est rattaché au parent et reprend son nom de famille", async () => {
        const result = await run(parentProfile, "addChild", actionEvent({ user: camille, fields: child }));

        expect(result).toEqual({ success: true });
        const { data } = prisma.user.create.mock.calls[0][0];
        expect(data).toMatchObject({ email: "jules.martin@example.fr", firstName: "Jules", lastName: "Martin", role: "STUDENT" });
        expect(data.student.create).toMatchObject({ parentId: camille.profileId, level: "COLLEGE" });
        expect(data.student.create.birthDate).toBeInstanceOf(Date);
        expect(await bcrypt.compare("motdepasse123", data.passwordHash)).toBe(true);
    });

    it.each([
        ["prénom manquant", { firstName: "" }, "Prénom obligatoire"],
        ["adresse e-mail invalide", { email: "jules" }, "Adresse e-mail invalide"],
        ["mot de passe trop court", { password: "court" }, "Le mot de passe doit faire au moins 8 caractères"],
        ["date de naissance invalide", { birthDate: "pas-une-date" }, "Date de naissance invalide."]
    ])("%s : refusé, rien n'est créé", async (_label, override, message) => {
        const result = await run(parentProfile, "addChild", actionEvent({ user: camille, fields: { ...child, ...override } }));

        expectFail(result, 400, message);
        expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it("une adresse e-mail déjà utilisée est signalée", async () => {
        prisma.user.create.mockRejectedValue({ code: "P2002" });
        expectFail(await run(parentProfile, "addChild", actionEvent({ user: camille, fields: child })), 400, "Un compte existe déjà avec cet e-mail.");
    });

    it.each([["un élève", PERSONAS.hugo], ["un tuteur", PERSONAS.ines], ["un visiteur", null]])("%s ne peut pas ajouter d'enfant", async (_label, user) => {
        expectFail(await run(parentProfile, "addChild", actionEvent({ user, fields: child })), 403);
        expect(prisma.user.create).not.toHaveBeenCalled();
    });
});

describe("UC-P2 · Camille réserve un cours de maths pour Jules", () => {
    it("la séance est créée au nom de Jules, une conversation s'ouvre avec la tutrice et Camille voit la confirmation", async () => {
        prisma.studentProfile.findFirst.mockResolvedValue({ id: 2, user: { id: 20 } });
        arrangeReservation();
        const cookies = makeCookies();

        await expectRedirect(run(tutorPage, "reserve", actionEvent({ user: camille, fields: { ...RESERVATION, childId: 2 }, cookies })), "/reserve_success");

        expect(prisma.studentProfile.findFirst.mock.calls[0][0].where).toEqual({ id: 2, parentId: camille.profileId });
        expect(prisma.lesson.create.mock.calls[0][0].data).toMatchObject({ studentId: 2, tutorId: 5, courseId: 4, theme: "Les dérivées" });
        expect(prisma.conversation.create).toHaveBeenCalledWith(expect.objectContaining({ data: { tutorId: 5, studentId: 2 } }));
        expect(prisma.message.create.mock.calls[0][0].data).toMatchObject({ conversationId: 9, senderId: 0, isRead: true });
        expect(cookies.set).toHaveBeenCalledWith("flash", expect.stringContaining("Mathématiques"), expect.objectContaining({ path: "/reserve_success", maxAge: 10 }));
    });

    it("la disponibilité cherchée correspond au bon jour de la semaine et à la durée du cours", async () => {
        prisma.studentProfile.findFirst.mockResolvedValue({ id: 2, user: { id: 20 } });
        arrangeReservation();

        await expectRedirect(run(tutorPage, "reserve", actionEvent({ user: camille, fields: { ...RESERVATION, childId: 2 } })), "/reserve_success");

        // 15/06/2099 est un lundi (jour 0) ; 10h00 + 60 min = 660
        expect(prisma.availibility.findFirst.mock.calls[0][0].where).toMatchObject({ tutorId: 5, day: 0, startMin: { lte: 600 }, endMin: { gte: 660 } });
    });

    it("avec deux enfants, Camille doit préciser lequel", async () => {
        prisma.studentProfile.findMany.mockResolvedValue([{ id: 2 }, { id: 8 }]);
        arrangeReservation();

        await expect(run(tutorPage, "reserve", actionEvent({ user: camille, fields: RESERVATION }))).rejects.toMatchObject({ status: 400 });
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });

    it("avec un seul enfant, il est choisi automatiquement", async () => {
        prisma.studentProfile.findMany.mockResolvedValue([{ id: 2 }]);
        prisma.studentProfile.findFirst.mockResolvedValue({ id: 2, user: { id: 20 } });
        arrangeReservation();

        await expectRedirect(run(tutorPage, "reserve", actionEvent({ user: camille, fields: RESERVATION })), "/reserve_success");
        expect(prisma.lesson.create.mock.calls[0][0].data.studentId).toBe(2);
    });

    it("Paul ne peut pas réserver pour l'enfant de Camille", async () => {
        prisma.studentProfile.findFirst.mockResolvedValue(null); // l'enfant n'est pas rattaché au compte de Paul
        arrangeReservation();

        await expect(run(tutorPage, "reserve", actionEvent({ user: paul, fields: { ...RESERVATION, childId: 2 } }))).rejects.toMatchObject({ status: 403 });
        expect(prisma.studentProfile.findFirst.mock.calls[0][0].where).toEqual({ id: 2, parentId: paul.profileId });
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });
});

describe("UC-P3 · Camille consulte le cours de Jules", () => {
    const lesson = {
        course: { id: 4, title: "Maths – Seconde", subject: "Mathématiques", duration: 60, hourlyRate: 30, mode: "EN_LIGNE", level: "LYCEE", bio: "" },
        startDate: new Date("2099-06-15T10:00:00Z"),
        theme: "Les dérivées",
        student: { user: { firstName: "Jules", lastName: "Martin" } },
        tutor: { id: 5, user: { firstName: "Inès", lastName: "Bernard" } }
    };
    const files = [
        { id: 1, originalName: "exercices.pdf", size: 2048, createdAt: new Date(), userId: camille.id, user: { firstName: "Camille" } },
        { id: 2, originalName: "correction.pdf", size: 4096, createdAt: new Date(), userId: PERSONAS.ines.id, user: { firstName: "Inès" } }
    ];

    it("elle voit les informations du cours et distingue ses documents de ceux de la tutrice", async () => {
        arrangeLessonAccess();
        prisma.lesson.findUnique.mockResolvedValue(lesson);
        prisma.attachment.findMany.mockResolvedValue(files);
        prisma.note.findFirst.mockResolvedValue(null);

        const data = await lessonLoad(loadEvent({ user: camille, url: LESSON_URL }) as never) as never as { lesson: { endDate: Date }; files: { mine: boolean; sender: string }[]; notes: unknown };

        expect(data.lesson.endDate.getTime() - new Date("2099-06-15T10:00:00Z").getTime()).toBe(60 * 60_000);
        expect(data.files.map((f) => [f.sender, f.mine])).toEqual([["vous", true], ["Inès", false]]);
        expect(data.notes).toBeNull();
    });

    it("si elle a déjà donné son avis, il est renvoyé à la page", async () => {
        arrangeLessonAccess();
        prisma.lesson.findUnique.mockResolvedValue(lesson);
        prisma.attachment.findMany.mockResolvedValue([]);
        prisma.note.findFirst.mockResolvedValue({ note: 4.5, message: "Très bien" });

        const data = await lessonLoad(loadEvent({ user: camille, url: LESSON_URL }) as never) as never as { notes: unknown };
        expect(data.notes).toEqual({ note: 4.5, message: "Très bien" });
    });

    it("Paul, sans lien avec ce cours, est refusé", async () => {
        arrangeLessonAccess(false);
        await expect(lessonLoad(loadEvent({ user: paul, url: LESSON_URL }) as never)).rejects.toMatchObject({ status: 403 });
    });

    it.each([["sans identifiant", "http://localhost/lesson_details"], ["avec un identifiant invalide", "http://localhost/lesson_details?id=abc"]])("un lien %s donne une erreur 400", async (_label, url) => {
        await expect(lessonLoad(loadEvent({ user: camille, url }) as never)).rejects.toMatchObject({ status: 400 });
    });
});

describe("UC-P4 · Camille dépose un document et donne son avis", () => {
    it("elle envoie un PDF d'exercices sur le cours", async () => {
        arrangeLessonAccess();
        const result = await run(lessonActions, "uploadFile", actionEvent({ user: camille, url: LESSON_URL, fields: { document: [pdf("exercices.pdf")] } }));

        expect(result).toEqual({ action: "upload", success: true });
        expect(prisma.attachment.create.mock.calls[0][0].data).toMatchObject({ originalName: "exercices.pdf", mimeType: "application/pdf", userId: camille.id, lessonId: 3, filename: "stored.enc" });
    });

    it("elle note le cours 4,5/5 avec un commentaire", async () => {
        arrangeLessonAccess();
        prisma.note.findFirst.mockResolvedValue(null);
        prisma.lesson.findUnique.mockResolvedValue({
            tutor: { userId: PERSONAS.ines.id },
            student: { userId: PERSONAS.jules.id, parent: { userId: camille.id } }
        });

        const result = await run(lessonActions, "note", actionEvent({ user: camille, url: LESSON_URL, fields: { rating: "4.5", message: "  Très bien expliqué  " } }));
        expect(result).toEqual({ action: "note", success: true });
        expect(prisma.note.create).toHaveBeenCalledWith({
            data: {
                senderId: camille.id,
                receiverId: PERSONAS.ines.id,
                lessonId: 3,
                note: 4.5,
                message: "Très bien expliqué"
            }
        });
    });

    it("elle ne peut pas noter deux fois le même cours", async () => {
        arrangeLessonAccess();
        prisma.note.findFirst.mockResolvedValue({ id: 1 });

        expectFail(await run(lessonActions, "note", actionEvent({ user: camille, url: LESSON_URL, fields: { rating: "2", message: "" } })), 409);
        expect(prisma.note.create).not.toHaveBeenCalled();
    });

    it.todo("une note hors de l'intervalle 0,5 – 5 (ou par pas autre que 0,5) est refusée : validation à ajouter dans l'action « note »");
});