import React, { useMemo, useState } from 'react';
import {
  X,
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  RotateCcw,
} from 'lucide-react';
import { DEFAULT_TOTAL_PCS, LAB_TYPES, stationName } from '../utils/tracker';
import { downloadAuditReportPdf } from '../utils/pdfRegisters';

export default function AuditModal({
  open,
  lab,
  totalPcs = DEFAULT_TOTAL_PCS,
  labType = 'computer',
  assetsMap = {},
  inventory = [],
  auditState = {},
  onSaveAudit,
  onClose,
  onToast,
}) {
  const [filterKind, setFilterKind] = useState('all'); // 'all' | 'station' | 'inventory'
  const [search, setSearch] = useState('');

  const itemsMap = auditState?.items || {};
  const auditYear = auditState?.year || String(new Date().getFullYear());
  const unitLabel = LAB_TYPES[labType]?.unitLabel || 'PC';

  const auditRows = useMemo(() => {
    const list = [];
    for (let id = 1; id <= totalPcs; id++) {
      const key = `station_${id}`;
      const asset = assetsMap[id] || {};
      const st = itemsMap[key] || {};
      list.push({
        key,
        kind: unitLabel,
        group: 'station',
        name: stationName(id, labType),
        meta: [asset.assetCode ? `Asset: ${asset.assetCode}` : '', asset.ip ? `IP: ${asset.ip}` : '']
          .filter(Boolean)
          .join(' · '),
        status: st.status || 'pending',
        remarks: st.remarks || '',
        checkedAt: st.checkedAt || '',
      });
    }
    for (const inv of inventory) {
      const key = `inv_${inv.id}`;
      const st = itemsMap[key] || {};
      list.push({
        key,
        kind: inv.itemType || 'Inventory',
        group: 'inventory',
        name: inv.name || '',
        meta: `Qty: ${inv.totalQty ?? 0}${inv.location ? ` · ${inv.location}` : ''}`,
        status: st.status || 'pending',
        remarks: st.remarks || '',
        checkedAt: st.checkedAt || '',
      });
    }
    return list;
  }, [totalPcs, labType, unitLabel, assetsMap, inventory, itemsMap]);

  const counts = useMemo(() => {
    const c = { verified: 0, missing: 0, damaged: 0, pending: 0 };
    for (const r of auditRows) {
      c[r.status] = (c[r.status] || 0) + 1;
    }
    return c;
  }, [auditRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditRows.filter((r) => {
      if (filterKind !== 'all' && r.group !== filterKind) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || r.meta.toLowerCase().includes(q);
    });
  }, [auditRows, filterKind, search]);

  if (!open || !lab) return null;

  const setItemStatus = (key, status, remarks = undefined) => {
    const prev = itemsMap[key] || {};
    const nextItems = {
      ...itemsMap,
      [key]: {
        status,
        remarks: remarks !== undefined ? remarks : prev.remarks || '',
        checkedAt: new Date().toISOString(),
      },
    };
    onSaveAudit({
      year: auditYear,
      updatedAt: new Date().toISOString(),
      items: nextItems,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Physical Stock Verification (Audit Mode)
              </h2>
              <p className="text-xs text-slate-300">
                {lab.name} · Cycle {auditYear} · {counts.verified}/{auditRows.length} Verified
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close audit modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 flex-1 overflow-y-auto">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Verified ✓</span>
              <div className="mt-1 text-xl font-bold font-mono text-[#1EA83C]">{counts.verified}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Pending</span>
              <div className="mt-1 text-xl font-bold font-mono text-slate-600">{counts.pending}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Missing</span>
              <div className="mt-1 text-xl font-bold font-mono text-amber-600">{counts.missing}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Damaged</span>
              <div className="mt-1 text-xl font-bold font-mono text-[#D91B42]">{counts.damaged}</div>
            </div>
          </div>

          {/* Controls */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PC, Bench, or Item..."
                className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs text-[#1F2533] w-52"
              />
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#F5F5FA] border border-slate-200 text-xs">
                {[
                  { id: 'all', label: `All (${auditRows.length})` },
                  { id: 'station', label: `${unitLabel}s (${totalPcs})` },
                  { id: 'inventory', label: `Inventory (${inventory.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilterKind(t.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                      filterKind === t.id ? 'bg-[#333545] text-white' : 'text-slate-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm('Reset all audit statuses to Pending for a new audit cycle?')) {
                    return;
                  }
                  onSaveAudit({
                    year: String(new Date().getFullYear()),
                    updatedAt: new Date().toISOString(),
                    items: {},
                  });
                  onToast('Audit checklist reset for new cycle.');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Cycle
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadAuditReportPdf(lab, auditRows, { year: auditYear });
                  onToast('Official Physical Audit Report (PDF) downloaded!');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#333545] hover:bg-[#F84464] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Audit Report (PDF)
              </button>
            </div>
          </div>

          {/* Checklist Table */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#333545] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-2 px-3 border-r border-white/10 w-10 text-center">#</th>
                    <th className="py-2 px-3 border-r border-white/10">Type</th>
                    <th className="py-2 px-3 border-r border-white/10">Asset / Component</th>
                    <th className="py-2 px-3 border-r border-white/10">Details</th>
                    <th className="py-2 px-3 border-r border-white/10 text-center">Verification Status</th>
                    <th className="py-2 px-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((row, idx) => (
                    <tr key={row.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5FA]/60'}>
                      <td className="py-2 px-3 border-r border-slate-200 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-600">
                        {row.kind}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200 font-bold text-[#1F2533]">
                        {row.name}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200 text-[11px] font-mono text-slate-500">
                        {row.meta || '—'}
                      </td>
                      <td className="py-2 px-3 border-r border-slate-200">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setItemStatus(row.key, 'verified')}
                            className={`px-2 py-1 rounded text-[10px] font-bold border flex items-center gap-1 ${
                              row.status === 'verified'
                                ? 'bg-[#1EA83C] text-white border-[#1EA83C]'
                                : 'bg-white text-slate-600 border-slate-300 hover:border-[#1EA83C]'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemStatus(row.key, 'missing')}
                            className={`px-2 py-1 rounded text-[10px] font-bold border flex items-center gap-1 ${
                              row.status === 'missing'
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-white text-slate-600 border-slate-300 hover:border-amber-400'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Missing
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemStatus(row.key, 'damaged')}
                            className={`px-2 py-1 rounded text-[10px] font-bold border flex items-center gap-1 ${
                              row.status === 'damaged'
                                ? 'bg-[#F84464] text-white border-[#F84464]'
                                : 'bg-white text-slate-600 border-slate-300 hover:border-[#F84464]'
                            }`}
                          >
                            <XCircle className="w-3 h-3" />
                            Damaged
                          </button>
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          defaultValue={row.remarks}
                          onBlur={(e) => {
                            if (e.target.value !== row.remarks) {
                              setItemStatus(row.key, row.status, e.target.value.trim());
                            }
                          }}
                          placeholder="Add remark..."
                          className="w-full rounded border border-slate-200 bg-[#F5F5FA] px-2 py-1 text-[11px] text-[#1F2533] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#F84464]/40"
                        />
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
