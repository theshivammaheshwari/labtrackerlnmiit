import React, { useMemo, useState } from 'react';
import { X, Search, Monitor, Package, ArrowRight, User } from 'lucide-react';
import { DEFAULT_TOTAL_PCS, ECE_BENCH_EQUIPMENT, stationName } from '../utils/tracker';

export default function GlobalSearchModal({
  open,
  labs = [],
  onSelectResult,
  onClose,
}) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const list = [];

    for (const lab of labs) {
      const labType = lab.labType || 'computer';
      const totalPcs = lab.totalPcs || DEFAULT_TOTAL_PCS;
      const assets = lab.assets || {};

      // 1. Search Floor Map Stations & ECE Instruments
      for (let id = 1; id <= totalPcs; id++) {
        const a = assets[id];
        if (!a) continue;
        const stName = stationName(id, labType);
        const hay = [
          stName,
          a.assetCode,
          a.ip,
          a.cpuModel,
          a.cpuSerialNo,
          a.tftModel,
          a.tftSerialNo,
          a.billNo,
          a.vendor,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        let matched = hay.includes(q);
        let sub = [a.assetCode ? `Asset: ${a.assetCode}` : '', a.ip ? `IP: ${a.ip}` : '', a.cpuModel]
          .filter(Boolean)
          .join(' · ');

        if (!matched && labType === 'ece' && a.benchItems) {
          for (const eq of ECE_BENCH_EQUIPMENT) {
            const slot = a.benchItems[eq.code];
            if (!slot) continue;
            const eqHay = `${eq.code} ${eq.name} ${slot.assetNo || ''} ${slot.serialNo || ''} ${slot.model || ''}`.toLowerCase();
            if (eqHay.includes(q)) {
              matched = true;
              sub = `${eq.code} (${eq.name}) · ${[slot.assetNo, slot.serialNo, slot.model]
                .filter(Boolean)
                .join(' · ')}`;
              break;
            }
          }
        }

        if (matched) {
          list.push({
            key: `st_${lab.id}_${id}`,
            kind: 'station',
            labId: lab.id,
            labName: lab.name,
            title: stName,
            subtitle: sub || lab.location,
            pcId: id,
          });
        }
        if (list.length >= 40) break;
      }

      // 2. Search Inventory Items
      for (const item of Array.isArray(lab.inventory) ? lab.inventory : []) {
        const hay = [item.name, item.category, item.location, item.billNo, item.vendor]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (hay.includes(q)) {
          list.push({
            key: `inv_${lab.id}_${item.id}`,
            kind: 'inventory',
            labId: lab.id,
            labName: lab.name,
            title: item.name,
            subtitle: `${item.itemType || 'Non-Consumable'} · Qty: ${item.totalQty ?? 0}${
              item.location ? ` · ${item.location}` : ''
            }`,
          });
        }
        if (list.length >= 40) break;
      }

      // 3. Search Issued Loans (Roll No / Borrower)
      for (const loan of Array.isArray(lab.inventoryLoans) ? lab.inventoryLoans : []) {
        if (loan.status !== 'issued') continue;
        const hay = [loan.borrowerName, loan.rollNo, loan.itemName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (hay.includes(q)) {
          list.push({
            key: `loan_${lab.id}_${loan.id}`,
            kind: 'loan',
            labId: lab.id,
            labName: lab.name,
            title: `${loan.qty}× ${loan.itemName} (Issued)`,
            subtitle: `${loan.borrowerName || ''}${loan.rollNo ? ` (${loan.rollNo})` : ''}`,
          });
        }
        if (list.length >= 40) break;
      }
      if (list.length >= 40) break;
    }

    return list;
  }, [labs, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 bg-[#333545] text-white">
          <Search className="w-5 h-5 text-[#F84464] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across ALL labs: Asset Code, IP, Serial No, Component, Roll No..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-300 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
          {query.trim().length < 2 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Type at least 2 characters to search across all {labs.length} LNMIIT labs.
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No matches found for &quot;{query}&quot; across any lab.
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  onSelectResult(r);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 hover:bg-[#FFF0F3]/50 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-[#F5F5FA] text-[#333545] shrink-0">
                    {r.kind === 'station' ? (
                      <Monitor className="w-4 h-4 text-[#F84464]" />
                    ) : r.kind === 'loan' ? (
                      <User className="w-4 h-4 text-amber-600" />
                    ) : (
                      <Package className="w-4 h-4 text-[#1EA83C]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1F2533] truncate">{r.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{r.subtitle}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-[#333545]">
                    {r.labName}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
