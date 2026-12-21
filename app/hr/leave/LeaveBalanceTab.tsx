'use client';
import { useState } from 'react';
import { EMPLOYEES, LEAVE_POLICIES, DEPARTMENTS, computeEmployeeBalance, getAvailableLeaveTypes } from './leaveData';
import { useLeaveStore } from '../../../lib/leaveStore';

export default function LeaveBalanceTab() {
  const [deptFilter, setDeptFilter] = useState('All Departments');
  const [selectedEmp, setSelectedEmp] = useState('E001');
  const { requests } = useLeaveStore();

  const filteredEmps = deptFilter === 'All Departments' ? EMPLOYEES : EMPLOYEES.filter(e => e.dept === deptFilter);
  const employee = EMPLOYEES.find(e => e.id === selectedEmp);
  const isIntern = employee?.employeeType === 'Intern';
  const gender = (employee?.gender || 'Male') as 'Male' | 'Female';
  const availableTypes = selectedEmp ? getAvailableLeaveTypes(gender, isIntern) : [];
  const empBalances = availableTypes.map(type => computeEmployeeBalance(selectedEmp, type, isIntern, requests));

  const exportCSV = () => {
    if (!employee) return;
    const rows = [
      ['Employee', 'Department', 'Leave Type', 'Total Entitlement', 'Taken', 'Remaining', 'Carryover'],
      ...empBalances.map(b => {
        const policy = LEAVE_POLICIES.find(p => p.type === b.type);
        return [employee.name, employee.dept, policy?.label || b.type, b.entitlement, b.taken, b.remaining, b.carryover];
      })
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leave-balance-${employee.name.replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <div className="col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Filter by Department</p>
            <select value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setSelectedEmp(''); }}
              className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs outline-none cursor-pointer pr-8">
              {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="overflow-y-auto max-h-[420px]">
            {filteredEmps.map(emp => (
              <button key={emp.id} onClick={() => setSelectedEmp(emp.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all cursor-pointer border-b border-gray-50 ${selectedEmp === emp.id ? 'bg-purple-50' : 'hover:bg-gray-50'}`}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: selectedEmp === emp.id ? '#b828a0' : '#9ca3af' }}>
                  {emp.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-700 truncate">{emp.name}</p>
                  <div className="flex items-center gap-1">
                    <p className="text-xs text-gray-400 truncate">{emp.dept}</p>
                    <span className={`text-xs px-1 rounded font-medium ${emp.employeeType === 'Intern' ? 'text-orange-600' : 'text-blue-600'}`}>
                      · {emp.employeeType}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="col-span-3 space-y-4">
          {!selectedEmp ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <div className="w-12 h-12 flex items-center justify-center mx-auto mb-3">
                <i className="ri-user-search-line text-4xl text-gray-300"></i>
              </div>
              <p className="text-gray-400">Select an employee to view their leave balance</p>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold" style={{ background: '#b828a0' }}>
                      {employee?.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800">{employee?.name}</h3>
                      <p className="text-xs text-gray-400">{employee?.position} · {employee?.dept}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${employee?.employeeType === 'Intern' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                      {employee?.employeeType}
                    </span>
                  </div>
                  <button onClick={exportCSV}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white cursor-pointer whitespace-nowrap"
                    style={{ background: '#b828a0' }}>
                    <i className="ri-download-line"></i> Export CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Leave Type</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Total Entitlement</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Taken</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Remaining</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Carryover</th>
                      </tr>
                    </thead>
                    <tbody>
                      {empBalances.map(bal => {
                        const policy = LEAVE_POLICIES.find(p => p.type === bal.type);
                        const pct = bal.entitlement > 0 ? Math.min(100, (bal.taken / bal.entitlement) * 100) : 0;
                        const isLow = bal.remaining <= 3 && bal.entitlement > 0;
                        return (
                          <tr key={bal.type} className="border-b border-gray-50 hover:bg-gray-50/50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: policy?.color + '20' }}>
                                  <i className={`${policy?.icon} text-xs`} style={{ color: policy?.color }}></i>
                                </div>
                                <span className="font-medium text-gray-700">{policy?.label || bal.type}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center font-semibold text-gray-700">
                              {bal.entitlement === 0 ? <span className="text-gray-400">Unlimited</span> : `${bal.entitlement} days`}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div>
                                <span className="font-semibold text-gray-700">{bal.taken} days</span>
                                {bal.entitlement > 0 && (
                                  <div className="w-16 bg-gray-100 rounded-full h-1 mx-auto mt-1">
                                    <div className="h-1 rounded-full" style={{ width: `${pct}%`, background: policy?.color }}></div>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-sm font-bold ${isLow ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {bal.entitlement === 0 ? '∞' : `${bal.remaining} days`}
                              </span>
                              {isLow && <p className="text-xs text-red-500 mt-0.5">Low balance</p>}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {bal.carryover > 0 ? (
                                <span className="text-sm font-semibold text-amber-600">{bal.carryover} days</span>
                              ) : (
                                <span className="text-xs text-gray-300">—</span>
                              )}
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
