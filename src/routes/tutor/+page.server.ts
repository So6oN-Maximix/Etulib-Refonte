import { error, fail, redirect } from "@sveltejs/kit";
import { prisma } from "#lib/server/prisma";
import type { PageServerLoad, Actions } from "./$types";
import { resolveStudent } from "#lib/server/student.ts";
import { formatDuration } from "#lib/utils.ts";
import { encryptMessage } from "#lib/server/crypto.ts";

export const load: PageServerLoad = async ({ locals, url }) => {
    const idString = url.searchParams.get("id");

    const id = Number(idString);
    if (!idString || Number.isNaN(id)) throw error(400, "Identifiant du professeur manquant ou invalide.");

    const [tutorUserProfile, tutorBio, tutorCourse, tutorExp, getAvailibilities, getTakenLessons, getChildrens, receivedRatings] = await Promise.all([
        prisma.user.findFirst({
            where: { tutor: { id } },
            select: { firstName: true, lastName: true, createdAt: true }
        }),
        prisma.tutorProfile.findUnique({
            where: { id },
            select: { bio: true }
        }),
        prisma.course.findMany({
            where: { tutorId: id },
            select: { id: true, title: true, subject: true, bio: true, level: true, hourlyRate: true, duration: true, mode: true}
        }),
        prisma.experience.findMany({
            where: { tutorId: id },
            select: { id: true, title: true, location: true, startYear: true, endYear: true },
            orderBy: [{ endYear: { sort: "desc", nulls: "first" } }, { startYear: "desc" }]
        }),
        prisma.availibility.findMany({
            where: { tutorId: id },
            select: { id: true, day: true, startMin: true, endMin: true },
            orderBy: [{ day: "asc" }, { startMin: "asc" }]
        }),
        prisma.lesson.findMany({
            where: { tutorId: id },
            select: { id: true, courseId: true, startDate: true},
            orderBy: { startDate: "asc"}
        }),
        locals.user?.role === "PARENT"
            ? prisma.studentProfile.findMany({
                where: { parentId: locals.user.profileId! },
                select: { id: true, user: { select: { firstName: true, lastName: true } } }
            })
            : Promise.resolve([] as { id: number; user: { firstName: string; lastName: string } }[]),
        prisma.note.findMany({
            where: { receiver: { tutor: { id } } },
            select: { note: true }
        })
    ]);

    if (!tutorUserProfile) throw error(400, "Professeur introuvable");
    
    const createdDate = new Date(tutorUserProfile.createdAt);

    return {
        user: { ...tutorUserProfile, creationDate: createdDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) },
        bio: tutorBio ? tutorBio.bio : "",
        courses: tutorCourse,
        subjects: [...new Set(tutorCourse.map(course => course.subject))],
        exp: tutorExp,
        availibilities: getAvailibilities,
        takenLessons: getTakenLessons,
        childrens: getChildrens,
        receivedRatings: receivedRatings.map(rating => rating.note)
    };
};

export const actions: Actions = {
    reserve: async ({ request, locals, cookies }) => {
        const formData = await request.formData();
        const { profileId: studentId } = await resolveStudent(locals, String(formData.get("childId") ?? ""));

        const id = Number(formData.get("courseId") ?? 0);
        const date = String(formData.get("date") ?? "").trim();
        const startMin = Number(formData.get("startMin") ?? 0);
        const theme = String(formData.get("theme") ?? "").trim();
        
        const startDate = (new Date(date));
        startDate.setMinutes(startMin);

        if (startDate < new Date()) return fail(400, { action: "reserve", error: "Ce créneau est déjà passé" });
        if (!Number.isInteger(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(startMin) || startMin % 30 !== 0) return fail(400, { action: "reserve", error: "Créneau invalide" });
        if (id === 0) return fail(400, { action: "reserve", error: "Identifiant du cours invalide"});

        try {
            const course = await prisma.course.findUnique({
                where: { id },
                select: { id: true, tutorId: true, duration: true, subject: true }
            });
            if (!course) return fail(404, { action: "reserve", error: "Cours introuvable." });

            const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
            const available = await prisma.availibility.findFirst({
                where: {
                    tutorId: course.tutorId,
                    day: weekday,
                    startMin: { lte: startMin },
                    endMin: { gte: startMin + course.duration }
                }
            });
            if (!available) return fail(400, { action: "reserve", error: "Ce créneau n'est plus disponible" });

            const taken = await prisma.lesson.findFirst({
                where: {
                    tutorId: course.tutorId,
                    courseId: id,
                    startDate
                }
            });
            if (taken) return fail(400, { action: "reserve", error: "Ce cours est déjà réservé à cette heure" });

            const [ , tutorInfos] = await Promise.all([
                prisma.lesson.create({
                    data: {
                        studentId,
                        tutorId: course.tutorId,
                        courseId: id,
                        startDate,
                        theme
                    }
                }),
                prisma.user.findFirst({
                    where: { tutor: { id: course.tutorId } },
                    select: { firstName: true, lastName: true }
                }),
            ]);

            let getConversation = await prisma.conversation.findFirst({ where: { tutorId: course.tutorId, studentId }, select: { id: true } });
            if (!getConversation) getConversation = await prisma.conversation.create({ data: { tutorId: course.tutorId, studentId }, select: { id: true } });

            const formatStartDate = startDate.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
            const systemMessageText = `Cours de <b>${course.subject}</b> réservé pour le <b>${formatStartDate.charAt(0).toUpperCase() + formatStartDate.slice(1)} à ${formatDuration(startDate.getHours() * 60 + startDate.getMinutes())}</b>`;
            await prisma.message.create({
                data: {
                    conversationId: getConversation.id,
                    senderId: 0,
                    body: encryptMessage(systemMessageText, getConversation.id),
                    isRead: true
                }
            });
            
            cookies.set("flash", JSON.stringify({ tutor: tutorInfos, subject: course.subject, startDate, duration: course.duration }), { path: "/reserve_success", maxAge: 10 });
            redirect(303, "/reserve_success");
        } catch (error) { throw error };
    }
};