import React, { useState } from 'react';
import { CalendarRange, ChevronDown, X } from 'lucide-react';
import {
  getAcademicSessionOptions,
  getYearOptions,
  resolveDateFilterBounds,
} from '../utils/tracker';

export default function ExportFilterBar({ value, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const sessionOptions = getAcademicSessionOptions();
  const yearOptions = getYearOptions();
  const bounds = resolveDateFilterBounds(value);

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 font-bold text-[#333545]">
            <CalendarRange className="w-4 h-4 text-[#F84464]" />
            <span>Log &amp; PDF Period:</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#F5F5FA] border border-slate-200 text-[11px] font-semibold text-[#1F2533]">
            {bounds ? bounds.label : 'Complete Data (Start – Today)'}
          </span>
          {bounds && (
            <button
              type="button"
              onClick={() => onChange({ ...value, mode: 'all' })}
              className="px-2 py-0.5 rounded-full bg-[#FFF0F3] border border-[#F84464]/40 text-[11px] font-semibold text-[#D91B42] inline-flex items-center gap-1"
              title="Reset to Complete Data"
            >
              <span>Reset</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-[#F5F5FA] hover:border-[#F84464] text-[11px] font-semibold text-[#1F2533] flex items-center gap-1 transition-colors"
        >
          <span>{expanded ? 'Hide Filter' : 'Filter Period'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {expanded && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-[#F5F5FA] border border-slate-200">
            {[
              { id: 'all', label: 'Complete Data (Start – Today)' },
              { id: 'session', label: 'Session (1 Aug – 31 Jul)' },
              { id: 'year', label: 'Year-Wise' },
              { id: 'range', label: 'Date Range' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ ...value, mode: m.id })}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  value.mode === m.id
                    ? 'bg-[#333545] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#1F2533]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {value.mode === 'session' && (
            <select
              value={value.session}
              onChange={(e) => onChange({ ...value, session: e.target.value })}
              className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1 text-xs font-semibold text-[#1F2533]"
            >
              {sessionOptions.map((s) => (
                <option key={s} value={s}>
                  Session {s} (1 Aug – 31 Jul)
                </option>
              ))}
            </select>
          )}

          {value.mode === 'year' && (
            <select
              value={value.year}
              onChange={(e) => onChange({ ...value, year: e.target.value })}
              className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1 text-xs font-semibold text-[#1F2533]"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  Year {y} (Jan – Dec)
                </option>
              ))}
            </select>
          )}

          {value.mode === 'range' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="date"
                value={value.fromDate}
                onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-2 py-1 text-xs text-[#1F2533]"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={value.toDate}
                onChange={(e) => onChange({ ...value, toDate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-2 py-1 text-xs text-[#1F2533]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
