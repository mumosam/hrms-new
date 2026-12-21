'use client';
import { useState } from 'react';
import FinanceLayout from '../../../components/FinanceLayout';
import { useLeaveStore } from '../../../lib/leaveStore';
import { LEAVE_POLICIES, DEPARTMENTS } from '../../hr/leave/leaveData';

export default function FinanceLeaveRecordsPage() {
  const { requests } = useLeaveStore();
  const [statusFilter, setStatusFilter] = useState('Approved');
  const [deptFilter, setDeptFilter] = useState('All Departments');
  const [search, setSearch] = useState('');

  const filtered = requests.filter(r => {
    const fs = statusFilter === 'All' || r.status === statusFilter;
    const fd = deptFilter === 'All Departments' || r.dept === deptFilter;
    const fq = !search || r.employee.toLowerCase().includes(search.toLowerCase()) || r.id.toLowerCase().includes(search.toLowerCase());
    return fs && fd && fq;
  });

  const exportCSV = () => {
    const rows = [
      ['Request ID', 'Employee', 'Department', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status', 'HOD Approver', 'HOS Approver', 'HR Approver', 'Approved Date'],
      ...filtered.map(r => [r.id, r.employee, r.dept, r.type, r.startDate, r.endDate, r.days, r.status,
        r.hodApprovedBy || '', r.hosApprovedBy || '', r.approvedBy || '', r.approvedOn || ''])
    ];
    const csv = rows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-leave-records-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalDays = filtered.reduce((s, r) => s + r.days, 0);

  return (
    <FinanceLayout title="Approved Leave Records">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Leave Records — Financial View</h2>
            <p className="text-sm text-gray-500">Read-only access to leave data for payroll and financial adjustments</p>
          </div>
          <button onClick={exportCSV}
            className="flex items-center gap-2 text-white px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap"
            style={{ background: '#78350f' }}>
            <i className="ri-download-line"></i> Export CSV
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-xs text-gray-400">Total Records</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">{filtered.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-xs text-gray-400">Total Leave Days</p>
            <p className="text-2xl font-bold" style={{ color: '#78350f' }}>{totalDays}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-xs text-gray-400">Fully Approved</p>
            <p className="text-2xl font-bold text-green-700">{requests.filter(r => r.status === 'Approved').length}</p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {['Approved', 'All', 'HOS Approved', 'Rejected'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap transition-all"
              style={statusFilter === s ? { background: '#78350f', color: '#fff' } : { background: '#f3f4f6', color: '#4b5563' }}>
              {s}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employee or ID..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm w-full outline-none" />
            </div>
            <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8 cursor-pointer">
              {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Request ID</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Dept</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Leave Type</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Period</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Days</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Full Approval Trail</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Final Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-12 text-gray-400">No records found</td></tr>
                )}
                {filtered.map(req => {
                  const policy = LEAVE_POLICIES.find(p => p.type === req.type);
                  const isApproved = req.status === 'Approved';
                  return (
                    <tr key={req.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-3 font-mono text-xs text-gray-500">{req.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{req.employee}</p>
                        <p className="text-xs text-gray-400">{req.position}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{req.dept}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ background: policy?.color }}></div>
                          <span className="text-gray-700 text-xs">{policy?.label}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {req.startDate} → {req.endDate}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-gray-800">{req.days}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${req.hodApprovedBy ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                            HOD {req.hodApprovedBy ? '✓' : '–'}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${req.hosApprovedBy ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                            HOS {req.hosApprovedBy ? '✓' : '–'}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${req.approvedBy ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                            HR {req.approvedBy ? '✓' : '–'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${isApproved ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {req.status}
                        </span>
                        {req.approvedOn && <p className="text-xs text-gray-400 mt-0.5">{req.approvedOn}</p>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-2 border-t border-gray-50 bg-gray-50/30">
            <p className="text-xs text-gray-400">Showing {filtered.length} records · Total: {totalDays} leave days</p>
          </div>
        </div>
      </div>
    </FinanceLayout>
  );
}
