'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../lib/authContext';
import SignatureLines from './SignatureLines';

const currentYear = () => new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
const readJson = (value?: string | null) => { try { return value ? JSON.parse(value) : {}; } catch { return {}; } };
const showDate = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '';

export default function SupervisorEvaluationPanel() {
  const { user } = useAuth();
  const isHod = user?.role?.toLowerCase() === 'hod';
  const [staff, setStaff] = useState<any[]>([]);
  const [personalNumber, setPersonalNumber] = useState('');
  const [surname, setSurname] = useState('');
  const [otherNames, setOtherNames] = useState('');
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [objectives, setObjectives] = useState<any[]>([]);
  const year = currentYear();
  const financialYear = `${year}/${year + 1}`;

  useEffect(() => {
    void Promise.all([
      fetch('/api/employees').then(response => response.ok ? response.json() : []),
      fetch(user?.role?.toLowerCase() === 'hos' ? '/api/performance/department-targets?all=1' : '/api/performance/department-targets?picker=1').then(response => response.ok ? response.json() : []),
    ]).then(([rows, goals]) => {
      setStaff(Array.isArray(rows) ? rows : []);
      setObjectives(Array.isArray(goals) ? goals : []);
    }).catch(() => { setStaff([]); setObjectives([]); });
  }, [user?.role]);

  const departmentStaff = staff.filter(person => {
    const personRole = String(person.user?.role || '').toLowerCase();
    if (person.dept !== user?.dept) return false;
    if (person.employeeNumber === user?.employeeId || person.id === user?.employeeId) return false;
    if (['hod', 'hr', 'hos', 'admin'].includes(personRole)) return false;
    return true;
  });

  const search = () => {
    const role = user?.role?.toLowerCase() || '';
    const pool = staff.filter(person => {
      const personRole = String(person.user?.role || '').toLowerCase();
      if (role === 'hod') return departmentStaff.includes(person);
      if (role === 'hos') return ['hod', 'hr'].includes(personRole);
      return false;
    });
    const number = personalNumber.trim().toLowerCase();
    const last = surname.trim().toLowerCase();
    const other = otherNames.trim().toLowerCase();
    setResults(pool.filter(person => {
      const names = String(person.fullName || '').toLowerCase().split(/\s+/);
      const matchesNumber = !number || String(person.payrollNumber || person.employeeNumber || '').toLowerCase().includes(number);
      const matchesSurname = !last || names.some(name => name.includes(last));
      const matchesOther = !other || names.slice(0, -1).join(' ').includes(other) || String(person.fullName || '').toLowerCase().includes(other);
      return matchesNumber && matchesSurname && matchesOther;
    }));
    setSearched(true);
    setSelected(null);
    setDetail(null);
  };

  const open = async (person: any) => {
    setSelected(person);
    const response = await fetch(`/api/performance/employee-detail?employeeId=${encodeURIComponent(person.id)}`);
    setDetail(response.ok ? await response.json() : null);
  };

  const listed = isHod ? departmentStaff : results;
  const plans = (detail?.workPlans || []).filter((plan: any) => !plan.financialYear || plan.financialYear === financialYear);
  const quarters = (detail?.quarterlyTargets || []).filter((item: any) => Number(item.year) === year || !item.year);
  const assignments = (detail?.additionalAssignments || []).filter((item: any) => !item.financialYear || item.financialYear === financialYear);
  const appraisal = (detail?.appraisals || []).find((item: any) => item.period === financialYear);
  const appraisalDetails = readJson(appraisal?.selfAssessmentComments);
  const ratings = appraisalDetails.assignmentRatings || {};
  const objectiveTitle = (plan: any) => objectives.find(item => item.id === plan.linkedTargetId)?.title || plans.find((item: any) => item.id === plan.linkedTargetId)?.target || plan.objective || '';
  const cell = 'border border-gray-300 px-2 py-2 align-top text-sm';
  const splitName = (person: any) => {
    const names = String(person.fullName || '').trim().split(/\s+/);
    return { lastName: names.length > 1 ? names[names.length - 1] : names[0] || '', rest: names.length > 1 ? names.slice(0, -1).join(' ') : '' };
  };

  return <div className="space-y-4 bg-white p-3">
    <h2 className="text-center text-lg font-bold">{isHod ? 'DEPARTMENT STAFF TO APPRAISE' : 'SEARCH STAFF TO APPRAISE'}</h2>
    {!isHod && <>
      <table className="w-full max-w-3xl border-collapse text-sm"><tbody>
        <tr><th className="w-44 border border-gray-300 bg-gray-100 px-3 py-2 text-left">Personal Number</th><td className="border border-gray-300 px-3 py-2"><input value={personalNumber} onChange={event => setPersonalNumber(event.target.value)} className="w-full rounded border px-2 py-1" /></td></tr>
        <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Surname</th><td className="border border-gray-300 px-3 py-2"><input value={surname} onChange={event => setSurname(event.target.value)} className="w-full rounded border px-2 py-1" /></td></tr>
        <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Other Names</th><td className="border border-gray-300 px-3 py-2"><input value={otherNames} onChange={event => setOtherNames(event.target.value)} className="w-full rounded border px-2 py-1" /></td></tr>
      </tbody></table>
      <button type="button" onClick={search} className="rounded bg-[#801b70] px-4 py-2 text-sm font-semibold text-white">Search</button>
    </>}
    {(isHod || searched) && <table className="w-full border-collapse text-left text-sm"><thead className="bg-gray-200"><tr>{['Personal Number', 'Surname', 'Other Names', 'Designation', 'Department', 'Select'].map(label => <th key={label} className="border border-gray-300 px-2 py-2">{label}</th>)}</tr></thead>
      <tbody>{listed.map(person => { const { lastName, rest } = splitName(person); return <tr key={person.id}><td className={cell}>{person.payrollNumber || person.employeeNumber || ''}</td><td className={cell}>{lastName}</td><td className={cell}>{rest}</td><td className={cell}>{person.position || ''}</td><td className={cell}>{person.dept || ''}</td><td className={cell}><button type="button" onClick={() => void open(person)} className="text-[#801b70] underline">Select</button></td></tr>; })}{!listed.length && <tr><td className={cell} colSpan={6}></td></tr>}</tbody>
    </table>}
    {selected && detail && <div className="space-y-4">
      <h3 className="bg-[#801b70] px-3 py-2 text-center text-sm font-bold text-white">{selected.fullName} · {financialYear}</h3>
      <div className="overflow-x-auto">
        <h4 className="bg-gray-100 px-3 py-2 text-center text-sm font-bold">PAS TARGETS</h4>
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm"><thead className="bg-gray-200"><tr>{['No', 'Department Objective', 'Individual Target', 'Task Description', 'Resources Required', 'Expected Results', 'Performance Indicators', 'Start date', 'End date', 'Result Achieved'].map(label => <th key={label} className="border border-gray-300 px-2 py-2">{label}</th>)}</tr></thead>
          <tbody>{plans.map((row: any, index: number) => { const report = readJson(row.reportJson); return <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}>{objectiveTitle(row)}</td><td className={cell}>{row.target || ''}</td><td className={cell}>{row.specificActivities || ''}</td><td className={cell}>{row.requiredResources || ''}</td><td className={cell}>{row.expectedOutcomes || ''}</td><td className={cell}>{row.performanceIndicators || ''}</td><td className={cell}>{showDate(row.startDate)}</td><td className={cell}>{showDate(row.dueDate)}</td><td className={cell}>{report.actualAchievements || report.actualAchievement || ''}</td></tr>; })}{!plans.length && <tr><td className={cell} colSpan={10}></td></tr>}</tbody>
        </table>
      </div>
      <div className="overflow-x-auto">
        <h4 className="bg-gray-100 px-3 py-2 text-center text-sm font-bold">QUARTERLY TARGETS</h4>
        <table className="w-full border-collapse text-left text-sm"><thead className="bg-gray-200"><tr>{['No', 'Quarter', 'Individual Target', 'Result Achieved'].map(label => <th key={label} className="border border-gray-300 px-2 py-2">{label}</th>)}</tr></thead>
          <tbody>{quarters.map((row: any, index: number) => { const details = readJson(row.detailsJson); return <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}>{row.quarter || ''}</td><td className={cell}>{row.target || row.title || ''}</td><td className={cell}>{details.quarterlyResultAchieved || details.actualAchievement || details.actualAchievements || ''}</td></tr>; })}{!quarters.length && <tr><td className={cell} colSpan={4}></td></tr>}</tbody>
        </table>
      </div>
      <div className="overflow-x-auto">
        <h4 className="bg-gray-100 px-3 py-2 text-center text-sm font-bold">ADDITIONAL ASSIGNMENTS</h4>
        <table className="w-full border-collapse text-left text-sm"><thead className="bg-gray-200"><tr>{['No', 'Assignment', 'Result Achieved', 'Performance Score(%)'].map(label => <th key={label} className="border border-gray-300 px-2 py-2">{label}</th>)}</tr></thead>
          <tbody>{assignments.map((row: any, index: number) => { const rating = ratings[row.id] || {}; return <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}>{row.assignment || ''}</td><td className={cell}>{rating.result || row.achievements || ''}</td><td className={cell}>{rating.score || ''}</td></tr>; })}{!assignments.length && <tr><td className={cell} colSpan={4}></td></tr>}</tbody>
        </table>
      </div>
      <SignatureLines financialYear={financialYear} employeeId={selected.id} audience="supervisor" appraiseeName={selected.fullName || ''} supervisorName={user?.name || ''} />
    </div>}
  </div>;
}
