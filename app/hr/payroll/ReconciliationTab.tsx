'use client';
import { useState } from 'react';
import { payrollConfirmations } from './payrollData';

const months = ['2026-04','2026-03','2026-02','2026-01','2025-12','2025-11'];

const reconciliationData = [
  { employeeId: 'EMP-00101', name: 'Alice Wanjiru Kamau', hrAmount: 127140, payrollAmount: 127140, variance: 0, status: 'Match' },
  { employeeId: 'EMP-00102', name: 'Brian Odhiambo Otieno', hrAmount: 109640, payrollAmount: 109640, variance: 0, status: 'Match' },
  { employeeId: 'EMP-00103', name: 'Catherine Njeri Mwangi', hrAmount: 214740, payrollAmount: 214740, variance: 0, status: 'Match' },
  { employeeId: 'EMP-00104', name: 'David Mwenda Kariuki', hrAmount: 71473, payrollAmount: 71473, variance: 0, status: 'Match' },
  { employeeId: 'EMP-00105', name: 'Esther Akinyi Ouma', hrAmount: 99240, payrollAmount: 96040, variance: 3200, status: 'Variance' },
  { employeeId: 'EMP-00106', name: 'Francis Kipchoge Mutai', hrAmount: 54840, payrollAmount: 54840, variance: 0, status: 'Match' },
  { employeeId: 'EMP-00107', name: 'Grace Wambui Ndungu', hrAmount: 123640, payrollAmount: 123640, variance: 0, status: 'Match' },
  { employeeId: 'EMP-00108', name: 'Hassan Omar Abdi', hrAmount: 71360, payrollAmount: 71360, variance: 0, status: 'Match' },
];

export default function ReconciliationTab() {
  const [selectedMonth, setSelectedMonth] = useState('2026-03');

  const totalHR = reconciliationData.reduce((s, r) => s + r.hrAmount, 0);
  const totalPayroll = reconciliationData.reduce((s, r) => s + r.payrollAmount, 0);
  const totalVariance = reconciliationData.reduce((s, r) => s + r.variance, 0);
  const variances = reconciliationData.filter(r => r.status === 'Variance').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">Payroll Reconciliation</h3>
          <p className="text-sm text-gray-500">Compare HR records vs payroll processed amounts</p>
        </div>
        <div className="flex gap-2 items-center">
          <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300 cursor-pointer pr-8">
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white text-gray-600 rounded-lg text-sm whitespace-nowrap cursor-pointer hover:bg-gray-50">
            <div className="w-4 h-4 flex items-center justify-center"><i className="ri-download-line text-sm"></i></div>
            Download Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">HR System Total</p>
          <p className="text-xl font-bold text-gray-800">KES {totalHR.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">Employees: {reconciliationData.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Payroll Processed</p>
          <p className="text-xl font-bold text-blue-700">KES {totalPayroll.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">As confirmed by payroll</p>
        </div>
        <div className={`rounded-xl border p-4 ${totalVariance === 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <p className="text-xs text-gray-500 mb-1">Total Variance</p>
          <p className={`text-xl font-bold ${totalVariance === 0 ? 'text-green-700' : 'text-red-700'}`}>KES {totalVariance.toLocaleString()}</p>
          <p className={`text-xs mt-1 ${totalVariance === 0 ? 'text-green-600' : 'text-red-500'}`}>{variances} record(s) with variance</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Match Rate</p>
          <p className="text-xl font-bold text-pink-600">{((reconciliationData.length - variances) / reconciliationData.length * 100).toFixed(1)}%</p>
          <p className="text-xs text-gray-400 mt-1">{reconciliationData.length - variances}/{reconciliationData.length} matched</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 py-3 text-gray-600 font-semibold">Employee</th>
              <th className="text-right px-4 py-3 text-gray-600 font-semibold">HR System (KES)</th>
              <th className="text-right px-4 py-3 text-gray-600 font-semibold">Payroll Processed (KES)</th>
              <th className="text-right px-4 py-3 text-gray-600 font-semibold">Variance (KES)</th>
              <th className="text-center px-4 py-3 text-gray-600 font-semibold">Result</th>
              <th className="text-center px-4 py-3 text-gray-600 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {reconciliationData.map((row, i) => (
              <tr key={row.employeeId} className={`border-b border-gray-100 hover:bg-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-800">{row.name}</p>
                  <p className="text-xs text-gray-400 font-mono">{row.employeeId}</p>
                </td>
                <td className="px-4 py-3 text-right font-mono text-gray-700">{row.hrAmount.toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-mono text-gray-700">{row.payrollAmount.toLocaleString()}</td>
                <td className={`px-4 py-3 text-right font-mono font-semibold ${row.variance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {row.variance > 0 ? `+${row.variance.toLocaleString()}` : '0'}
                </td>
                <td className="px-4 py-3 text-center">
                  {row.status === 'Match'
                    ? <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 w-fit mx-auto"><i className="ri-checkbox-circle-line text-xs"></i>Match</span>
                    : <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 w-fit mx-auto"><i className="ri-error-warning-line text-xs"></i>Variance</span>
                  }
                </td>
                <td className="px-4 py-3 text-center">
                  {row.variance > 0
                    ? <button className="text-xs text-pink-600 hover:underline cursor-pointer whitespace-nowrap">Investigate</button>
                    : <span className="text-xs text-gray-400">—</span>
                  }
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50 border-t-2 border-gray-300">
              <td className="px-4 py-3 font-bold text-gray-800">TOTAL</td>
              <td className="px-4 py-3 text-right font-mono font-bold text-gray-800">{totalHR.toLocaleString()}</td>
              <td className="px-4 py-3 text-right font-mono font-bold text-blue-700">{totalPayroll.toLocaleString()}</td>
              <td className={`px-4 py-3 text-right font-mono font-bold ${totalVariance > 0 ? 'text-red-600' : 'text-green-600'}`}>{totalVariance.toLocaleString()}</td>
              <td colSpan={2}></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">Payroll Confirmation Receipts</h3>
          <p className="text-xs text-gray-500">Receipts received back from payroll system after processing</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 py-3 text-gray-600 font-semibold">Receipt ID</th>
              <th className="text-left px-4 py-3 text-gray-600 font-semibold">Month</th>
              <th className="text-left px-4 py-3 text-gray-600 font-semibold">Run Date</th>
              <th className="text-right px-4 py-3 text-gray-600 font-semibold">Employees</th>
              <th className="text-right px-4 py-3 text-gray-600 font-semibold">Total Amount</th>
              <th className="text-left px-4 py-3 text-gray-600 font-semibold">GL Code</th>
              <th className="text-center px-4 py-3 text-gray-600 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {payrollConfirmations.map(c => (
              <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-pink-700 font-semibold">{c.id}</td>
                <td className="px-4 py-3 text-gray-700 font-medium">{c.month}</td>
                <td className="px-4 py-3 text-gray-600">{c.payrollRunDate}</td>
                <td className="px-4 py-3 text-right text-gray-700">{c.totalEmployees}</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-gray-800">KES {c.totalAmount.toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-xs text-gray-500">{c.glCode}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.status === 'Reconciled' ? 'bg-green-100 text-green-700' : c.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>{c.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
