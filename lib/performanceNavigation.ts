export const PERFORMANCE_NAV_ITEMS = [
  { section: 'individual-targets', label: 'Individual Targets', module: 'individualTargets' },
  { section: 'quarterly-activities', label: 'Quarterly Activities', module: 'quarterlyActivities' },
  { section: 'appraisee-evaluation', label: 'Appraisee Evaluation', module: 'appraiseeEvaluation' },
  { section: 'work-plan', label: 'Work Plan', module: 'workPlanReport' },
  { section: 'quarterly-report', label: 'Quarterly Report', module: 'quarterlyReport' },
  { section: 'spas-form', label: 'SPAS Form', module: 'spasForm' },
  { section: 'pas-archived', label: 'PAS Form - Archived', module: 'pasArchived' },
  { section: 'pas-guidelines', label: 'PAS Guidelines', module: 'guidelines' },
] as const;

export const PAS_GUIDELINES_URL = '/PSC_SPAS_GUIDELINES_MAY_2016.pdf';
