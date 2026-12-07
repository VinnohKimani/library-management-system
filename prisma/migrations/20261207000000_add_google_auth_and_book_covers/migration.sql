-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "googleId" TEXT,
ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;

-- AlterTable
ALTER TABLE "Book" ADD COLUMN IF NOT EXISTS "coverUrl" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_googleId_key" ON "User"("googleId");
