
Object.defineProperty(exports, "__esModule", { value: true });

const {
  Decimal,
  objectEnumValues,
  makeStrictEnum,
  Public,
  getRuntime,
  skip
} = require('./runtime/index-browser.js')


const Prisma = {}

exports.Prisma = Prisma
exports.$Enums = {}

/**
 * Prisma Client JS version: 5.22.0
 * Query Engine version: 605197351a3c8bdd595af2d2a9bc3025bca48ea2
 */
Prisma.prismaVersion = {
  client: "5.22.0",
  engine: "605197351a3c8bdd595af2d2a9bc3025bca48ea2"
}

Prisma.PrismaClientKnownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientKnownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)};
Prisma.PrismaClientUnknownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientUnknownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientRustPanicError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientRustPanicError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientInitializationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientInitializationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientValidationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientValidationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.NotFoundError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`NotFoundError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`sqltag is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.empty = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`empty is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.join = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`join is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.raw = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`raw is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.getExtensionContext is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.defineExtension = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.defineExtension is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}

/**
 * Shorthand utilities for JSON filtering
 */
Prisma.DbNull = objectEnumValues.instances.DbNull
Prisma.JsonNull = objectEnumValues.instances.JsonNull
Prisma.AnyNull = objectEnumValues.instances.AnyNull

Prisma.NullTypes = {
  DbNull: objectEnumValues.classes.DbNull,
  JsonNull: objectEnumValues.classes.JsonNull,
  AnyNull: objectEnumValues.classes.AnyNull
}



/**
 * Enums
 */

exports.Prisma.TransactionIsolationLevel = makeStrictEnum({
  Serializable: 'Serializable'
});

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  username: 'username',
  passwordHash: 'passwordHash',
  email: 'email',
  name: 'name',
  role: 'role',
  employeeId: 'employeeId',
  dept: 'dept',
  position: 'position',
  avatar: 'avatar',
  gender: 'gender',
  status: 'status',
  activationToken: 'activationToken',
  tokenExpiry: 'tokenExpiry',
  isEmailVerified: 'isEmailVerified',
  emailVerifiedAt: 'emailVerifiedAt',
  isFirstLogin: 'isFirstLogin',
  isIntern: 'isIntern',
  isActive: 'isActive',
  passwordResetToken: 'passwordResetToken',
  passwordResetExpires: 'passwordResetExpires',
  loginAttempts: 'loginAttempts',
  lockedUntil: 'lockedUntil',
  lastLoginAt: 'lastLoginAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.EmployeeScalarFieldEnum = {
  id: 'id',
  employeeNumber: 'employeeNumber',
  payrollNumber: 'payrollNumber',
  firstName: 'firstName',
  lastName: 'lastName',
  fullName: 'fullName',
  email: 'email',
  phone: 'phone',
  nationalId: 'nationalId',
  kraPin: 'kraPin',
  dob: 'dob',
  gender: 'gender',
  employmentType: 'employmentType',
  dept: 'dept',
  position: 'position',
  grade: 'grade',
  joinDate: 'joinDate',
  contractEndDate: 'contractEndDate',
  salary: 'salary',
  bankName: 'bankName',
  bankAccount: 'bankAccount',
  nhifNo: 'nhifNo',
  shifNo: 'shifNo',
  nssfNo: 'nssfNo',
  supervisorId: 'supervisorId',
  isIntern: 'isIntern',
  isActive: 'isActive',
  postalAddress: 'postalAddress',
  institution: 'institution',
  course: 'course',
  yearOfStudy: 'yearOfStudy',
  attachmentStartDate: 'attachmentStartDate',
  attachmentEndDate: 'attachmentEndDate',
  directSupervisor: 'directSupervisor',
  emergencyContactName: 'emergencyContactName',
  emergencyPhone: 'emergencyPhone',
  emergencyContactRelationship: 'emergencyContactRelationship',
  emergencyContactAddress: 'emergencyContactAddress',
  bloodGroup: 'bloodGroup',
  physicalAddress: 'physicalAddress',
  address: 'address',
  maritalStatus: 'maritalStatus',
  nationality: 'nationality',
  passportNumber: 'passportNumber',
  religion: 'religion',
  disability: 'disability',
  personalEmail: 'personalEmail',
  alternatePhone: 'alternatePhone',
  region: 'region',
  dutyStation: 'dutyStation',
  workSchedule: 'workSchedule',
  probationEndDate: 'probationEndDate',
  confirmationDate: 'confirmationDate',
  supervisorName: 'supervisorName',
  bankBranch: 'bankBranch',
  bankAccountName: 'bankAccountName',
  bankAccountNumber: 'bankAccountNumber',
  bankMethod: 'bankMethod',
  bankPrimary: 'bankPrimary',
  nextOfKinName: 'nextOfKinName',
  nextOfKinRelationship: 'nextOfKinRelationship',
  nextOfKinPhone: 'nextOfKinPhone',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SessionScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  token: 'token',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  expiresAt: 'expiresAt',
  createdAt: 'createdAt'
};

exports.Prisma.LeavePolicyScalarFieldEnum = {
  id: 'id',
  type: 'type',
  label: 'label',
  entitlement: 'entitlement',
  internEntitlement: 'internEntitlement',
  accrualRate: 'accrualRate',
  maxCarryover: 'maxCarryover',
  internMaxCarryover: 'internMaxCarryover',
  unpaidAllowed: 'unpaidAllowed',
  caseBased: 'caseBased',
  daysMode: 'daysMode',
  notes: 'notes',
  color: 'color',
  icon: 'icon',
  requiresDocument: 'requiresDocument',
  requiresReason: 'requiresReason',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LeaveBalanceScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  policyId: 'policyId',
  fiscalYear: 'fiscalYear',
  entitlement: 'entitlement',
  taken: 'taken',
  remaining: 'remaining',
  carryover: 'carryover',
  expiryDate: 'expiryDate',
  updatedAt: 'updatedAt'
};

exports.Prisma.LeaveRequestScalarFieldEnum = {
  id: 'id',
  reference: 'reference',
  employeeId: 'employeeId',
  employeeName: 'employeeName',
  dept: 'dept',
  position: 'position',
  employeeType: 'employeeType',
  gender: 'gender',
  type: 'type',
  startDate: 'startDate',
  endDate: 'endDate',
  days: 'days',
  reason: 'reason',
  status: 'status',
  submittedOn: 'submittedOn',
  dutyDelegate: 'dutyDelegate',
  handoverNotes: 'handoverNotes',
  contactWhileAway: 'contactWhileAway',
  addressWhileAway: 'addressWhileAway',
  payrollNumber: 'payrollNumber',
  applicantLeaveAddress: 'applicantLeaveAddress',
  previousLeaveFrom: 'previousLeaveFrom',
  previousLeaveTo: 'previousLeaveTo',
  salaryPaymentMethod: 'salaryPaymentMethod',
  salaryPaymentAddress: 'salaryPaymentAddress',
  salaryPaymentStation: 'salaryPaymentStation',
  leaveAllowanceRequested: 'leaveAllowanceRequested',
  salaryAdvanceRequested: 'salaryAdvanceRequested',
  applicantSignature: 'applicantSignature',
  hodSignature: 'hodSignature',
  hodDesignation: 'hodDesignation',
  hodRecommendation: 'hodRecommendation',
  hodRecommendationDetails: 'hodRecommendationDetails',
  supportingDocumentName: 'supportingDocumentName',
  hasDocument: 'hasDocument',
  hodApprovedBy: 'hodApprovedBy',
  hodApprovedOn: 'hodApprovedOn',
  hosApprovedBy: 'hosApprovedBy',
  hosApprovedOn: 'hosApprovedOn',
  hosComment: 'hosComment',
  hosSignature: 'hosSignature',
  approvedBy: 'approvedBy',
  approvedOn: 'approvedOn',
  rejectionReason: 'rejectionReason',
  rejectedBy: 'rejectedBy',
  rejectedStage: 'rejectedStage',
  reviewRequested: 'reviewRequested',
  reviewComment: 'reviewComment',
  reviewNewStart: 'reviewNewStart',
  reviewNewEnd: 'reviewNewEnd',
  reviewBy: 'reviewBy',
  reviewDate: 'reviewDate',
  hosDigitalSignatureId: 'hosDigitalSignatureId',
  hrNotifiedAt: 'hrNotifiedAt',
  hrCommentSeenAt: 'hrCommentSeenAt',
  computationDownloadedByHR: 'computationDownloadedByHR',
  computationDownloadedByEmployee: 'computationDownloadedByEmployee',
  computationDownloadedByHOD: 'computationDownloadedByHOD',
  computationAvailableAt: 'computationAvailableAt',
  calendarHighlightedAt: 'calendarHighlightedAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LeaveComputationDownloadScalarFieldEnum = {
  id: 'id',
  leaveRequestId: 'leaveRequestId',
  downloadedBy: 'downloadedBy',
  downloaderRole: 'downloaderRole',
  downloadedAt: 'downloadedAt',
  format: 'format',
  ipAddress: 'ipAddress'
};

exports.Prisma.TrainingProgramScalarFieldEnum = {
  id: 'id',
  title: 'title',
  dept: 'dept',
  trainer: 'trainer',
  mode: 'mode',
  cost: 'cost',
  capacity: 'capacity',
  enrolled: 'enrolled',
  startDate: 'startDate',
  endDate: 'endDate',
  status: 'status',
  venue: 'venue',
  description: 'description',
  objectives: 'objectives',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TrainingEnrollmentScalarFieldEnum = {
  id: 'id',
  programId: 'programId',
  employeeId: 'employeeId',
  enrolledDate: 'enrolledDate',
  completionStatus: 'completionStatus',
  completionDate: 'completionDate',
  score: 'score',
  attendancePercent: 'attendancePercent'
};

exports.Prisma.TrainingRequestScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  employeeEmail: 'employeeEmail',
  courseRequested: 'courseRequested',
  source: 'source',
  priority: 'priority',
  targetYear: 'targetYear',
  trainingProvider: 'trainingProvider',
  trainingMode: 'trainingMode',
  regNo: 'regNo',
  estimatedCost: 'estimatedCost',
  proformaInvoice: 'proformaInvoice',
  admissionLetter: 'admissionLetter',
  preferredStartDate: 'preferredStartDate',
  preferredEndDate: 'preferredEndDate',
  justification: 'justification',
  expectedOutcomes: 'expectedOutcomes',
  previousTraining: 'previousTraining',
  status: 'status',
  currentStage: 'currentStage',
  dateSubmitted: 'dateSubmitted',
  hrApprovedBy: 'hrApprovedBy',
  hrApprovedOn: 'hrApprovedOn',
  hosApprovedBy: 'hosApprovedBy',
  hosApprovedOn: 'hosApprovedOn',
  reviewComment: 'reviewComment',
  reviewedBy: 'reviewedBy',
  reviewedOn: 'reviewedOn',
  hodNotified: 'hodNotified',
  hodNotifiedOn: 'hodNotifiedOn',
  hosDigitalSignatureId: 'hosDigitalSignatureId',
  hosComment: 'hosComment',
  financeApprovedBy: 'financeApprovedBy',
  financeApprovedOn: 'financeApprovedOn',
  rejectReason: 'rejectReason',
  rejectedBy: 'rejectedBy',
  rejectedStage: 'rejectedStage',
  assignedProgramId: 'assignedProgramId',
  computationDownloadedByHR: 'computationDownloadedByHR',
  computationDownloadedByEmployee: 'computationDownloadedByEmployee',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TrainingRecordScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  employeeName: 'employeeName',
  dept: 'dept',
  courseName: 'courseName',
  provider: 'provider',
  completionDate: 'completionDate',
  certStatus: 'certStatus',
  certUploadDate: 'certUploadDate',
  certFileUrl: 'certFileUrl',
  trainingRequestId: 'trainingRequestId',
  reportFileUrl: 'reportFileUrl',
  reportUploadDate: 'reportUploadDate',
  completionReportStatus: 'completionReportStatus',
  expiryDate: 'expiryDate',
  daysToExpiry: 'daysToExpiry',
  hoursAwarded: 'hoursAwarded',
  cost: 'cost',
  daysSinceCompletion: 'daysSinceCompletion',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TrainingEvaluationScalarFieldEnum = {
  id: 'id',
  programId: 'programId',
  employeeId: 'employeeId',
  evalDate: 'evalDate',
  l1Rating: 'l1Rating',
  l1Feedback: 'l1Feedback',
  l2PreScore: 'l2PreScore',
  l2PostScore: 'l2PostScore',
  l2CertUploaded: 'l2CertUploaded',
  l2Status: 'l2Status',
  l3Status: 'l3Status',
  l3AssessmentDate: 'l3AssessmentDate',
  l3ManagerRating: 'l3ManagerRating',
  l3Application: 'l3Application',
  l3Confidence: 'l3Confidence',
  l3LessSupervision: 'l3LessSupervision',
  l3SharesLearning: 'l3SharesLearning',
  l3Notes: 'l3Notes',
  l4KPI: 'l4KPI',
  l4Before: 'l4Before',
  l4After: 'l4After',
  l4Improvement: 'l4Improvement',
  l4ROI: 'l4ROI',
  l4MetricsImproved: 'l4MetricsImproved',
  l4Notes: 'l4Notes',
  completedDate: 'completedDate',
  createdAt: 'createdAt'
};

exports.Prisma.WorkPlanScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  title: 'title',
  objective: 'objective',
  target: 'target',
  progress: 'progress',
  dueDate: 'dueDate',
  status: 'status',
  quarter: 'quarter',
  year: 'year',
  linkedTargetId: 'linkedTargetId',
  tasks: 'tasks',
  keyResultArea: 'keyResultArea',
  specificActivities: 'specificActivities',
  expectedOutputs: 'expectedOutputs',
  expectedOutcomes: 'expectedOutcomes',
  performanceIndicators: 'performanceIndicators',
  annualTargets: 'annualTargets',
  weight: 'weight',
  startDate: 'startDate',
  supervisor: 'supervisor',
  requiredResources: 'requiredResources',
  financialYear: 'financialYear',
  detailsJson: 'detailsJson',
  reportJson: 'reportJson',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.WorkPlanTaskScalarFieldEnum = {
  id: 'id',
  workPlanId: 'workPlanId',
  title: 'title',
  objective: 'objective',
  expectedOutput: 'expectedOutput',
  startDate: 'startDate',
  endDate: 'endDate',
  remarks: 'remarks',
  status: 'status',
  weeklyProgress: 'weeklyProgress',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AdditionalAssignmentScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  financialYear: 'financialYear',
  assignment: 'assignment',
  role: 'role',
  dateAssigned: 'dateAssigned',
  assignedBy: 'assignedBy',
  completionDate: 'completionDate',
  status: 'status',
  achievements: 'achievements',
  startDate: 'startDate',
  endDate: 'endDate',
  detailsJson: 'detailsJson',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.QuarterlyTargetScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  title: 'title',
  quarter: 'quarter',
  year: 'year',
  target: 'target',
  kpiMeasurement: 'kpiMeasurement',
  expectedOutcome: 'expectedOutcome',
  completionTimeline: 'completionTimeline',
  weight: 'weight',
  progress: 'progress',
  status: 'status',
  score: 'score',
  linkedWorkPlanId: 'linkedWorkPlanId',
  linkedDeptTargetId: 'linkedDeptTargetId',
  supervisorComments: 'supervisorComments',
  detailsJson: 'detailsJson',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.KPIScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  title: 'title',
  description: 'description',
  targetValue: 'targetValue',
  currentValue: 'currentValue',
  measurementMethod: 'measurementMethod',
  frequency: 'frequency',
  performanceScore: 'performanceScore',
  progress: 'progress',
  targetDeadline: 'targetDeadline',
  linkedWorkPlanId: 'linkedWorkPlanId',
  linkedGoalId: 'linkedGoalId',
  detailsJson: 'detailsJson',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.IndividualPerformanceIndicatorScalarFieldEnum = {
  id: 'id',
  workPlanId: 'workPlanId',
  workPlanTaskId: 'workPlanTaskId',
  employeeId: 'employeeId',
  indicatorName: 'indicatorName',
  indicator: 'indicator',
  baseline: 'baseline',
  target: 'target',
  current: 'current',
  unit: 'unit',
  progress: 'progress',
  measurementCriteria: 'measurementCriteria',
  expectedPerformance: 'expectedPerformance',
  ratingScale: 'ratingScale',
  supervisorRating: 'supervisorRating',
  supervisorComment: 'supervisorComment',
  taskTitle: 'taskTitle',
  detailsJson: 'detailsJson',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppraisalScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  period: 'period',
  status: 'status',
  overallRating: 'overallRating',
  overallScore: 'overallScore',
  selfScore: 'selfScore',
  supervisorScore: 'supervisorScore',
  agreedScore: 'agreedScore',
  appraiseeAcknowledgedAt: 'appraiseeAcknowledgedAt',
  appraiseeDisagrees: 'appraiseeDisagrees',
  appraiseeDisagreement: 'appraiseeDisagreement',
  countersigningOfficer: 'countersigningOfficer',
  countersigningComments: 'countersigningComments',
  countersignedAt: 'countersignedAt',
  mpmcModeratedScore: 'mpmcModeratedScore',
  mpmcRemarks: 'mpmcRemarks',
  mpmcMinuteReference: 'mpmcMinuteReference',
  mpmcMinuteDate: 'mpmcMinuteDate',
  mpmcFinalAction: 'mpmcFinalAction',
  cycleClosedAt: 'cycleClosedAt',
  grade: 'grade',
  supervisor: 'supervisor',
  submittedDate: 'submittedDate',
  hodApprovedDate: 'hodApprovedDate',
  hodComments: 'hodComments',
  hrRecommendation: 'hrRecommendation',
  selfAssessmentComments: 'selfAssessmentComments',
  pipStatus: 'pipStatus',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PerformanceSubmissionScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  submittedBy: 'submittedBy',
  stage: 'stage',
  status: 'status',
  submittedAt: 'submittedAt',
  reviewedBy: 'reviewedBy',
  reviewedAt: 'reviewedAt',
  reviewComment: 'reviewComment',
  approvedAt: 'approvedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InternAppraisalScalarFieldEnum = {
  id: 'id',
  performanceSubmissionId: 'performanceSubmissionId',
  employeeId: 'employeeId',
  submittedBy: 'submittedBy',
  formData: 'formData',
  status: 'status',
  submittedAt: 'submittedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PerformanceArchiveScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  period: 'period',
  formType: 'formType',
  snapshotJson: 'snapshotJson',
  closedBy: 'closedBy',
  archivedAt: 'archivedAt'
};

exports.Prisma.TargetVariationScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  financialYear: 'financialYear',
  targetId: 'targetId',
  variationType: 'variationType',
  originalTarget: 'originalTarget',
  proposedTarget: 'proposedTarget',
  justification: 'justification',
  status: 'status',
  reviewComment: 'reviewComment',
  reviewedBy: 'reviewedBy',
  reviewedAt: 'reviewedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.GoalRatingScalarFieldEnum = {
  id: 'id',
  appraisalId: 'appraisalId',
  goalId: 'goalId',
  goalType: 'goalType',
  selfRating: 'selfRating',
  selfComment: 'selfComment',
  hodRating: 'hodRating',
  hodComment: 'hodComment',
  createdAt: 'createdAt'
};

exports.Prisma.PerformanceImprovementPlanScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  triggerRating: 'triggerRating',
  appraisalPeriod: 'appraisalPeriod',
  startDate: 'startDate',
  endDate: 'endDate',
  duration: 'duration',
  improvementAreas: 'improvementAreas',
  actionPlan: 'actionPlan',
  successMetrics: 'successMetrics',
  status: 'status',
  supervisor: 'supervisor',
  detailsJson: 'detailsJson',
  aiGenerated: 'aiGenerated',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PIPCheckInScalarFieldEnum = {
  id: 'id',
  pipId: 'pipId',
  date: 'date',
  author: 'author',
  progress: 'progress',
  notes: 'notes',
  createdAt: 'createdAt'
};

exports.Prisma.PIPInitiationScalarFieldEnum = {
  id: 'id',
  pipId: 'pipId',
  initiatedByRole: 'initiatedByRole',
  initiatedById: 'initiatedById',
  aiGenerated: 'aiGenerated',
  triggerType: 'triggerType',
  triggerDetails: 'triggerDetails',
  createdAt: 'createdAt'
};

exports.Prisma.PerformanceCommentScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  itemType: 'itemType',
  itemId: 'itemId',
  itemTitle: 'itemTitle',
  commentBy: 'commentBy',
  commentById: 'commentById',
  commentByRole: 'commentByRole',
  comment: 'comment',
  read: 'read',
  readAt: 'readAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PerformanceVisibilityScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  viewerRole: 'viewerRole',
  viewerId: 'viewerId',
  canViewWorkPlans: 'canViewWorkPlans',
  canViewKPIs: 'canViewKPIs',
  canViewIPIs: 'canViewIPIs',
  canViewQuarterlyTargets: 'canViewQuarterlyTargets',
  canViewPIPs: 'canViewPIPs',
  canAddComments: 'canAddComments',
  createdAt: 'createdAt'
};

exports.Prisma.PayrollRecordScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  month: 'month',
  year: 'year',
  basicSalary: 'basicSalary',
  houseAllowance: 'houseAllowance',
  transportAllowance: 'transportAllowance',
  otherAllowances: 'otherAllowances',
  grossPay: 'grossPay',
  paye: 'paye',
  nhif: 'nhif',
  nssf: 'nssf',
  otherDeductions: 'otherDeductions',
  netPay: 'netPay',
  payDate: 'payDate',
  status: 'status',
  processedBy: 'processedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RecruitmentRequisitionScalarFieldEnum = {
  id: 'id',
  position: 'position',
  dept: 'dept',
  employmentType: 'employmentType',
  vacancies: 'vacancies',
  justification: 'justification',
  requiredByDate: 'requiredByDate',
  status: 'status',
  requestedBy: 'requestedBy',
  approvedBy: 'approvedBy',
  approvedOn: 'approvedOn',
  jobDescription: 'jobDescription',
  requirements: 'requirements',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CandidateScalarFieldEnum = {
  id: 'id',
  requisitionId: 'requisitionId',
  name: 'name',
  email: 'email',
  phone: 'phone',
  position: 'position',
  dept: 'dept',
  status: 'status',
  interviewDate: 'interviewDate',
  interviewScore: 'interviewScore',
  interviewNotes: 'interviewNotes',
  offerStatus: 'offerStatus',
  offerDate: 'offerDate',
  cvUrl: 'cvUrl',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DisciplinaryCaseScalarFieldEnum = {
  id: 'id',
  caseNumber: 'caseNumber',
  employeeId: 'employeeId',
  employeeName: 'employeeName',
  dept: 'dept',
  offenceType: 'offenceType',
  offenceDate: 'offenceDate',
  description: 'description',
  status: 'status',
  severity: 'severity',
  investigatingOfficer: 'investigatingOfficer',
  hearingDate: 'hearingDate',
  outcome: 'outcome',
  penalty: 'penalty',
  appealDeadline: 'appealDeadline',
  closedDate: 'closedDate',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TerminationRequestScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  employeeName: 'employeeName',
  dept: 'dept',
  terminationType: 'terminationType',
  terminationDate: 'terminationDate',
  reason: 'reason',
  status: 'status',
  initiatedBy: 'initiatedBy',
  approvedBy: 'approvedBy',
  approvedOn: 'approvedOn',
  noticePeriod: 'noticePeriod',
  finalSettlement: 'finalSettlement',
  exitInterviewDate: 'exitInterviewDate',
  exitInterviewNotes: 'exitInterviewNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CompanyGoalScalarFieldEnum = {
  id: 'id',
  kra: 'kra',
  title: 'title',
  description: 'description',
  target: 'target',
  fiscalYear: 'fiscalYear',
  progress: 'progress',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.UwezoObjectiveScalarFieldEnum = {
  id: 'id',
  title: 'title',
  description: 'description',
  fiscalYear: 'fiscalYear',
  createdAt: 'createdAt'
};

exports.Prisma.DepartmentTargetScalarFieldEnum = {
  id: 'id',
  dept: 'dept',
  title: 'title',
  description: 'description',
  quarter: 'quarter',
  expectedOutcomes: 'expectedOutcomes',
  deadline: 'deadline',
  priority: 'priority',
  measurableObjectives: 'measurableObjectives',
  progress: 'progress',
  status: 'status',
  createdBy: 'createdBy',
  employeeId: 'employeeId',
  parentId: 'parentId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PerformanceSignoffScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  financialYear: 'financialYear',
  document: 'document',
  appraiseeSignature: 'appraiseeSignature',
  appraiseeSignedAt: 'appraiseeSignedAt',
  appraiseeComment: 'appraiseeComment',
  supervisorSignature: 'supervisorSignature',
  supervisorSignedAt: 'supervisorSignedAt',
  supervisorComment: 'supervisorComment',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SharedDepartmentTargetScalarFieldEnum = {
  id: 'id',
  dept: 'dept',
  title: 'title',
  description: 'description',
  quarter: 'quarter',
  expectedOutcomes: 'expectedOutcomes',
  deadline: 'deadline',
  priority: 'priority',
  measurableObjectives: 'measurableObjectives',
  progress: 'progress',
  status: 'status',
  fiscalYear: 'fiscalYear',
  createdByHodId: 'createdByHodId',
  alignedToOrgGoalId: 'alignedToOrgGoalId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DepartmentScalarFieldEnum = {
  id: 'id',
  name: 'name',
  code: 'code',
  hodId: 'hodId',
  description: 'description',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AuditLogScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  userName: 'userName',
  action: 'action',
  entityType: 'entityType',
  entityId: 'entityId',
  oldValue: 'oldValue',
  newValue: 'newValue',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  createdAt: 'createdAt'
};

exports.Prisma.NotificationScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  title: 'title',
  message: 'message',
  type: 'type',
  link: 'link',
  referenceId: 'referenceId',
  referenceType: 'referenceType',
  isRead: 'isRead',
  readAt: 'readAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SystemConfigScalarFieldEnum = {
  id: 'id',
  key: 'key',
  value: 'value',
  updatedBy: 'updatedBy',
  updatedAt: 'updatedAt'
};

exports.Prisma.HolidayScalarFieldEnum = {
  id: 'id',
  date: 'date',
  name: 'name',
  isRecurring: 'isRecurring',
  createdAt: 'createdAt'
};

exports.Prisma.DocumentScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  title: 'title',
  fileUrl: 'fileUrl',
  fileType: 'fileType',
  fileSize: 'fileSize',
  category: 'category',
  uploadedBy: 'uploadedBy',
  uploadedAt: 'uploadedAt',
  metadata: 'metadata'
};

exports.Prisma.GradeScaleScalarFieldEnum = {
  id: 'id',
  grade: 'grade',
  label: 'label',
  minScore: 'minScore',
  maxScore: 'maxScore',
  description: 'description',
  createdAt: 'createdAt'
};

exports.Prisma.HODAccountScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  username: 'username',
  dept: 'dept',
  phone: 'phone',
  passwordChangedAt: 'passwordChangedAt',
  mustChangePassword: 'mustChangePassword',
  createdByAdminId: 'createdByAdminId',
  isActive: 'isActive',
  loginCode: 'loginCode',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DepartmentHODAssignmentScalarFieldEnum = {
  id: 'id',
  departmentId: 'departmentId',
  hodUserId: 'hodUserId',
  assignedBy: 'assignedBy',
  assignedAt: 'assignedAt',
  endedAt: 'endedAt',
  isActive: 'isActive',
  notes: 'notes'
};

exports.Prisma.PromotionRecordScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  fromRole: 'fromRole',
  toRole: 'toRole',
  fromDept: 'fromDept',
  toDept: 'toDept',
  effectiveDate: 'effectiveDate',
  authorizedBy: 'authorizedBy',
  notes: 'notes',
  createdAt: 'createdAt'
};

exports.Prisma.PasswordResetLogScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  resetBy: 'resetBy',
  resetReason: 'resetReason',
  ipAddress: 'ipAddress',
  createdAt: 'createdAt'
};

exports.Prisma.EmployeePasswordResetRequestScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  requestedByAdminId: 'requestedByAdminId',
  reason: 'reason',
  newPasswordHash: 'newPasswordHash',
  mustChangeOnNextLogin: 'mustChangeOnNextLogin',
  fulfilledAt: 'fulfilledAt',
  ipAddress: 'ipAddress',
  createdAt: 'createdAt'
};

exports.Prisma.QualificationScalarFieldEnum = {
  id: 'id',
  employeeId: 'employeeId',
  type: 'type',
  institution: 'institution',
  award: 'award',
  fieldOfStudy: 'fieldOfStudy',
  year: 'year',
  verified: 'verified',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.HROfficeConfigScalarFieldEnum = {
  id: 'id',
  key: 'key',
  value: 'value',
  updatedBy: 'updatedBy',
  updatedAt: 'updatedAt',
  createdAt: 'createdAt'
};

exports.Prisma.HRStampAuditLogScalarFieldEnum = {
  id: 'id',
  action: 'action',
  performedBy: 'performedBy',
  ipAddress: 'ipAddress',
  createdAt: 'createdAt'
};

exports.Prisma.DigitalSignatureScalarFieldEnum = {
  id: 'id',
  documentType: 'documentType',
  documentId: 'documentId',
  signedBy: 'signedBy',
  signerName: 'signerName',
  signerRole: 'signerRole',
  signerTitle: 'signerTitle',
  signedAt: 'signedAt',
  ipAddress: 'ipAddress',
  isValid: 'isValid',
  revokedAt: 'revokedAt',
  revokedBy: 'revokedBy',
  signatureHash: 'signatureHash',
  metadata: 'metadata'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.NullsOrder = {
  first: 'first',
  last: 'last'
};


exports.Prisma.ModelName = {
  User: 'User',
  Employee: 'Employee',
  Session: 'Session',
  LeavePolicy: 'LeavePolicy',
  LeaveBalance: 'LeaveBalance',
  LeaveRequest: 'LeaveRequest',
  LeaveComputationDownload: 'LeaveComputationDownload',
  TrainingProgram: 'TrainingProgram',
  TrainingEnrollment: 'TrainingEnrollment',
  TrainingRequest: 'TrainingRequest',
  TrainingRecord: 'TrainingRecord',
  TrainingEvaluation: 'TrainingEvaluation',
  WorkPlan: 'WorkPlan',
  WorkPlanTask: 'WorkPlanTask',
  AdditionalAssignment: 'AdditionalAssignment',
  QuarterlyTarget: 'QuarterlyTarget',
  KPI: 'KPI',
  IndividualPerformanceIndicator: 'IndividualPerformanceIndicator',
  Appraisal: 'Appraisal',
  PerformanceSubmission: 'PerformanceSubmission',
  InternAppraisal: 'InternAppraisal',
  PerformanceArchive: 'PerformanceArchive',
  TargetVariation: 'TargetVariation',
  GoalRating: 'GoalRating',
  PerformanceImprovementPlan: 'PerformanceImprovementPlan',
  PIPCheckIn: 'PIPCheckIn',
  PIPInitiation: 'PIPInitiation',
  PerformanceComment: 'PerformanceComment',
  PerformanceVisibility: 'PerformanceVisibility',
  PayrollRecord: 'PayrollRecord',
  RecruitmentRequisition: 'RecruitmentRequisition',
  Candidate: 'Candidate',
  DisciplinaryCase: 'DisciplinaryCase',
  TerminationRequest: 'TerminationRequest',
  CompanyGoal: 'CompanyGoal',
  UwezoObjective: 'UwezoObjective',
  DepartmentTarget: 'DepartmentTarget',
  PerformanceSignoff: 'PerformanceSignoff',
  SharedDepartmentTarget: 'SharedDepartmentTarget',
  Department: 'Department',
  AuditLog: 'AuditLog',
  Notification: 'Notification',
  SystemConfig: 'SystemConfig',
  Holiday: 'Holiday',
  Document: 'Document',
  GradeScale: 'GradeScale',
  HODAccount: 'HODAccount',
  DepartmentHODAssignment: 'DepartmentHODAssignment',
  PromotionRecord: 'PromotionRecord',
  PasswordResetLog: 'PasswordResetLog',
  EmployeePasswordResetRequest: 'EmployeePasswordResetRequest',
  Qualification: 'Qualification',
  HROfficeConfig: 'HROfficeConfig',
  HRStampAuditLog: 'HRStampAuditLog',
  DigitalSignature: 'DigitalSignature'
};

/**
 * This is a stub Prisma Client that will error at runtime if called.
 */
class PrismaClient {
  constructor() {
    return new Proxy(this, {
      get(target, prop) {
        let message
        const runtime = getRuntime()
        if (runtime.isEdge) {
          message = `PrismaClient is not configured to run in ${runtime.prettyName}. In order to run Prisma Client on edge runtime, either:
- Use Prisma Accelerate: https://pris.ly/d/accelerate
- Use Driver Adapters: https://pris.ly/d/driver-adapters
`;
        } else {
          message = 'PrismaClient is unable to run in this browser environment, or has been bundled for the browser (running in `' + runtime.prettyName + '`).'
        }
        
        message += `
If this is unexpected, please open an issue: https://pris.ly/prisma-prisma-bug-report`

        throw new Error(message)
      }
    })
  }
}

exports.PrismaClient = PrismaClient

Object.assign(exports, Prisma)
