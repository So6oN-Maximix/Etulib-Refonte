/**
 * Cas d'utilisation – VISITEUR : créer un compte (parent, élève majeur, tuteur) et se connecter.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";

vi.mock("#lib/server/prisma", async () => ({ prisma: (await import("./prismaMock.ts")).prismaMock }));

import { prismaMock as prisma, resetPrismaMock } from "./prismaMock.ts";
import { actions as signup } from "../../routes/signup/+page.server.ts";
import { actions as login } from "../../routes/login/+page.server.ts";
import { actionEvent, expectFail, expectRedirect, makeCookies, run } from "./helpers.ts";

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const yearsAgo = (years: number) => new Date(Date.now() - years * 365.25 * 24 * 3600 * 1000).toISOString().slice(0, 10);

beforeEach(() => {
    resetPrismaMock();
    prisma.user.create.mockResolvedValue({ id: 77 });
    prisma.session.create.mockResolvedValue({});
});

describe("UC-V1 · Créer un compte", () => {
    const base = { firstName: "Camille", lastName: "Martin", email: "  Camille.Martin@Example.fr ", password: "motdepasse123" };

    it("Camille crée un compte parent, est connectée et arrive sur son espace", async () => {
        const cookies = makeCookies();
        await expectRedirect(signup.default(actionEvent({ fields: { ...base, role: "parent" }, cookies }) as never), "/parent_profile");

        const { data } = prisma.user.create.mock.calls[0][0];
        expect(data).toMatchObject({ email: "camille.martin@example.fr", firstName: "Camille", lastName: "Martin", role: "PARENT", parent: { create: {} } });

        const session = prisma.session.create.mock.calls[0][0].data;
        expect(session.userId).toBe(77);
        expect(session.id).toMatch(/^[0-9a-f]{64}$/);
        expect(session.expiresAt.getTime() - Date.now()).toBeGreaterThan(SEVEN_DAYS - 5000);
        expect(cookies.set).toHaveBeenCalledWith("session", session.id, expect.objectContaining({ httpOnly: true, sameSite: "lax", maxAge: 604800 }));
    });

    it("son mot de passe n'est jamais stocké en clair", async () => {
        await expectRedirect(signup.default(actionEvent({ fields: { ...base, role: "parent" } }) as never), "/parent_profile");

        const { passwordHash } = prisma.user.create.mock.calls[0][0].data;
        expect(passwordHash).not.toBe("motdepasse123");
        expect(passwordHash).toMatch(/^\$2[aby]\$12\$/);
        expect(await bcrypt.compare("motdepasse123", passwordHash)).toBe(true);
    });

    it("Inès s'inscrit comme tutrice et arrive sur son espace tuteur", async () => {
        await expectRedirect(signup.default(actionEvent({ fields: { ...base, role: "tutor", firstName: "Inès", lastName: "Bernard" } }) as never), "/tutor_profile");
        expect(prisma.user.create.mock.calls[0][0].data).toMatchObject({ role: "TUTOR", tutor: { create: {} } });
    });

    it("Hugo, 25 ans, crée seul son compte élève", async () => {
        await expectRedirect(signup.default(actionEvent({ fields: { ...base, role: "student", birthDate: yearsAgo(25) } }) as never), "/student_profile");

        const data = prisma.user.create.mock.calls[0][0].data;
        expect(data.role).toBe("STUDENT");
        expect(data.student.create.birthDate).toBeInstanceOf(Date);
    });
});

describe("UC-V2 · Un mineur ne peut pas créer de compte élève seul", () => {
    it("un jeune de 12 ans est invité à passer par un compte parent", async () => {
        const result = await signup.default(actionEvent({ fields: { role: "student", firstName: "Jules", lastName: "Martin", email: "jules@example.fr", password: "motdepasse123", birthDate: yearsAgo(12) } }) as never);

        expectFail(result, 400, /majeur/);
        expect(prisma.user.create).not.toHaveBeenCalled();
        expect(prisma.session.create).not.toHaveBeenCalled();
    });
});

describe("UC-V3 · Un formulaire d'inscription invalide est refusé", () => {
    const valid = { role: "parent", firstName: "Camille", lastName: "Martin", email: "camille@example.fr", password: "motdepasse123" };

    it.each([
        ["rôle inconnu (tentative de se déclarer administrateur)", { role: "admin" }, "Rôle invalide"],
        ["prénom manquant", { firstName: "  " }, "Prénom et nom obligatoires"],
        ["nom manquant", { lastName: "" }, "Prénom et nom obligatoires"],
        ["adresse e-mail invalide", { email: "pas-un-email" }, "Adresse e-mail invalide"],
        ["mot de passe trop court (7 caractères)", { password: "1234567" }, "Le mot de passe doit faire au moins 8 caractères"],
        ["mot de passe trop long (plus de 72 octets)", { password: "a".repeat(73) }, "Le mot de passe est trop long (72 caractères max)"],
        ["élève sans date de naissance", { role: "student", birthDate: "" }, "Date de naissance invalide."]
    ])("%s", async (_label, override, message) => {
        const result = await signup.default(actionEvent({ fields: { ...valid, ...override } }) as never);

        expectFail(result, 400, message);
        expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it("le formulaire est renvoyé pré-rempli, sans le mot de passe", async () => {
        const result = await run(signup, "default", actionEvent({ fields: { ...valid, email: "pas-un-email" } }));
        expect(result.data.values).toMatchObject({ firstName: "Camille", email: "pas-un-email" });
    });
});

describe("UC-V4 · Adresse e-mail déjà utilisée", () => {
    const fields = { role: "parent", firstName: "Camille", lastName: "Martin", email: "camille@example.fr", password: "motdepasse123" };

    it("l'inscription est refusée avec un message clair, sans ouvrir de session", async () => {
        prisma.user.create.mockRejectedValue({ code: "P2002" });
        const cookies = makeCookies();

        expectFail(await signup.default(actionEvent({ fields, cookies }) as never), 400, "Un compte existe déjà avec cet e-mail.");
        expect(prisma.session.create).not.toHaveBeenCalled();
        expect(cookies.set).not.toHaveBeenCalled();
    });

    it("une panne de base de données n'est pas masquée", async () => {
        prisma.user.create.mockRejectedValue(new Error("base indisponible"));
        await expect(signup.default(actionEvent({ fields }) as never)).rejects.toThrow("base indisponible");
    });
});

describe("UC-V5 · Se connecter", () => {
    const passwordHash = bcrypt.hashSync("motdepasse123", 4);

    it.each([
        ["PARENT", "/parent_profile"],
        ["STUDENT", "/student_profile"],
        ["TUTOR", "/tutor_profile"]
    ])("un %s connecté arrive sur %s", async (role, destination) => {
        prisma.user.findUnique.mockResolvedValue({ id: 10, role, passwordHash });
        const cookies = makeCookies();

        await expectRedirect(login.default(actionEvent({ fields: { email: "  Camille.Martin@Example.fr ", password: "motdepasse123" }, cookies }) as never), destination);

        expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: "camille.martin@example.fr" } });
        expect(prisma.session.create.mock.calls[0][0].data.userId).toBe(10);
        expect(cookies.set).toHaveBeenCalledWith("session", expect.stringMatching(/^[0-9a-f]{64}$/), expect.objectContaining({ httpOnly: true, sameSite: "lax" }));
    });

    it("un mauvais mot de passe est refusé, sans session ni cookie", async () => {
        prisma.user.findUnique.mockResolvedValue({ id: 10, role: "PARENT", passwordHash });
        const cookies = makeCookies();

        expectFail(await login.default(actionEvent({ fields: { email: "camille@example.fr", password: "mauvais-mot-de-passe" }, cookies }) as never), 400, "Utilisateur ou mot de passe incorrect");
        expect(prisma.session.create).not.toHaveBeenCalled();
        expect(cookies.set).not.toHaveBeenCalled();
    });

    it("un compte inconnu reçoit exactement le même message (on ne révèle pas quels comptes existent)", async () => {
        prisma.user.findUnique.mockResolvedValue(null);
        const unknown = await run(login, "default", actionEvent({ fields: { email: "inconnu@example.fr", password: "motdepasse123" } }));

        prisma.user.findUnique.mockResolvedValue({ id: 10, role: "PARENT", passwordHash });
        const wrongPassword = await run(login, "default", actionEvent({ fields: { email: "camille@example.fr", password: "faux-mot-de-passe" } }));

        expectFail(unknown, 400, "Utilisateur ou mot de passe incorrect");
        expect(unknown.data).toEqual(wrongPassword.data);
    });

    it.each([
        ["e-mail vide", { email: "", password: "motdepasse123" }],
        ["mot de passe vide", { email: "camille@example.fr", password: "" }]
    ])("%s : champs invalides, la base n'est pas interrogée", async (_label, fields) => {
        expectFail(await login.default(actionEvent({ fields }) as never), 400, "Champs invalides");
        expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });
});