import React, { useMemo, useState } from 'react';
import {
  X,
  Building2,
  Monitor,
  AlertTriangle,
  Package,
  Clock,
  ArrowRight,
  CalendarClock,
} from 'lucide-react';
import {
  DEFAULT_TOTAL_PCS,
  LAB_TYPES,
  computeItemPricing,
  stationName,
} from '../utils/tracker';

export default function AllLabsOverviewModal({
  open,
  labs = [],
  onSelectLab,
  onClose,
}) {
  const [deptFilter, setDeptFilter] = useState('');

  const departments = useMemo(() => {
    const set = new Set(labs.map((l) => (l.department || '').trim()).filter(Boolean));
    return [...set].sort();
  }, [labs]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const plus30Str = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const labSummaries = useMemo(() => {
    return labs
      .filter((l) => !deptFilter || (l.department || '').trim() === deptFilter)
      .map((lab) => {
        const labType = lab.labType || 'computer';
        const totalPcs = lab.totalPcs || DEFAULT_TOTAL_PCS;
        const records = lab.records || {};
        const counts = { ok: 0, open: 0, progress: 0, resolved: 0, reserved: 0 };
        for (let id = 1; id <= totalPcs; id++) {
          const st = records[id]?.status || 'ok';
          counts[st] = (counts[st] || 0) + 1;
        }

        const inventory = Array.isArray(lab.inventory) ? lab.inventory : [];
        let inventoryValue = 0;
        for (const item of inventory) {
          inventoryValue += computeItemPricing(item).grandTotal;
        }

        const loans = Array.isArray(lab.inventoryLoans) ? lab.inventoryLoans : [];
        const overdueLoans = loans.filter(
          (ln) => ln.status === 'issued' && ln.dueDate && ln.dueDate < todayStr
        );

        const assets = lab.assets || {};
        const calibDueStations = [];
        for (let id = 1; id <= totalPcs; id++) {
          const dt = assets[id]?.nextCalibrationDate;
          if (dt && dt <= plus30Str) {
            calibDueStations.push({
              station: stationName(id, labType),
              date: dt,
              overdue: dt <= todayStr,
            });
          }
        }

        return {
          lab,
          labType,
          totalPcs,
          counts,
          inventoryCount: inventory.length,
          inventoryValue,
          overdueLoans,
          calibDueStations,
        };
      });
  }, [labs, deptFilter, todayStr, plus30Str]);

  const totals = useMemo(() => {
    let stations = 0;
    let healthy = 0;
    let openIssues = 0;
    let inventoryValue = 0;
    let overdueLoans = 0;
    let calibDue = 0;
    for (const s of labSummaries) {
      stations += s.totalPcs;
      healthy += s.counts.ok;
      openIssues += s.counts.open + s.counts.progress;
      inventoryValue += s.inventoryValue;
      overdueLoans += s.overdueLoans.length;
      calibDue += s.calibDueStations.length;
    }
    return {
      labsCount: labSummaries.length,
      stations,
      healthy,
      healthyPct: stations > 0 ? Math.round((healthy / stations) * 100) : 0,
      openIssues,
      inventoryValue,
      overdueLoans,
      calibDue,
    };
  }, [labSummaries]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                LNMIIT Central Lab Portal — All Labs Overview
              </h2>
              <p className="text-xs text-slate-300">
                Institute-wide Health, Inventory Valuation &amp; Compliance Alerts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close overview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Department Filter */}
          {departments.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Department:
              </span>
              <button
                type="button"
                onClick={() => setDeptFilter('')}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  deptFilter === ''
                    ? 'bg-[#333545] text-white border-[#333545]'
                    : 'bg-white text-slate-600 border-slate-300 hover:border-[#F84464]'
                }`}
              >
                All ({labs.length})
              </button>
              {departments.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDeptFilter(d)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    deptFilter === d
                      ? 'bg-[#F84464] text-white border-[#F84464]'
                      : 'bg-white text-slate-600 border-slate-300 hover:border-[#F84464]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Active Labs</span>
              <div className="mt-1 text-2xl font-bold font-mono text-[#333545]">{totals.labsCount}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Total Stations</span>
              <div className="mt-1 text-2xl font-bold font-mono text-[#1F2533]">{totals.stations}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Overall Healthy</span>
              <div className="mt-1 text-2xl font-bold font-mono text-[#1EA83C]">
                {totals.healthyPct}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Active Issues</span>
              <div className="mt-1 text-2xl font-bold font-mono text-[#F84464]">
                {totals.openIssues}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Stock Value (Incl. GST)</span>
              <div className="mt-1 text-xl font-bold font-mono text-[#1F2533]">
                ₹{Math.round(totals.inventoryValue).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Overdue / Calib Due</span>
              <div className="mt-1 text-2xl font-bold font-mono text-amber-600">
                {totals.overdueLoans + totals.calibDue}
              </div>
            </div>
          </div>

          {/* All Labs Table */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#333545] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3 border-r border-white/10">Lab &amp; Location</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Dept / Type</th>
                    <th className="py-2.5 px-3 border-r border-white/10">In-Charge</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Stations</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Healthy</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Open / Prog.</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Inventory Value</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-center">Alerts</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {labSummaries.map((s, idx) => (
                    <tr
                      key={s.lab.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5FA]/70'
                      } hover:bg-[#FFF0F3]/40 transition-colors`}
                    >
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <div className="font-bold text-[#1F2533]">{s.lab.name}</div>
                        <div className="text-[11px] text-slate-500">{s.lab.location}</div>
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-bold text-[#333545] mr-1">
                          {s.lab.department || 'LNMIIT'}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {LAB_TYPES[s.labType]?.pluralLabel || 'PCs'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-700">
                        {s.lab.ownerName || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#1F2533]">
                        {s.totalPcs}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#1EA83C]">
                        {s.counts.ok}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#D91B42]">
                        {s.counts.open + s.counts.progress}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-semibold text-[#1F2533]">
                        <div>₹{Math.round(s.inventoryValue).toLocaleString('en-IN')}</div>
                        <div className="text-[10px] text-slate-400">{s.inventoryCount} item(s)</div>
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center">
                        <div className="flex flex-wrap justify-center gap-1">
                          {s.overdueLoans.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-[10px] font-bold text-amber-800 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {s.overdueLoans.length} Overdue
                            </span>
                          )}
                          {s.calibDueStations.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF0F3] border border-[#F84464]/40 text-[10px] font-bold text-[#D91B42] inline-flex items-center gap-1">
                              <CalendarClock className="w-3 h-3" />
                              {s.calibDueStations.length} Calib
                            </span>
                          )}
                          {s.overdueLoans.length === 0 && s.calibDueStations.length === 0 && (
                            <span className="text-[11px] text-slate-400">Clear</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLab(s.lab.id);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#333545] hover:bg-[#F84464] text-[11px] font-semibold text-white inline-flex items-center gap-1 transition-colors"
                        >
                          Open
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
