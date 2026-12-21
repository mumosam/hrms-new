'use client';
import { useEffect, useMemo, useState } from 'react';
import { TrainingProgram } from './trainingData';

type StaffOption = { staffId: string; name: string; dept: string; role: string; userRole?: string; isActive?: boolean };

interface Props {
  program: TrainingProgram;
  onClose: () => void;
  onEnroll: (staffList: { staffId: string; name: string; dept: string }[]) => Promise<void>;
  onRemove: (staffId: string) => Promise<void>;
}

export default function EnrollStaffModal({ program, onClose, onEnroll, onRemove }: Props) {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [selected, setSelected] = useState<string[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/hr/employees', { credentials: 'same-origin' })
      .then(async response => {
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || 'Unable to load employees for enrollment.');
        const employees: StaffOption[] = (Array.isArray(result) ? result : []).map((employee: any) => ({
          staffId: String(employee.employeeNumber || employee.id),
          name: String(employee.fullName || `${employee.firstName || ''} ${employee.lastName || ''}`.trim()),
          dept: String(employee.dept || 'Unassigned'),
          role: String(employee.position || 'Employee'),
          userRole: String(employee.userRole || ''),
          isActive: employee.isActive !== false,
        })).filter(employee => employee.staffId && employee.name && employee.isActive);
        if (active) setStaff(employees);
      })
      .catch(fetchError => { if (active) setError(fetchError instanceof Error ? fetchError.message : 'Unable to load employees for enrollment.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const enrolledIds = program.enrolledStaff.map(s => s.staffId);
  const slotsLeft = program.capacity - program.enrolled;
  const isFull = slotsLeft <= 0;

  const departments = useMemo(() => ['All Departments', ...Array.from(new Set(staff.map(person => person.dept).filter(Boolean))).sort((a, b) => a.localeCompare(b))], [staff]);
  const normalizedProgramDept = program.dept.trim().toLowerCase();
  const priority = (person: StaffOption) => {
    const isHod = (person.userRole || '').toLowerCase() === 'hod' || /\bhead of department\b/i.test(person.role);
    const isProgramDept = normalizedProgramDept === 'all departments' || person.dept.trim().toLowerCase() === normalizedProgramDept;
    if (normalizedProgramDept === 'all departments') return isHod ? 0 : 1;
    if (normalizedProgramDept !== 'all departments' && isProgramDept && isHod) return 0;
    if (normalizedProgramDept !== 'all departments' && isProgramDept) return 1;
    if (normalizedProgramDept !== 'all departments' && isHod) return 2;
    return 3;
  };
  const available = staff.filter(person => !enrolledIds.includes(person.staffId)
      && (departmentFilter === 'All Departments' || person.dept === departmentFilter))
    .sort((a, b) => priority(a) - priority(b) || a.name.localeCompare(b.name))
    .filter(person => [person.name, person.dept, person.role, person.staffId].some(value => value.toLowerCase().includes(search.trim().toLowerCase())));

  const toggle = (staffId: string) => {
    setError('');
    setSelected(prev => {
      if (prev.includes(staffId)) return prev.filter(id => id !== staffId);
      if (prev.length >= slotsLeft) {
        setError(`Only ${slotsLeft} slot${slotsLeft === 1 ? '' : 's'} remaining.`);
        return prev;
      }
      return [...prev, staffId];
    });
  };

  const selectAll = () => {
    setError('');
    const remainingSlots = Math.max(0, slotsLeft - selected.length);
    const additional = available.filter(person => !selected.includes(person.staffId)).slice(0, remainingSlots).map(person => person.staffId);
    setSelected(current => [...current, ...additional]);
    const notYetSelected = available.filter(person => !selected.includes(person.staffId)).length;
    if (notYetSelected > remainingSlots) {
      setError(`Only ${remainingSlots} more slot${remainingSlots === 1 ? '' : 's'} available — selected the first ${remainingSlots}.`);
    }
  };

  const clearAll = () => { setSelected([]); setError(''); };

  const handleConfirm = async () => {
    if (selected.length === 0) {
      setError('Please select at least one staff member to enroll.');
      return;
    }
    const staffList = selected.map(id => {
      const s = staff.find(x => x.staffId === id)!;
      return { staffId: s.staffId, name: s.name, dept: s.dept };
    }).filter(Boolean);
    setSaving(true);
    try { await onEnroll(staffList); setSelected([]); }
    catch (enrollError) { setError(enrollError instanceof Error ? enrollError.message : 'Could not enroll selected staff.'); }
    finally { setSaving(false); }
  };

  const handleRemove = async (staffId: string) => {
    setError(''); setRemovingId(staffId);
    try { await onRemove(staffId); }
    catch (removeError) { setError(removeError instanceof Error ? removeError.message : 'Could not remove this participant.'); }
    finally { setRemovingId(null); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Manage Enrolment</h2>
            <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[380px]">{program.title}</p>
            {program.dept !== 'All Departments' && <p className="text-xs text-purple-700 mt-1">{program.dept} HODs and staff are prioritized.</p>}
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 cursor-pointer">
            <i className="ri-close-line text-gray-500 text-lg"></i>
          </button>
        </div>

        <div className="px-6 pt-4 pb-2 flex-1 overflow-hidden flex flex-col">
          <section className="mb-4 rounded-xl border border-gray-100 p-3">
            <h3 className="mb-2 text-sm font-semibold text-gray-800">Enrolled staff ({program.enrolledStaff.length})</h3>
            {program.enrolledStaff.length === 0 ? <p className="text-xs text-gray-500">No staff enrolled yet.</p> : <div className="max-h-36 space-y-1 overflow-y-auto">{program.enrolledStaff.map(person => <div key={person.staffId} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2"><div className="min-w-0"><p className="truncate text-sm font-medium text-gray-800">{person.name}</p><p className="text-xs text-gray-500">{person.dept} · {person.staffId}</p></div><button type="button" disabled={Boolean(removingId)} onClick={() => void handleRemove(person.staffId)} className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">{removingId === person.staffId ? 'Removing…' : 'Remove'}</button></div>)}</div>}
          </section>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500">
                Capacity: <span className="font-semibold text-gray-700">{program.enrolled}/{program.capacity}</span>
              </span>
              {isFull
                ? <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full font-medium">Training Full</span>
                : <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">{slotsLeft} slot{slotsLeft === 1 ? '' : 's'} available</span>
              }
            </div>
            {selected.length > 0 && (
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-semibold">
                {selected.length} selected
              </span>
            )}
          </div>

          {isFull ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
              <div className="w-10 h-10 flex items-center justify-center mx-auto mb-2">
                <i className="ri-error-warning-line text-red-500 text-2xl"></i>
              </div>
              <p className="text-sm font-semibold text-red-700">Training is at full capacity</p>
              <p className="text-xs text-red-500 mt-1">No more slots available for enrollment.</p>
            </div>
          ) : (
            <>
              <div className="mb-2 grid gap-2 sm:grid-cols-[minmax(180px,0.7fr)_minmax(220px,1.3fr)]">
                <select aria-label="Filter staff by department" value={departmentFilter} onChange={event => setDepartmentFilter(event.target.value)} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-300">
                  {departments.map(department => <option key={department} value={department}>{department}</option>)}
                </select>
                <div className="relative">
                <input
                  type="text"
                  placeholder="Search filtered staff by name, role or staff number..."
                  value={search}
                  onChange={e => { setSearch(e.target.value); }}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-300 pr-8"
                />
                <div className="w-4 h-4 flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2">
                  <i className="ri-search-line text-gray-400 text-sm"></i>
                </div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-400">{available.length} staff available</p>
                <div className="flex gap-2">
                  {available.some(person => !selected.includes(person.staffId)) && selected.length < slotsLeft && (
                    <button onClick={selectAll} className="text-xs text-purple-600 hover:underline cursor-pointer whitespace-nowrap">Select All</button>
                  )}
                  {selected.length > 0 && (
                    <button onClick={clearAll} className="text-xs text-gray-400 hover:underline cursor-pointer whitespace-nowrap">Clear</button>
                  )}
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-500 mb-2 bg-red-50 px-3 py-1.5 rounded-lg">{error}</p>
              )}

              <div className="overflow-y-auto flex-1 space-y-1.5 pr-1">
                {loading ? <p className="py-8 text-center text-sm text-gray-500">Loading employees…</p> : error && staff.length === 0 ? <p className="py-8 text-center text-sm text-red-600">{error}</p> : null}
                {!loading && staff.length === 0 && !error ? <p className="py-8 text-center text-sm text-gray-500">No employee records are available.</p> : null}
                {!loading && staff.length > 0 ? (available.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">
                    {search || departmentFilter !== 'All Departments' ? 'No staff found for this department and search' : 'All staff are already enrolled'}
                  </p>
                ) : (
                  available.map(s => {
                    const isSelected = selected.includes(s.staffId);
                    const isHod = (s.userRole || '').toLowerCase() === 'hod' || /\bhead of department\b/i.test(s.role);
                    return (
                      <div
                        key={s.staffId}
                        onClick={() => toggle(s.staffId)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all border ${isSelected ? 'border-purple-400 bg-purple-50' : 'border-gray-100 hover:border-purple-200 hover:bg-gray-50'}`}
                      >
                        <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border-2 transition-all ${isSelected ? 'bg-purple-700 border-purple-700' : 'border-gray-300'}`}>
                          {isSelected && <i className="ri-check-line text-white text-xs"></i>}
                        </div>
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${isSelected ? 'bg-purple-700 text-white' : 'bg-purple-100 text-purple-700'}`}>
                          {s.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800">{s.name}</p>
                          <p className="text-xs text-gray-500">{s.dept} · {s.role}</p>
                        </div>
                        {isHod && <span className="rounded-full bg-purple-100 px-2 py-1 text-[10px] font-semibold text-purple-700">HOD</span>}
                        <span className="text-xs text-gray-400 flex-shrink-0">{s.staffId}</span>
                      </div>
                    );
                  })
                )) : null}
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
          <button onClick={onClose} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 cursor-pointer whitespace-nowrap">Cancel</button>
          {!isFull && (
              <button
              onClick={() => void handleConfirm()}
              disabled={selected.length === 0 || saving}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${selected.length > 0 ? 'text-white hover:opacity-90 cursor-pointer' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
              style={selected.length > 0 ? { background: '#b22698' } : {}}
            >
              {saving ? 'Saving…' : selected.length > 1 ? `Enroll ${selected.length} Staff` : 'Add to Program'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
