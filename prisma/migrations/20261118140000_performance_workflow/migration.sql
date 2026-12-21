ALTER TABLE "Appraisal" ADD COLUMN "selfScore" REAL;
ALTER TABLE "Appraisal" ADD COLUMN "supervisorScore" REAL;
ALTER TABLE "Appraisal" ADD COLUMN "agreedScore" REAL;
ALTER TABLE "Appraisal" ADD COLUMN "appraiseeAcknowledgedAt" DATETIME;
ALTER TABLE "Appraisal" ADD COLUMN "appraiseeDisagrees" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Appraisal" ADD COLUMN "appraiseeDisagreement" TEXT;
ALTER TABLE "Appraisal" ADD COLUMN "countersigningOfficer" TEXT;
ALTER TABLE "Appraisal" ADD COLUMN "countersigningComments" TEXT;
ALTER TABLE "Appraisal" ADD COLUMN "countersignedAt" DATETIME;
ALTER TABLE "Appraisal" ADD COLUMN "mpmcModeratedScore" REAL;
ALTER TABLE "Appraisal" ADD COLUMN "mpmcRemarks" TEXT;
ALTER TABLE "Appraisal" ADD COLUMN "mpmcMinuteReference" TEXT;
ALTER TABLE "Appraisal" ADD COLUMN "mpmcMinuteDate" DATETIME;
ALTER TABLE "Appraisal" ADD COLUMN "mpmcFinalAction" TEXT;
ALTER TABLE "Appraisal" ADD COLUMN "cycleClosedAt" DATETIME;

CREATE TABLE "TargetVariation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "employeeId" TEXT NOT NULL,
  "financialYear" TEXT NOT NULL,
  "targetId" TEXT,
  "variationType" TEXT NOT NULL DEFAULT 'amend',
  "originalTarget" TEXT,
  "proposedTarget" TEXT NOT NULL,
  "justification" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SubmittedToHOD',
  "reviewComment" TEXT,
  "reviewedBy" TEXT,
  "reviewedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "TargetVariation_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "TargetVariation_employeeId_financialYear_idx" ON "TargetVariation"("employeeId", "financialYear");
CREATE INDEX "TargetVariation_status_idx" ON "TargetVariation"("status");
