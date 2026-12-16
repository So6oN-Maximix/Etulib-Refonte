/*
  Warnings:

  - You are about to drop the column `rating` on the `Lesson` table. All the data in the column will be lost.
  - You are about to drop the column `review` on the `Lesson` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `Note` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[lessonId,senderId]` on the table `Note` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `receiverId` to the `Note` table without a default value. This is not possible if the table is not empty.
  - Added the required column `senderId` to the `Note` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Note" DROP CONSTRAINT "Note_userId_fkey";

-- DropIndex
DROP INDEX "Note_lessonId_userId_key";

-- AlterTable
ALTER TABLE "Lesson" DROP COLUMN "rating",
DROP COLUMN "review";

-- AlterTable
ALTER TABLE "Note" DROP COLUMN "userId",
ADD COLUMN     "receiverId" INTEGER NOT NULL,
ADD COLUMN     "senderId" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Note_lessonId_senderId_key" ON "Note"("lessonId", "senderId");

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
