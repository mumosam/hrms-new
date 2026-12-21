ALTER TABLE "DepartmentTarget" ADD COLUMN "parentId" TEXT;

CREATE TABLE "PerformanceSignoff" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "financialYear" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "appraiseeSignature" TEXT,
    "appraiseeSignedAt" DATETIME,
    "appraiseeComment" TEXT,
    "supervisorSignature" TEXT,
    "supervisorSignedAt" DATETIME,
    "supervisorComment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PerformanceSignoff_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "PerformanceSignoff_employeeId_financialYear_document_key" ON "PerformanceSignoff"("employeeId", "financialYear", "document");
CREATE INDEX "PerformanceSignoff_employeeId_idx" ON "PerformanceSignoff"("employeeId");
