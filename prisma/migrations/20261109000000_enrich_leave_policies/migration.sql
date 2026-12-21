ALTER TABLE "LeavePolicy" ADD COLUMN "internMaxCarryover" INTEGER;
ALTER TABLE "LeavePolicy" ADD COLUMN "caseBased" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "LeavePolicy" ADD COLUMN "daysMode" TEXT;
