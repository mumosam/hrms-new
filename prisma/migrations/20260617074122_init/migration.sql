-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "employeeId" TEXT,
    "dept" TEXT,
    "position" TEXT,
    "avatar" TEXT,
    "gender" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING_ACTIVATION',
    "activationToken" TEXT,
    "tokenExpiry" DATETIME,
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "emailVerifiedAt" DATETIME,
    "isFirstLogin" BOOLEAN NOT NULL DEFAULT true,
    "isIntern" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "passwordResetToken" TEXT,
    "passwordResetExpires" DATETIME,
    "loginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" DATETIME,
    "lastLoginAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeNumber" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "nationalId" TEXT,
    "kraPin" TEXT,
    "dob" DATETIME,
    "gender" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL DEFAULT 'Permanent',
    "dept" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "grade" TEXT,
    "joinDate" DATETIME NOT NULL,
    "contractEndDate" DATETIME,
    "salary" REAL,
    "bankName" TEXT,
    "bankAccount" TEXT,
    "nhifNo" TEXT,
    "nssfNo" TEXT,
    "supervisorId" TEXT,
    "isIntern" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "postalAddress" TEXT,
    "institution" TEXT,
    "course" TEXT,
    "yearOfStudy" TEXT,
    "attachmentStartDate" DATETIME,
    "attachmentEndDate" DATETIME,
    "directSupervisor" TEXT,
    "emergencyContactName" TEXT,
    "emergencyPhone" TEXT,
    "bloodGroup" TEXT,
    "physicalAddress" TEXT,
    "address" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "LeavePolicy" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "entitlement" INTEGER NOT NULL,
    "internEntitlement" INTEGER NOT NULL,
    "accrualRate" REAL NOT NULL,
    "maxCarryover" INTEGER NOT NULL DEFAULT 0,
    "unpaidAllowed" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "requiresDocument" BOOLEAN NOT NULL DEFAULT false,
    "requiresReason" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "LeaveBalance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "fiscalYear" TEXT NOT NULL,
    "entitlement" INTEGER NOT NULL,
    "taken" INTEGER NOT NULL DEFAULT 0,
    "remaining" INTEGER NOT NULL,
    "carryover" INTEGER NOT NULL DEFAULT 0,
    "expiryDate" DATETIME,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "LeaveRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "employeeType" TEXT NOT NULL,
    "gender" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "days" INTEGER NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "submittedOn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dutyDelegate" TEXT,
    "hasDocument" BOOLEAN NOT NULL DEFAULT false,
    "hodApprovedBy" TEXT,
    "hodApprovedOn" DATETIME,
    "hosApprovedBy" TEXT,
    "hosApprovedOn" DATETIME,
    "hosComment" TEXT,
    "approvedBy" TEXT,
    "approvedOn" DATETIME,
    "rejectionReason" TEXT,
    "rejectedBy" TEXT,
    "rejectedStage" TEXT,
    "reviewRequested" BOOLEAN NOT NULL DEFAULT false,
    "reviewComment" TEXT,
    "reviewNewStart" DATETIME,
    "reviewNewEnd" DATETIME,
    "reviewBy" TEXT,
    "reviewDate" DATETIME,
    "hosDigitalSignatureId" TEXT,
    "hrNotifiedAt" DATETIME,
    "hrCommentSeenAt" DATETIME,
    "computationDownloadedByHR" BOOLEAN NOT NULL DEFAULT false,
    "computationDownloadedByEmployee" BOOLEAN NOT NULL DEFAULT false,
    "computationDownloadedByHOD" BOOLEAN NOT NULL DEFAULT false,
    "computationAvailableAt" DATETIME,
    "calendarHighlightedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "LeaveComputationDownload" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leaveRequestId" TEXT NOT NULL,
    "downloadedBy" TEXT NOT NULL,
    "downloaderRole" TEXT NOT NULL,
    "downloadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "format" TEXT NOT NULL DEFAULT 'PDF',
    "ipAddress" TEXT
);

-- CreateTable
CREATE TABLE "TrainingProgram" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "trainer" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'Physical',
    "cost" REAL NOT NULL,
    "capacity" INTEGER NOT NULL,
    "enrolled" INTEGER NOT NULL DEFAULT 0,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Upcoming',
    "venue" TEXT,
    "description" TEXT,
    "objectives" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "TrainingEnrollment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "programId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "enrolledDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completionStatus" TEXT NOT NULL DEFAULT 'Enrolled',
    "completionDate" DATETIME,
    "score" INTEGER
);

-- CreateTable
CREATE TABLE "TrainingRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "employeeEmail" TEXT,
    "courseRequested" TEXT NOT NULL,
    "trainingProvider" TEXT NOT NULL,
    "trainingMode" TEXT NOT NULL DEFAULT 'Physical',
    "regNo" TEXT,
    "estimatedCost" REAL NOT NULL,
    "proformaInvoice" TEXT,
    "admissionLetter" TEXT,
    "preferredStartDate" DATETIME NOT NULL,
    "preferredEndDate" DATETIME NOT NULL,
    "justification" TEXT NOT NULL,
    "expectedOutcomes" TEXT,
    "previousTraining" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "currentStage" TEXT NOT NULL DEFAULT 'HOD',
    "dateSubmitted" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hrApprovedBy" TEXT,
    "hrApprovedOn" DATETIME,
    "hosApprovedBy" TEXT,
    "hosApprovedOn" DATETIME,
    "hosDigitalSignatureId" TEXT,
    "hosComment" TEXT,
    "financeApprovedBy" TEXT,
    "financeApprovedOn" DATETIME,
    "rejectReason" TEXT,
    "rejectedBy" TEXT,
    "rejectedStage" TEXT,
    "assignedProgramId" TEXT,
    "computationDownloadedByHR" BOOLEAN NOT NULL DEFAULT false,
    "computationDownloadedByEmployee" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "TrainingRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "courseName" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "completionDate" DATETIME NOT NULL,
    "certStatus" TEXT NOT NULL DEFAULT 'Missing',
    "certUploadDate" DATETIME,
    "certFileUrl" TEXT,
    "expiryDate" DATETIME,
    "daysToExpiry" INTEGER,
    "hoursAwarded" INTEGER NOT NULL DEFAULT 0,
    "cost" REAL NOT NULL DEFAULT 0,
    "daysSinceCompletion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "TrainingEvaluation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "programId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "evalDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "l1Rating" INTEGER NOT NULL,
    "l1Feedback" TEXT,
    "l2PreScore" INTEGER NOT NULL DEFAULT 0,
    "l2PostScore" INTEGER NOT NULL DEFAULT 0,
    "l2CertUploaded" BOOLEAN NOT NULL DEFAULT false,
    "l2Status" TEXT NOT NULL,
    "l3Status" TEXT NOT NULL DEFAULT 'Pending',
    "l3AssessmentDate" DATETIME,
    "l3ManagerRating" INTEGER,
    "l3Application" INTEGER,
    "l3Confidence" INTEGER,
    "l3LessSupervision" INTEGER,
    "l3SharesLearning" INTEGER,
    "l3Notes" TEXT,
    "l4KPI" TEXT,
    "l4Before" TEXT,
    "l4After" TEXT,
    "l4Improvement" TEXT,
    "l4ROI" TEXT,
    "l4MetricsImproved" BOOLEAN NOT NULL DEFAULT false,
    "l4Notes" TEXT,
    "completedDate" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "WorkPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "dueDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Not Started',
    "quarter" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "linkedTargetId" TEXT,
    "tasks" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WorkPlanTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workPlanId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "expectedOutput" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "remarks" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Not Started',
    "weeklyProgress" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "QuarterlyTarget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "quarter" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "target" TEXT NOT NULL,
    "kpiMeasurement" TEXT,
    "expectedOutcome" TEXT,
    "completionTimeline" TEXT,
    "weight" INTEGER NOT NULL DEFAULT 0,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Not Started',
    "score" INTEGER,
    "linkedWorkPlanId" TEXT,
    "linkedDeptTargetId" TEXT,
    "supervisorComments" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "KPI" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "targetValue" TEXT NOT NULL,
    "currentValue" TEXT,
    "measurementMethod" TEXT,
    "frequency" TEXT NOT NULL DEFAULT 'Quarterly',
    "performanceScore" INTEGER NOT NULL DEFAULT 0,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "targetDeadline" DATETIME,
    "linkedWorkPlanId" TEXT,
    "linkedGoalId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "IndividualPerformanceIndicator" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workPlanId" TEXT NOT NULL,
    "workPlanTaskId" TEXT,
    "employeeId" TEXT NOT NULL,
    "indicatorName" TEXT NOT NULL,
    "indicator" TEXT NOT NULL,
    "baseline" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "current" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "measurementCriteria" TEXT,
    "expectedPerformance" TEXT,
    "ratingScale" TEXT,
    "supervisorRating" INTEGER,
    "supervisorComment" TEXT,
    "taskTitle" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Appraisal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PendingSelfAssessment',
    "overallRating" REAL,
    "overallScore" INTEGER,
    "grade" TEXT,
    "supervisor" TEXT,
    "submittedDate" DATETIME,
    "hodApprovedDate" DATETIME,
    "hodComments" TEXT,
    "selfAssessmentComments" TEXT,
    "pipStatus" TEXT NOT NULL DEFAULT 'None',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "GoalRating" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "appraisalId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "goalType" TEXT NOT NULL,
    "selfRating" INTEGER NOT NULL,
    "selfComment" TEXT,
    "hodRating" INTEGER,
    "hodComment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PerformanceImprovementPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "triggerRating" REAL NOT NULL,
    "appraisalPeriod" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "duration" TEXT NOT NULL,
    "improvementAreas" TEXT NOT NULL DEFAULT '[]',
    "actionPlan" TEXT NOT NULL,
    "successMetrics" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "supervisor" TEXT,
    "aiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PIPCheckIn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pipId" TEXT NOT NULL,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "author" TEXT NOT NULL,
    "progress" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PIPInitiation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pipId" TEXT NOT NULL,
    "initiatedByRole" TEXT NOT NULL,
    "initiatedById" TEXT,
    "aiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "triggerType" TEXT,
    "triggerDetails" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PerformanceComment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "itemTitle" TEXT NOT NULL,
    "commentBy" TEXT NOT NULL,
    "commentById" TEXT,
    "commentByRole" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PerformanceVisibility" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "viewerRole" TEXT NOT NULL,
    "viewerId" TEXT,
    "canViewWorkPlans" BOOLEAN NOT NULL DEFAULT true,
    "canViewKPIs" BOOLEAN NOT NULL DEFAULT true,
    "canViewIPIs" BOOLEAN NOT NULL DEFAULT true,
    "canViewQuarterlyTargets" BOOLEAN NOT NULL DEFAULT true,
    "canViewPIPs" BOOLEAN NOT NULL DEFAULT true,
    "canAddComments" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PayrollRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "basicSalary" REAL NOT NULL,
    "houseAllowance" REAL NOT NULL DEFAULT 0,
    "transportAllowance" REAL NOT NULL DEFAULT 0,
    "otherAllowances" REAL NOT NULL DEFAULT 0,
    "grossPay" REAL NOT NULL,
    "paye" REAL NOT NULL DEFAULT 0,
    "nhif" REAL NOT NULL DEFAULT 0,
    "nssf" REAL NOT NULL DEFAULT 0,
    "otherDeductions" REAL NOT NULL DEFAULT 0,
    "netPay" REAL NOT NULL,
    "payDate" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "processedBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "RecruitmentRequisition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "position" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL DEFAULT 'Permanent',
    "vacancies" INTEGER NOT NULL DEFAULT 1,
    "justification" TEXT NOT NULL,
    "requiredByDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "requestedBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "approvedOn" DATETIME,
    "jobDescription" TEXT,
    "requirements" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requisitionId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "position" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'New',
    "interviewDate" DATETIME,
    "interviewScore" INTEGER,
    "interviewNotes" TEXT,
    "offerStatus" TEXT,
    "offerDate" DATETIME,
    "cvUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "DisciplinaryCase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "caseNumber" TEXT NOT NULL,
    "employeeId" TEXT,
    "employeeName" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "offenceType" TEXT NOT NULL,
    "offenceDate" DATETIME NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "severity" TEXT NOT NULL DEFAULT 'Minor',
    "investigatingOfficer" TEXT,
    "hearingDate" DATETIME,
    "outcome" TEXT,
    "penalty" TEXT,
    "appealDeadline" DATETIME,
    "closedDate" DATETIME,
    "createdBy" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "TerminationRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "terminationType" TEXT NOT NULL,
    "terminationDate" DATETIME NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "initiatedBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "approvedOn" DATETIME,
    "noticePeriod" INTEGER NOT NULL DEFAULT 0,
    "finalSettlement" REAL,
    "exitInterviewDate" DATETIME,
    "exitInterviewNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CompanyGoal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kra" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "fiscalYear" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "UwezoObjective" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fiscalYear" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "DepartmentTarget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dept" TEXT NOT NULL,
    "fiscalYear" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "description" TEXT,
    "quarter" TEXT,
    "expectedOutcomes" TEXT,
    "deadline" DATETIME,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "measurableObjectives" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "alignedToCompanyGoalId" TEXT,
    "alignedToUwezoObjectiveId" TEXT,
    "hodId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SharedDepartmentTarget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dept" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "quarter" TEXT NOT NULL,
    "expectedOutcomes" TEXT,
    "deadline" DATETIME,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "measurableObjectives" TEXT,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "fiscalYear" TEXT NOT NULL,
    "createdByHodId" TEXT,
    "alignedToOrgGoalId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "hodId" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "userName" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "oldValue" TEXT,
    "newValue" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "alertType" TEXT NOT NULL DEFAULT 'info',
    "read" BOOLEAN NOT NULL DEFAULT false,
    "link" TEXT,
    "relatedEntityType" TEXT,
    "relatedEntityId" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SystemConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedBy" TEXT,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Holiday" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "name" TEXT NOT NULL,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT,
    "title" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "fileSize" INTEGER,
    "category" TEXT NOT NULL,
    "uploadedBy" TEXT NOT NULL,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" TEXT
);

-- CreateTable
CREATE TABLE "GradeScale" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "grade" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "minScore" INTEGER NOT NULL,
    "maxScore" INTEGER NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "HODAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "phone" TEXT,
    "passwordChangedAt" DATETIME,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
    "createdByAdminId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "loginCode" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "DepartmentHODAssignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "departmentId" TEXT NOT NULL,
    "hodUserId" TEXT NOT NULL,
    "assignedBy" TEXT NOT NULL,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT
);

-- CreateTable
CREATE TABLE "PromotionRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "fromRole" TEXT NOT NULL,
    "toRole" TEXT NOT NULL,
    "fromDept" TEXT,
    "toDept" TEXT,
    "effectiveDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorizedBy" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PasswordResetLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "resetBy" TEXT NOT NULL,
    "resetReason" TEXT,
    "ipAddress" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "EmployeePasswordResetRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "employeeId" TEXT NOT NULL,
    "requestedByAdminId" TEXT NOT NULL,
    "reason" TEXT,
    "newPasswordHash" TEXT NOT NULL,
    "mustChangeOnNextLogin" BOOLEAN NOT NULL DEFAULT true,
    "fulfilledAt" DATETIME,
    "ipAddress" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "HROfficeConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT,
    "updatedBy" TEXT,
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "HRStampAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "performedBy" TEXT NOT NULL,
    "ipAddress" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "DigitalSignature" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentType" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "signedBy" TEXT NOT NULL,
    "signerName" TEXT NOT NULL,
    "signerRole" TEXT NOT NULL,
    "signerTitle" TEXT NOT NULL,
    "signedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipAddress" TEXT,
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "revokedAt" DATETIME,
    "revokedBy" TEXT,
    "signatureHash" TEXT,
    "metadata" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_activationToken_key" ON "User"("activationToken");

-- CreateIndex
CREATE UNIQUE INDEX "User_passwordResetToken_key" ON "User"("passwordResetToken");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_dept_idx" ON "User"("dept");

-- CreateIndex
CREATE INDEX "User_isActive_idx" ON "User"("isActive");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE INDEX "User_activationToken_idx" ON "User"("activationToken");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_employeeNumber_key" ON "Employee"("employeeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_nationalId_key" ON "Employee"("nationalId");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_kraPin_key" ON "Employee"("kraPin");

-- CreateIndex
CREATE INDEX "Employee_dept_idx" ON "Employee"("dept");

-- CreateIndex
CREATE INDEX "Employee_employmentType_idx" ON "Employee"("employmentType");

-- CreateIndex
CREATE INDEX "Employee_isActive_idx" ON "Employee"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE INDEX "Session_token_idx" ON "Session"("token");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "LeavePolicy_type_key" ON "LeavePolicy"("type");

-- CreateIndex
CREATE INDEX "LeavePolicy_type_idx" ON "LeavePolicy"("type");

-- CreateIndex
CREATE INDEX "LeaveBalance_employeeId_idx" ON "LeaveBalance"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "LeaveBalance_employeeId_policyId_fiscalYear_key" ON "LeaveBalance"("employeeId", "policyId", "fiscalYear");

-- CreateIndex
CREATE INDEX "LeaveRequest_employeeId_idx" ON "LeaveRequest"("employeeId");

-- CreateIndex
CREATE INDEX "LeaveRequest_status_idx" ON "LeaveRequest"("status");

-- CreateIndex
CREATE INDEX "LeaveComputationDownload_leaveRequestId_idx" ON "LeaveComputationDownload"("leaveRequestId");

-- CreateIndex
CREATE INDEX "TrainingProgram_dept_idx" ON "TrainingProgram"("dept");

-- CreateIndex
CREATE INDEX "TrainingProgram_status_idx" ON "TrainingProgram"("status");

-- CreateIndex
CREATE INDEX "TrainingEnrollment_programId_idx" ON "TrainingEnrollment"("programId");

-- CreateIndex
CREATE INDEX "TrainingEnrollment_employeeId_idx" ON "TrainingEnrollment"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingEnrollment_programId_employeeId_key" ON "TrainingEnrollment"("programId", "employeeId");

-- CreateIndex
CREATE INDEX "TrainingRequest_employeeId_idx" ON "TrainingRequest"("employeeId");

-- CreateIndex
CREATE INDEX "TrainingRequest_status_idx" ON "TrainingRequest"("status");

-- CreateIndex
CREATE INDEX "TrainingRecord_employeeId_idx" ON "TrainingRecord"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingEvaluation_programId_employeeId_key" ON "TrainingEvaluation"("programId", "employeeId");

-- CreateIndex
CREATE INDEX "WorkPlan_employeeId_idx" ON "WorkPlan"("employeeId");

-- CreateIndex
CREATE INDEX "WorkPlanTask_workPlanId_idx" ON "WorkPlanTask"("workPlanId");

-- CreateIndex
CREATE INDEX "QuarterlyTarget_employeeId_idx" ON "QuarterlyTarget"("employeeId");

-- CreateIndex
CREATE INDEX "KPI_employeeId_idx" ON "KPI"("employeeId");

-- CreateIndex
CREATE INDEX "IndividualPerformanceIndicator_workPlanId_idx" ON "IndividualPerformanceIndicator"("workPlanId");

-- CreateIndex
CREATE INDEX "IndividualPerformanceIndicator_employeeId_idx" ON "IndividualPerformanceIndicator"("employeeId");

-- CreateIndex
CREATE INDEX "Appraisal_employeeId_idx" ON "Appraisal"("employeeId");

-- CreateIndex
CREATE INDEX "Appraisal_status_idx" ON "Appraisal"("status");

-- CreateIndex
CREATE INDEX "GoalRating_appraisalId_idx" ON "GoalRating"("appraisalId");

-- CreateIndex
CREATE INDEX "PerformanceImprovementPlan_employeeId_idx" ON "PerformanceImprovementPlan"("employeeId");

-- CreateIndex
CREATE INDEX "PerformanceImprovementPlan_status_idx" ON "PerformanceImprovementPlan"("status");

-- CreateIndex
CREATE INDEX "PIPCheckIn_pipId_idx" ON "PIPCheckIn"("pipId");

-- CreateIndex
CREATE INDEX "PIPInitiation_pipId_idx" ON "PIPInitiation"("pipId");

-- CreateIndex
CREATE INDEX "PerformanceComment_employeeId_idx" ON "PerformanceComment"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceVisibility_employeeId_viewerRole_viewerId_key" ON "PerformanceVisibility"("employeeId", "viewerRole", "viewerId");

-- CreateIndex
CREATE INDEX "PayrollRecord_month_year_idx" ON "PayrollRecord"("month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "PayrollRecord_employeeId_month_year_key" ON "PayrollRecord"("employeeId", "month", "year");

-- CreateIndex
CREATE INDEX "RecruitmentRequisition_dept_idx" ON "RecruitmentRequisition"("dept");

-- CreateIndex
CREATE INDEX "RecruitmentRequisition_status_idx" ON "RecruitmentRequisition"("status");

-- CreateIndex
CREATE INDEX "Candidate_requisitionId_idx" ON "Candidate"("requisitionId");

-- CreateIndex
CREATE INDEX "Candidate_status_idx" ON "Candidate"("status");

-- CreateIndex
CREATE UNIQUE INDEX "DisciplinaryCase_caseNumber_key" ON "DisciplinaryCase"("caseNumber");

-- CreateIndex
CREATE INDEX "DisciplinaryCase_employeeId_idx" ON "DisciplinaryCase"("employeeId");

-- CreateIndex
CREATE INDEX "DisciplinaryCase_status_idx" ON "DisciplinaryCase"("status");

-- CreateIndex
CREATE INDEX "TerminationRequest_employeeId_idx" ON "TerminationRequest"("employeeId");

-- CreateIndex
CREATE INDEX "TerminationRequest_status_idx" ON "TerminationRequest"("status");

-- CreateIndex
CREATE INDEX "CompanyGoal_fiscalYear_idx" ON "CompanyGoal"("fiscalYear");

-- CreateIndex
CREATE INDEX "UwezoObjective_fiscalYear_idx" ON "UwezoObjective"("fiscalYear");

-- CreateIndex
CREATE INDEX "DepartmentTarget_dept_idx" ON "DepartmentTarget"("dept");

-- CreateIndex
CREATE INDEX "DepartmentTarget_fiscalYear_idx" ON "DepartmentTarget"("fiscalYear");

-- CreateIndex
CREATE INDEX "SharedDepartmentTarget_dept_idx" ON "SharedDepartmentTarget"("dept");

-- CreateIndex
CREATE INDEX "SharedDepartmentTarget_fiscalYear_idx" ON "SharedDepartmentTarget"("fiscalYear");

-- CreateIndex
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");

-- CreateIndex
CREATE INDEX "Department_isActive_idx" ON "Department"("isActive");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");

-- CreateIndex
CREATE INDEX "Notification_read_idx" ON "Notification"("read");

-- CreateIndex
CREATE UNIQUE INDEX "SystemConfig_key_key" ON "SystemConfig"("key");

-- CreateIndex
CREATE INDEX "SystemConfig_key_idx" ON "SystemConfig"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Holiday_date_key" ON "Holiday"("date");

-- CreateIndex
CREATE INDEX "Holiday_date_idx" ON "Holiday"("date");

-- CreateIndex
CREATE INDEX "Document_employeeId_idx" ON "Document"("employeeId");

-- CreateIndex
CREATE INDEX "Document_category_idx" ON "Document"("category");

-- CreateIndex
CREATE UNIQUE INDEX "GradeScale_grade_key" ON "GradeScale"("grade");

-- CreateIndex
CREATE UNIQUE INDEX "HODAccount_userId_key" ON "HODAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "HODAccount_username_key" ON "HODAccount"("username");

-- CreateIndex
CREATE UNIQUE INDEX "HODAccount_loginCode_key" ON "HODAccount"("loginCode");

-- CreateIndex
CREATE INDEX "HODAccount_userId_idx" ON "HODAccount"("userId");

-- CreateIndex
CREATE INDEX "HODAccount_dept_idx" ON "HODAccount"("dept");

-- CreateIndex
CREATE INDEX "DepartmentHODAssignment_departmentId_idx" ON "DepartmentHODAssignment"("departmentId");

-- CreateIndex
CREATE INDEX "DepartmentHODAssignment_hodUserId_idx" ON "DepartmentHODAssignment"("hodUserId");

-- CreateIndex
CREATE INDEX "PromotionRecord_employeeId_idx" ON "PromotionRecord"("employeeId");

-- CreateIndex
CREATE INDEX "PasswordResetLog_userId_idx" ON "PasswordResetLog"("userId");

-- CreateIndex
CREATE INDEX "EmployeePasswordResetRequest_employeeId_idx" ON "EmployeePasswordResetRequest"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "HROfficeConfig_key_key" ON "HROfficeConfig"("key");

-- CreateIndex
CREATE INDEX "HROfficeConfig_key_idx" ON "HROfficeConfig"("key");

-- CreateIndex
CREATE INDEX "HRStampAuditLog_performedBy_idx" ON "HRStampAuditLog"("performedBy");

-- CreateIndex
CREATE INDEX "DigitalSignature_documentId_idx" ON "DigitalSignature"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "DigitalSignature_documentType_documentId_key" ON "DigitalSignature"("documentType", "documentId");
