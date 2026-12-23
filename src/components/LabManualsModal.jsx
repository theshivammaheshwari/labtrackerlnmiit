import React, { useMemo, useState } from 'react';
import {
  X,
  BookOpen,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  Lock,
} from 'lucide-react';
import { safeHttpUrl } from '../utils/tracker';

const SEMESTERS = [
  'Odd Sem',
  'Even Sem',
  'Summer Term',
  'Sem 1',
  'Sem 2',
  'Sem 3',
  'Sem 4',
  'Sem 5',
  'Sem 6',
  'Sem 7',
  'Sem 8',
];

function getDefaultAcademicYear() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const start = m >= 7 ? y : y - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

export default function LabManualsModal({
  open,
  lab,
  canEdit = false,
  onClose,
  onSaveManuals,
  onToast,
}) {
  const [courseName, setCourseName] = useState('');
  const [semester, setSemester] = useState('Odd Sem');
  const [academicYear, setAcademicYear] = useState(getDefaultAcademicYear);
  const [driveUrl, setDriveUrl] = useState('');
  const [notes, setNotes] = useState('');

  const [search, setSearch] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterSem, setFilterSem] = useState('');

  const manuals = useMemo(
    () => (Array.isArray(lab?.labManuals) ? lab.labManuals : []),
    [lab?.labManuals]
  );

  const yearsList = useMemo(() => {
    const set = new Set(manuals.map((m) => (m.academicYear || '').trim()).filter(Boolean));
    return [...set].sort().reverse();
  }, [manuals]);

  const filteredManuals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return manuals.filter((m) => {
      if (filterYear && (m.academicYear || '') !== filterYear) return false;
      if (filterSem && (m.semester || '') !== filterSem) return false;
      if (q) {
        const hay = `${m.courseName || ''} ${m.semester || ''} ${m.academicYear || ''} ${
          m.notes || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [manuals, search, filterYear, filterSem]);

  if (!open || !lab) return null;

  const handleAddManual = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    const validUrl = safeHttpUrl(driveUrl.trim());
    if (!validUrl) {
      onToast?.('Please enter a valid Google Drive URL (starting with https:// or http://).');
      return;
    }
    const entry = {
      id: `man_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      courseName: courseName.trim(),
      semester: semester.trim(),
      academicYear: academicYear.trim(),
      driveUrl: validUrl,
      notes: notes.trim(),
      addedAt: new Date().toISOString(),
      addedBy: lab.ownerName || 'Lab In-Charge',
    };
    await onSaveManuals([entry, ...manuals]);
    setCourseName('');
    setDriveUrl('');
    setNotes('');
  };

  const handleDeleteManual = async (id) => {
    if (!canEdit) return;
    if (!window.confirm('Remove this Lab Manual link?')) return;
    await onSaveManuals(manuals.filter((m) => m.id !== id));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Lab Manuals Repository</h2>
              <p className="text-xs text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-300" />
                {lab.name} · Visible only to Verified Faculty, Staff &amp; Lab Owners
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close lab manuals modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Add Lab Manual Form (Lab Owner / Assigned Staff / Admin Only) */}
          {canEdit && (
            <form
              onSubmit={handleAddManual}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#F84464]" />
                Add New Lab Manual (Google Drive Link)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Course Name / Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS-201 Computer Networks Lab"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Semester *
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold focus:bg-white focus:outline-none"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026-27"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono font-semibold focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Google Drive Link *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/..."
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Notes / Version (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Updated Lab Manual + Experiment List"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs sm:text-sm font-bold text-white shadow-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Add Lab Manual
                </button>
              </div>
            </form>
          )}

          {/* Filter Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by course name or notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] pl-9 pr-3 py-1.5 text-xs sm:text-sm focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs font-semibold text-[#1F2533]"
            >
              <option value="">All Academic Years</option>
              {yearsList.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={filterSem}
              onChange={(e) => setFilterSem(e.target.value)}
              className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs font-semibold text-[#1F2533]"
            >
              <option value="">All Semesters</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Manuals List */}
          {filteredManuals.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-[#1F2533]">No Lab Manuals Found</p>
              <p className="text-xs text-slate-500">
                {canEdit
                  ? 'Add your course lab manual Google Drive links above for faculty & staff.'
                  : 'The lab owner has not uploaded any lab manuals for this lab yet.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredManuals.map((m) => {
                const url = safeHttpUrl(m.driveUrl);
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm sm:text-base font-bold text-[#1F2533] leading-snug">
                          {m.courseName}
                        </h4>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleDeleteManual(m.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3] shrink-0"
                            title="Delete manual"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#333545] text-white text-[11px] font-bold">
                          {m.academicYear}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F3] border border-[#F84464]/40 text-[#D91B42] text-[11px] font-bold">
                          {m.semester}
                        </span>
                      </div>

                      {m.notes && (
                        <p className="text-xs text-slate-600 bg-[#F5F5FA] rounded-lg px-2.5 py-1.5 border border-slate-200">
                          {m.notes}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        Added {m.addedAt ? new Date(m.addedAt).toLocaleDateString('en-IN') : ''}
                      </span>
                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Manual (Drive)
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
