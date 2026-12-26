-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "StudentNotificationType" ADD VALUE 'DISCOVERY_MATCH';
ALTER TYPE "StudentNotificationType" ADD VALUE 'SAVED_CHANGE';

-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "feePreference" TEXT;

-- AlterTable
ALTER TABLE "StudentNotificationPreference" ADD COLUMN     "deadlineDays" INTEGER[] DEFAULT ARRAY[14, 7, 3, 1]::INTEGER[],
ADD COLUMN     "discoveryAlertsEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "savedChangesEnabled" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "DiscoverVisit" (
    "day" DATE NOT NULL,
    "visitor" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "referral" TEXT,
    "variant" TEXT NOT NULL,

    CONSTRAINT "DiscoverVisit_pkey" PRIMARY KEY ("day","visitor","event")
);

-- CreateTable
CREATE TABLE "DiscoverRun" (
    "id" TEXT NOT NULL,
    "started" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "summary" JSONB NOT NULL,

    CONSTRAINT "DiscoverRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscoverRevision" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" TEXT NOT NULL,
    "before" JSONB NOT NULL,
    "after" JSONB NOT NULL,

    CONSTRAINT "DiscoverRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscoverSource" (
    "url" TEXT NOT NULL,
    "digest" TEXT,
    "checked" TIMESTAMP(3),
    "due" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "successes" INTEGER NOT NULL DEFAULT 0,
    "state" TEXT NOT NULL DEFAULT 'Review',
    "details" JSONB,

    CONSTRAINT "DiscoverSource_pkey" PRIMARY KEY ("url")
);

-- CreateIndex
CREATE INDEX "DiscoverVisit_visitor_day_idx" ON "DiscoverVisit"("visitor", "day");

-- CreateIndex
CREATE INDEX "DiscoverRun_started_idx" ON "DiscoverRun"("started");

-- CreateIndex
CREATE INDEX "DiscoverRevision_opportunityId_created_idx" ON "DiscoverRevision"("opportunityId", "created");

-- CreateIndex
CREATE INDEX "DiscoverSource_due_idx" ON "DiscoverSource"("due");

-- CreateIndex
CREATE INDEX "Opportunity_visibility_status_verificationStatus_nextVerifi_idx" ON "Opportunity"("visibility", "status", "verificationStatus", "nextVerificationAt");

ALTER TABLE "DiscoverVisit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DiscoverRun" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DiscoverRevision" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DiscoverSource" ENABLE ROW LEVEL SECURITY;
