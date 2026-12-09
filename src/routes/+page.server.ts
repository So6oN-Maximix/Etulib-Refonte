import type { PageServerLoad } from "./$types";
import { prisma } from "#lib/server/prisma";
import { FORMAT_SUBJECTS } from "#lib/constants.ts";
import { getMinutesUntilNext, sanitizeText } from "#lib/utils.ts";

export const load: PageServerLoad = async () => {
    const [tutorCourses, tutors] = await Promise.all([
        prisma.course.findMany({ select: { subject: true } }),
        prisma.user.findMany({
            where: { role: "TUTOR" },
            select: {
                firstName: true,
                lastName: true,
                tutor: {
                    select: {
                        id: true,
                        dispos: {
                            select: {
                                day: true,
                                startMin: true
                            }
                        },
                        subjects: {
                            select: {
                                subject: true,
                                level: true,
                                hourlyRate: true
                            }
                        }
                    }
                }
            }
        })
    ]);

    const courses: Record<string, number> = {};
    for (const course of tutorCourses) {
        if (!Object.keys(courses).includes(course.subject)) courses[course.subject] = 1;
        else courses[course.subject] += 1;
    }

    const mappedTutors = tutors
        .sort((a, b) => {
            const delayA = getMinutesUntilNext(a.tutor?.dispos ?? []);
            const delayB = getMinutesUntilNext(b.tutor?.dispos ?? []);
            return delayA - delayB;
        })
        .slice(0, 3)
        .map(tutor => {
            const rates = tutor.tutor?.subjects?.map(subject => subject.hourlyRate) ?? [];
            return {
                ...tutor,
                subjects: [...new Set(tutor.tutor?.subjects.map(subject => sanitizeText(subject.subject) in FORMAT_SUBJECTS ? FORMAT_SUBJECTS[sanitizeText(subject.subject) as keyof typeof FORMAT_SUBJECTS] : subject.subject))],
                minRate: Math.min(...rates),
                levels: [...new Set(tutor.tutor?.subjects.map(subject => subject.level))]
            }
        });

    return {
        courses: Object.fromEntries(Object.entries(courses).sort(([a], [b]) => a.localeCompare(b))),
        firstTutors: mappedTutors
    }
};