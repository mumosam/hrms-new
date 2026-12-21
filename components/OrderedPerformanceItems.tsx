'use client';

import { ReactNode, useMemo, useState } from 'react';

type OrderedPerformanceItemsProps<T> = {
  items: T[];
  getId: (item: T) => string;
  getTitle: (item: T) => string;
  getSummary?: (item: T) => string;
  getStatus?: (item: T) => string;
  getDate?: (item: T) => string | Date | null | undefined;
  emptyMessage?: string;
  renderItem: (item: T, index: number) => ReactNode;
};

/** Displays performance records as a sorted, selectable register instead of a wall of cards. */
export default function OrderedPerformanceItems<T>({
  items, getId, getTitle, getSummary, getStatus, getDate, emptyMessage, renderItem,
}: OrderedPerformanceItemsProps<T>) {
  const [selectedId, setSelectedId] = useState('');
  const ordered = useMemo(() => [...items].sort((left, right) => {
    const leftDate = getDate?.(left);
    const rightDate = getDate?.(right);
    const leftTime = leftDate ? new Date(leftDate).getTime() : Number.NaN;
    const rightTime = rightDate ? new Date(rightDate).getTime() : Number.NaN;
    if (Number.isFinite(leftTime) && Number.isFinite(rightTime) && leftTime !== rightTime) return leftTime - rightTime;
    if (Number.isFinite(leftTime) !== Number.isFinite(rightTime)) return Number.isFinite(leftTime) ? -1 : 1;
    return getTitle(left).localeCompare(getTitle(right), undefined, { numeric: true, sensitivity: 'base' });
  }), [items, getDate, getTitle]);
  const selected = ordered.find(item => getId(item) === selectedId) || ordered[0];

  if (!ordered.length || !selected) return <p className="py-5 text-center text-sm text-gray-400">{emptyMessage || 'No records yet.'}</p>;

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr><th className="px-3 py-2.5">#</th><th className="px-3 py-2.5">Record</th><th className="px-3 py-2.5">Details</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Period</th><th className="px-3 py-2.5">View</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ordered.map((item, index) => {
              const id = getId(item);
              const date = getDate?.(item);
              const period = date ? new Date(date).toLocaleDateString() : '—';
              const active = getId(selected) === id;
              return <tr key={id} className={active ? 'bg-purple-50/70' : 'hover:bg-gray-50'}>
                <td className="px-3 py-2.5 text-gray-500">{index + 1}</td>
                <td className="px-3 py-2.5 font-medium text-gray-800">{getTitle(item)}</td>
                <td className="max-w-sm truncate px-3 py-2.5 text-gray-600">{getSummary?.(item) || '—'}</td>
                <td className="px-3 py-2.5 text-gray-600">{getStatus?.(item) || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-gray-600">{period}</td>
                <td className="px-3 py-2.5"><button type="button" onClick={() => setSelectedId(id)} aria-pressed={active} className="rounded-md border border-purple-200 px-3 py-1 text-xs font-semibold text-purple-700 hover:bg-purple-100">{active ? 'Viewing' : 'View'}</button></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      {selected && <div className="min-w-0">{renderItem(selected, ordered.indexOf(selected))}</div>}
    </div>
  );
}
