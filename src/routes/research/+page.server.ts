import type { PageServerLoad } from "./$types";
import { prisma } from "#lib/server/prisma";
import { Level, Mode } from "@prisma/client";
import { searchSubjects } from "#lib/autocomplete";
import { getNextAvailableSlot } from "#lib/utils";
import { getNearbyCityCodes } from "#lib/server/geo";

const PAGE_SIZE = 10;
const ALLOWED_RADIUS = new Set([0, 5, 10, 20, 50]);

export const load: PageServerLoad = async ({ url, locals }) => {
    const course = (url.searchParams.get("course") ?? "").trim().slice(0, 100);
    const location = (url.searchParams.get("location") ?? "").trim().slice(0, 10);
    const cityName = (url.searchParams.get("cityName") ?? "").trim().slice(0, 100);
    const rawRadius = Number(url.searchParams.get("radius"));
    const radius = ALLOWED_RADIUS.has(rawRadius) ? rawRadius : 10;
    const validLevels = Object.values(Level) as string[];
    const levels = url.searchParams.getAll("levels").filter((l): l is Level => validLevels.includes(l));
    const courseType = (url.searchParams.get("courseType") ?? "TOUS").trim().slice(0, 100);
    const maxPrice = Number(url.searchParams.get("maxPrice") ?? "40");
    const sort = url.searchParams.get("sort") ?? "price_asc";

    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);

    let cityFilter = {};
    if (location) {
        const cityCodes = await getNearbyCityCodes(location, radius);
        cityFilter = { city: { in: cityCodes } };
    }

    const profiles = await prisma.tutorProfile.findMany({
        where: cityFilter,
        select: { id: true, userId: true, bio: true }
    });

    let subjectFilter = {};
    if (course) {
        const knownSubjects = (await searchSubjects(course)).map(s => s.label);
        subjectFilter = {
            OR: [{ subject: { contains: course, mode: "insensitive" as const } }, { subject: { in: knownSubjects } }]
        };
    }
    const courses = await prisma.course.findMany({
        where: {
            tutorId: { in: profiles.map(p => p.id) },
            ...(levels.length > 0 ? { level: { in: levels } } : {}),
            ...(courseType !== "TOUS" ? { mode: { in: ["TOUS" as Mode, courseType as Mode] } } : {}),
            hourlyRate: { lte: maxPrice },
            ...subjectFilter
        },
        select: { tutorId: true, subject: true, hourlyRate: true, duration: true, mode: true }
    });

    const coursesByTutor = new Map<number, typeof courses>();
    for (const c of courses) coursesByTutor.set(c.tutorId, [...(coursesByTutor.get(c.tutorId) ?? []), c]);
    const matching = profiles.filter(p => coursesByTutor.has(p.id));

    const users = await prisma.user.findMany({
        where: { id: { in: matching.map(p => p.userId) } },
        select: { id: true, firstName: true, lastName: true }
    });
    const userById = new Map(users.map(u => [u.id, u]));

    const tutorIds = matching.map(p => p.id);
    const [allDispos, upcomingLessons] = await Promise.all([
        prisma.availibility.findMany({
            where: { tutorId: { in: tutorIds } },
            select: { tutorId: true, day: true, startMin: true, endMin: true }
        }),
        prisma.lesson.findMany({
            where: {
                tutorId: { in: tutorIds },
                startDate: { gte: new Date() }
            },
            select: {
                tutorId: true,
                startDate: true,
                course: { select: { duration: true } }
            }
        })
    ]);

    // Groupement par tuteur
    const disposByTutor = new Map<number, typeof allDispos>();
    for (const d of allDispos) disposByTutor.set(d.tutorId, [...(disposByTutor.get(d.tutorId) ?? []), d]);

    const lessonsByTutor = new Map<number, typeof upcomingLessons>();
    for (const l of upcomingLessons) lessonsByTutor.set(l.tutorId, [...(lessonsByTutor.get(l.tutorId) ?? []), l]);

    const ratings = await prisma.note.findMany({
        where: { receiver: { tutor: { id: { in: matching.map(t => t.id) } } } },
        select: { note: true, receiver: { select: { tutor: { select: { id: true } } } } }
    });
    const notesByTutor = new Map<number, number[]>();
    for (const r of ratings) {
        const tutorId = r.receiver.tutor?.id;
        if (tutorId != null) notesByTutor.set(tutorId, [...(notesByTutor.get(tutorId) ?? []), r.note]);
    }

    const allTutors = matching
        .flatMap(p => {
            const user = userById.get(p.userId);
            const tutorCourses = coursesByTutor.get(p.id);
            if (!user || !tutorCourses) return [];

            const modes = new Set<string>();
            for (const c of tutorCourses) {
                if (c.mode === "TOUS") { modes.add("EN_LIGNE"); modes.add("DOMICILE"); }
                else modes.add(c.mode);
            }

            const tutorDispos = disposByTutor.get(p.id) ?? [];
            const tutorLessons = lessonsByTutor.get(p.id) ?? [];
            const minCourseDuration = Math.min(...tutorCourses.map(c => c.duration));
            const nextAvailability = getNextAvailableSlot(tutorDispos, tutorLessons, minCourseDuration);

            return [{
                id: p.id,
                firstName: user.firstName,
                lastName: user.lastName,
                bio: p.bio ?? "",
                subjects: [...new Set(tutorCourses.map(c => c.subject))],
                modes: [...modes],
                courseCount: tutorCourses.length,
                minRate: Math.min(...tutorCourses.map(c => Number(c.hourlyRate))),
                nextAvailability
            }];
        })
        .map(t => {
            const tutorNotes = notesByTutor.get(t.id) ?? [];
            const count = tutorNotes.length;
            const average = count > 0
                ? Number((tutorNotes.reduce((sum, n) => sum + n, 0) / count).toFixed(1))
                : null;

            return {
                ...t,
                rating: average,
                reviewCount: count
            }
        })
        .sort((a, b) => {
            if (sort === "availabilities") {
                const dateA = a.nextAvailability?.timestamp ?? Infinity;
                const dateB =  b.nextAvailability?.timestamp ?? Infinity;
                if (dateA !== dateB) return dateA - dateB;
                return (
                    a.firstName.localeCompare(b.firstName) ||
                    a.lastName.localeCompare(b.lastName)
                );
            }
            if (sort === "best_rating") {
                const rateA = a.rating ?? 0;
                const rateB = b.rating ?? 0;
                return rateB - rateA;
            }
            return a.minRate - b.minRate;
        });
    
    const total = allTutors.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);

    const start = (currentPage - 1) * PAGE_SIZE;
    const tutors = allTutors.slice(start, start + PAGE_SIZE);

    return {
        query: { course, location, cityName, radius: String(radius), levels, courseType, sort },
        total: matching.length,
        tutors,
        pagination: {
            currentPage,
            totalPages
        },
        user: { ...locals.user }
    };
};