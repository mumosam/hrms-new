'use client';
import { useState } from 'react';
import { candidates, talentPool, Candidate, sourceColors } from './recruitmentData';

export default function TalentPoolTab() {
  const allPoolCandidates = [...candidates.filter(c => c.talentPool), ...talentPool];
  const [search, setSearch] = useState('');
  const [filterTag, setFilterTag] = useState('All');

  const allTags = Array.from(new Set(allPoolCandidates.flatMap(c => c.talentPoolTags || [])));

  const filtered = allPoolCandidates.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.skills.some(s => s.toLowerCase().includes(search.toLowerCase())) || c.jobTitle.toLowerCase().includes(search.toLowerCase());
    const matchTag = filterTag === 'All' || (c.talentPoolTags || []).includes(filterTag);
    return matchSearch && matchTag;
  });

  return (
    <div>
      <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 mb-5 flex items-start gap-3">
        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-purple-100">
          <i className="ri-bookmark-fill text-purple-600 text-sm"></i>
        </div>
        <div>
          <div className="text-sm font-semibold text-purple-800 mb-0.5">Talent Pool — {allPoolCandidates.length} candidates saved</div>
          <p className="text-xs text-purple-600">High-quality candidates saved for future roles. They will be notified automatically when a matching position opens.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex-1 min-w-64 relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center">
            <i className="ri-search-line text-gray-400 text-sm"></i>
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, skills, position..." className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-300" />
        </div>
        <select value={filterTag} onChange={e => setFilterTag(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300 pr-8">
          <option value="All">All Tags</option>
          {allTags.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {filtered.map(candidate => (
          <div key={candidate.id} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ background: '#b828a0' }}>
                {candidate.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-gray-800 truncate">{candidate.name}</div>
                <div className="text-xs text-gray-500 truncate">{candidate.currentRole}</div>
                <div className="text-xs text-gray-400 truncate">{candidate.currentCompany}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              <span>{candidate.yearsExperience} yrs exp</span>
              <span>·</span>
              <span>{candidate.location}</span>
            </div>
            {candidate.expectedSalary && (
              <div className="text-xs text-gray-500 mb-2">Expected: KES {candidate.expectedSalary.toLocaleString()}</div>
            )}
            <div className="flex flex-wrap gap-1 mb-3">
              {candidate.skills.slice(0, 3).map(skill => (
                <span key={skill} className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{skill}</span>
              ))}
              {candidate.skills.length > 3 && <span className="text-xs text-gray-400">+{candidate.skills.length - 3}</span>}
            </div>
            {candidate.talentPoolTags && candidate.talentPoolTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {candidate.talentPoolTags.map(tag => (
                  <span key={tag} className="bg-purple-50 text-purple-600 border border-purple-100 px-2 py-0.5 rounded-full text-xs">{tag}</span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sourceColors[candidate.source] || 'bg-gray-100 text-gray-600'}`}>{candidate.source}</span>
              <span className="text-xs text-gray-400 ml-auto">Applied {candidate.appliedDate}</span>
            </div>
            <div className="flex gap-1 mt-3 pt-3 border-t border-gray-50">
              <button className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 cursor-pointer">
                <div className="w-3 h-3 flex items-center justify-center"><i className="ri-user-line text-xs"></i></div>
                Profile
              </button>
              <button className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs text-white cursor-pointer" style={{ background: '#b828a0' }}>
                <div className="w-3 h-3 flex items-center justify-center"><i className="ri-play-circle-line text-xs"></i></div>
                Reactivate
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-3 text-center py-10 text-gray-400 text-sm">No candidates in talent pool matching filters</div>
        )}
      </div>
    </div>
  );
}
