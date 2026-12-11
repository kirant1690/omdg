-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('TEXT', 'VOICE');

-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('SUBMITTED', 'PROCESSING', 'ANSWERED');

-- CreateTable
CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "QuestionType" NOT NULL,
    "text" VARCHAR(500),
    "audioPath" TEXT,
    "durationSeconds" INTEGER,
    "status" "QuestionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Question_userId_createdAt_idx" ON "Question"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Question_status_idx" ON "Question"("status");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
