ALTER TABLE "TrainingRecord" ADD COLUMN "trainingRequestId" TEXT;
ALTER TABLE "TrainingRecord" ADD COLUMN "reportFileUrl" TEXT;
ALTER TABLE "TrainingRecord" ADD COLUMN "reportUploadDate" DATETIME;
ALTER TABLE "TrainingRecord" ADD COLUMN "completionReportStatus" TEXT NOT NULL DEFAULT 'Not submitted';
CREATE UNIQUE INDEX "TrainingRecord_trainingRequestId_key" ON "TrainingRecord"("trainingRequestId");
