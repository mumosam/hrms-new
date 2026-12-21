'use client';

type Props = {
  fields: string[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  columns?: 1 | 2;
};

const dateFields = new Set(['Start Date', 'Review Date']);
const multilineFields = new Set(['Challenges', 'Corrective Actions', 'Supporting Evidence', 'Supervisor Comments', 'Appraisee Comments', 'Root Cause', 'Improvement Objectives', 'Support/Training Required', 'Success Criteria', 'Final Outcome', 'Data Source', 'Verification Method', 'Measurement Formula', 'Indicator Description']);
const statusFields = new Set(['Status', 'Performance Status']);

export default function PerformanceDetailFields({ fields, values, onChange, columns = 2 }: Props) {
  return <div className={`grid gap-3 ${columns === 1 ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
    {fields.map(field => <label key={field} className="block text-xs font-medium text-gray-600">{field}
      {statusFields.has(field) ? <select value={values[field] || 'Not Started'} onChange={event => onChange(field, event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none"><option>Not Started</option><option>In Progress</option><option>Completed</option></select> : dateFields.has(field) ? <input type="date" value={values[field] || ''} onChange={event => onChange(field, event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none" /> : multilineFields.has(field) ? <textarea rows={2} value={values[field] || ''} onChange={event => onChange(field, event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none" /> : <input type={['Weight (%)', 'Achievement Percentage'].includes(field) ? 'number' : 'text'} min={['Weight (%)', 'Achievement Percentage'].includes(field) ? 0 : undefined} max={['Weight (%)', 'Achievement Percentage'].includes(field) ? 100 : undefined} value={values[field] || ''} onChange={event => onChange(field, event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none" />}
    </label>)}
  </div>;
}
