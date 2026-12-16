import { prismaMock as prisma } from "./prismaMock";

/** Un cours de maths d'une heure, donné par la tutrice Inès (profil tuteur n°5), réservable un lundi. */
export const COURSE = { id: 4, tutorId: 5, duration: 60, subject: "Mathématiques" };
export const RESERVATION = { courseId: 4, date: "2099-06-15", startMin: 600, theme: "Les dérivées" }; // 15/06/2099 = lundi, 10h00

/** Programme la base pour qu'une réservation réussisse ; chaque option permet de provoquer un échec. */
export function arrangeReservation({ slotAvailable = true, slotTaken = false, conversationId = null as number | null, course = COURSE as typeof COURSE | null } = {}) {
    prisma.course.findUnique.mockResolvedValue(course);
    prisma.availibility.findFirst.mockResolvedValue(slotAvailable ? { id: 1 } : null);
    prisma.lesson.findFirst.mockResolvedValue(slotTaken ? { id: 99 } : null);
    prisma.lesson.create.mockResolvedValue({ id: 12 });
    prisma.user.findFirst.mockResolvedValue({ firstName: "Inès", lastName: "Bernard" });
    prisma.conversation.findFirst.mockResolvedValue(conversationId ? { id: conversationId } : null);
    prisma.conversation.create.mockResolvedValue({ id: 9 });
    prisma.message.create.mockResolvedValue({});
}

/** Le cours n°3 : accessible (ou non) à la personne connectée. */
export function arrangeLessonAccess(allowed = true) {
    prisma.lesson.findFirst.mockResolvedValue(allowed ? { id: 3 } : null);
}

export const LESSON_URL = "http://localhost/lesson_details?id=3";