CREATE TABLE "PerformanceArchive" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "formType" TEXT NOT NULL,
    "snapshotJson" TEXT NOT NULL,
    "closedBy" TEXT NOT NULL,
    "archivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PerformanceArchive_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "PerformanceArchive_employeeId_period_key" ON "PerformanceArchive"("employeeId", "period");
CREATE INDEX "PerformanceArchive_employeeId_idx" ON "PerformanceArchive"("employeeId");
CREATE INDEX "PerformanceArchive_period_idx" ON "PerformanceArchive"("period");
CREATE INDEX "PerformanceArchive_archivedAt_idx" ON "PerformanceArchive"("archivedAt");
