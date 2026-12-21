ALTER TABLE "Employee" ADD COLUMN "payrollNumber" TEXT;
CREATE UNIQUE INDEX "Employee_payrollNumber_key" ON "Employee"("payrollNumber");
