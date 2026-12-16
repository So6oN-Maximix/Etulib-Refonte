/**
 * Cas d'utilisation – ÉLÈVE MAJEUR (Hugo) : réserver un cours, échanger des documents, donner son avis.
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
import { actions as tutorPage } from "../../routes/tutor/+page.server";
import { actions as lessonActions } from "../../routes/lesson_details/+page.server";
import { decryptMessage } from "#lib/server/crypto";
import { saveEncrypted, removeStored } from "#lib/server/uploads";
import { PERSONAS, actionEvent, expectFail, expectRedirect, fakePdf, makeCookies, pdf, png, run } from "./helpers";
import { LESSON_URL, RESERVATION, arrangeLessonAccess, arrangeReservation } from "./fixtures";

const { hugo, ines } = PERSONAS;

beforeEach(() => {
    resetPrismaMock();
    vi.mocked(saveEncrypted).mockClear();
    vi.mocked(removeStored).mockClear();
});

describe("UC-E1 · Hugo réserve un cours", () => {
    it("la séance est créée à son nom et il voit la page de confirmation", async () => {
        arrangeReservation();
        const cookies = makeCookies();

        await expectRedirect(run(tutorPage, "reserve", actionEvent({ user: hugo, fields: RESERVATION, cookies })), "/reserve_success");

        expect(prisma.lesson.create.mock.calls[0][0].data).toMatchObject({ studentId: hugo.profileId, tutorId: 5, courseId: 4, theme: "Les dérivées" });
        const flash = JSON.parse(cookies.set.mock.calls[0][1]);
        expect(flash).toMatchObject({ subject: "Mathématiques", duration: 60, tutor: { firstName: "Inès", lastName: "Bernard" } });
    });

    it("une conversation existante avec la tutrice est réutilisée, et le message système est chiffré", async () => {
        arrangeReservation({ conversationId: 7 });

        await expectRedirect(run(tutorPage, "reserve", actionEvent({ user: hugo, fields: RESERVATION })), "/reserve_success");

        expect(prisma.conversation.create).not.toHaveBeenCalled();
        const message = prisma.message.create.mock.calls[0][0].data;
        expect(message).toMatchObject({ conversationId: 7, senderId: 0 });
        expect(message.body).toMatch(/^v1:/);
        expect(decryptMessage(message.body, 7)).toContain("Mathématiques");
    });

    it("pour un premier cours avec cette tutrice, une conversation est créée", async () => {
        arrangeReservation({ conversationId: null });

        await expectRedirect(run(tutorPage, "reserve", actionEvent({ user: hugo, fields: RESERVATION })), "/reserve_success");
        expect(prisma.conversation.create).toHaveBeenCalledWith(expect.objectContaining({ data: { tutorId: 5, studentId: hugo.profileId } }));
    });

    it("un créneau déjà réservé par quelqu'un d'autre est refusé", async () => {
        arrangeReservation({ slotTaken: true });

        expectFail(await run(tutorPage, "reserve", actionEvent({ user: hugo, fields: RESERVATION })), 400, "Ce cours est déjà réservé à cette heure");
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });

    it("un créneau en dehors des disponibilités de la tutrice est refusé", async () => {
        arrangeReservation({ slotAvailable: false });

        expectFail(await run(tutorPage, "reserve", actionEvent({ user: hugo, fields: RESERVATION })), 400, "Ce créneau n'est plus disponible");
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });

    it("un créneau dans le passé est refusé", async () => {
        arrangeReservation();

        expectFail(await run(tutorPage, "reserve", actionEvent({ user: hugo, fields: { ...RESERVATION, date: "2020-01-06" } })), 400, "Ce créneau est déjà passé");
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });

    it.each([
        ["une heure qui n'est pas un multiple de 30 minutes", { startMin: 610 }],
        ["une date mal formée", { date: "15/06/2099" }]
    ])("%s est refusé(e)", async (_label, override) => {
        arrangeReservation();

        expectFail(await run(tutorPage, "reserve", actionEvent({ user: hugo, fields: { ...RESERVATION, ...override } })), 400, "Créneau invalide");
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });

    it("un cours qui n'existe pas renvoie une erreur 404", async () => {
        arrangeReservation({ course: null });

        expectFail(await run(tutorPage, "reserve", actionEvent({ user: hugo, fields: RESERVATION })), 404, "Cours introuvable.");
    });

    it("un visiteur non connecté ne peut pas réserver", async () => {
        arrangeReservation();

        await expect(run(tutorPage, "reserve", actionEvent({ user: null, fields: RESERVATION }))).rejects.toMatchObject({ status: 401 });
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });

    it("un tuteur ne peut pas réserver de cours", async () => {
        arrangeReservation();

        await expect(run(tutorPage, "reserve", actionEvent({ user: ines, fields: RESERVATION }))).rejects.toMatchObject({ status: 403 });
        expect(prisma.lesson.create).not.toHaveBeenCalled();
    });
});

describe("UC-E2 · Hugo envoie des documents à sa tutrice", () => {
    const upload = (...documents: File[]) => run(lessonActions, "uploadFile", actionEvent({ user: hugo, url: LESSON_URL, fields: { document: documents } }));

    beforeEach(() => arrangeLessonAccess());

    it("il dépose un PDF et une image en une seule fois", async () => {
        const result = await upload(pdf("exercice.pdf"), png("schema.png"));

        expect(result).toEqual({ action: "upload", success: true });
        expect(prisma.attachment.create).toHaveBeenCalledTimes(2);
        expect(prisma.attachment.create.mock.calls.map(([arg]: [{ data: { originalName: string; mimeType: string } }]) => [arg.data.originalName, arg.data.mimeType])).toEqual([["exercice.pdf", "application/pdf"], ["schema.png", "image/png"]]);
        expect(prisma.attachment.create.mock.calls[0][0].data).toMatchObject({ userId: hugo.id, lessonId: 3 });
    });

    it("un exécutable renommé en .pdf est refusé : le contenu est vérifié, pas seulement l'extension", async () => {
        expectFail(await upload(fakePdf("virus.pdf")), 400, /format non accepté/);
        expect(saveEncrypted).not.toHaveBeenCalled();
        expect(prisma.attachment.create).not.toHaveBeenCalled();
    });

    it("un fichier de plus de 10 Mo est refusé", async () => {
        const huge = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "gros.pdf");
        expectFail(await upload(huge), 400, /trop lourd/);
        expect(prisma.attachment.create).not.toHaveBeenCalled();
    });

    it("plus de 10 fichiers à la fois est refusé", async () => {
        expectFail(await upload(...Array.from({ length: 11 }, (_, i) => pdf(`doc${i}.pdf`))), 400, /10 fichiers maximum/);
        expect(prisma.attachment.create).not.toHaveBeenCalled();
    });

    it("un envoi sans fichier est refusé", async () => {
        expectFail(await upload(), 400, "Aucun fichier reçu");
    });

    it("si l'enregistrement en base échoue, le fichier chiffré est supprimé du disque", async () => {
        prisma.attachment.create.mockRejectedValue(new Error("base indisponible"));

        await expect(upload(pdf())).rejects.toThrow("base indisponible");
        expect(removeStored).toHaveBeenCalledWith("stored.enc");
    });
});

describe("UC-E3 · Hugo supprime un document", () => {
    const remove = (id: number | string) => run(lessonActions, "deleteFile", actionEvent({ user: hugo, url: LESSON_URL, fields: { id } }));

    beforeEach(() => arrangeLessonAccess());

    it("il supprime l'un de ses propres documents, en base et sur le disque", async () => {
        prisma.attachment.findFirst.mockResolvedValue({ id: 5, filename: "mon-fichier.enc" });

        expect(await remove(5)).toEqual({ action: "delete", success: true });
        expect(prisma.attachment.findFirst.mock.calls[0][0].where).toEqual({ id: 5, lessonId: 3, userId: hugo.id });
        expect(prisma.attachment.delete).toHaveBeenCalledWith({ where: { id: 5 } });
        expect(removeStored).toHaveBeenCalledWith("mon-fichier.enc");
    });

    it("il ne peut pas supprimer le document déposé par sa tutrice", async () => {
        prisma.attachment.findFirst.mockResolvedValue(null); // la recherche est filtrée sur son identifiant

        expectFail(await remove(6), 404, "Document introuvable");
        expect(prisma.attachment.delete).not.toHaveBeenCalled();
        expect(removeStored).not.toHaveBeenCalled();
    });

    it("un identifiant invalide est refusé", async () => {
        expectFail(await remove("abc"), 400, "Document invalide");
    });
});

describe("UC-E4 · Hugo donne son avis sur le cours", () => {
    it("il publie une note de 5/5 sans commentaire", async () => {
        arrangeLessonAccess();
        prisma.note.findFirst.mockResolvedValue(null);
        prisma.lesson.findUnique.mockResolvedValue({
            tutor: { userId: ines.id },
            student: { userId: hugo.id }
        });

        expect(await run(lessonActions, "note", actionEvent({ user: hugo, url: LESSON_URL, fields: { rating: "5", message: "" } }))).toEqual({ action: "note", success: true });
        expect(prisma.note.create).toHaveBeenCalledWith({
            data: {
                senderId: hugo.id,
                receiverId: ines.id,
                lessonId: 3,
                note: 5,
                message: null
            }
        });
    });

    it("il ne peut pas donner d'avis sur le cours de quelqu'un d'autre", async () => {
        arrangeLessonAccess(false);

        expectFail(await run(lessonActions, "note", actionEvent({ user: hugo, url: LESSON_URL, fields: { rating: "1", message: "" } })), 403);
        expect(prisma.note.create).not.toHaveBeenCalled();
    });
});