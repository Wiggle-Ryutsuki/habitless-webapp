-- CreateTable
CREATE TABLE "mood_entries" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "entryDate" DATE NOT NULL,
    "moodEmoji" VARCHAR(32) NOT NULL,
    "note" VARCHAR(300) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mood_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mood_entries_userId_entryDate_idx" ON "mood_entries"("userId", "entryDate");

-- CreateIndex
CREATE UNIQUE INDEX "mood_entries_userId_entryDate_key" ON "mood_entries"("userId", "entryDate");

-- AddForeignKey
ALTER TABLE "mood_entries" ADD CONSTRAINT "mood_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
