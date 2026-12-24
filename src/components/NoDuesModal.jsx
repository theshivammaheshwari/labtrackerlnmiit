import React, { useMemo, useState } from 'react';
import { X, FileCheck2, Search, CheckCircle2, AlertTriangle, Download } from 'lucide-react';
import { downloadNoDuesPdf } from '../utils/pdfRegisters';

export default function NoDuesModal({
  open,
  labs = [],
  defaultRollNo = '',
  defaultName = '',
  defaultDept = 'LNMIIT',
  onClose,
  onToast,
}) {
  const [rollNo, setRollNo] = useState(defaultRollNo);
  const [queryRoll, setQueryRoll] = useState(defaultRollNo);

  const normalized = queryRoll.trim().toUpperCase();

  const checkResult = useMemo(() => {
    if (!normalized) return null;
    let totalPending = 0;
    let totalDamaged = 0;
    let totalReturned = 0;
    let detectedName = defaultName || '';
    const perLab = [];

    for (const lab of labs) {
      const loans = Array.isArray(lab.inventoryLoans) ? lab.inventoryLoans : [];
      const matching = loans.filter(
        (ln) => String(ln.rollNo || '').trim().toUpperCase() === normalized
      );
      const btpKits = Array.isArray(lab.btpKits) ? lab.btpKits : [];
      const matchingKits = btpKits.filter((kit) =>
        (kit.students || []).some(
          (st) => String(st.rollNo || '').trim().toUpperCase() === normalized
        )
      );
      const kitPending = matchingKits
        .filter((k) => k.status === 'issued')
        .map((k) => ({
          itemName: `BTP Kit: ${k.projectTitle}`,
          qty: 1,
          issueDate: k.issueDate,
          notes: k.componentsSummary,
        }));
      const kitDamaged = matchingKits
        .filter((k) => k.status === 'damaged')
        .map((k) => ({
          itemName: `BTP Kit: ${k.projectTitle}`,
          qty: 1,
          notes: k.remarks || k.componentsSummary,
        }));

      const pending = [...matching.filter((ln) => ln.status === 'issued'), ...kitPending];
      const damaged = [...matching.filter((ln) => ln.status === 'damaged'), ...kitDamaged];
      const returned = [
        ...matching.filter((ln) => ln.status === 'returned'),
        ...matchingKits.filter((k) => k.status === 'returned'),
      ];
      if (!detectedName && matching[0]?.borrowerName) {
        detectedName = matching[0].borrowerName;
      }
      if (!detectedName && matchingKits[0]) {
        const stu = (matchingKits[0].students || []).find(
          (s) => String(s.rollNo || '').trim().toUpperCase() === normalized
        );
        if (stu?.name) detectedName = stu.name;
      }
      totalPending += pending.length;
      totalDamaged += damaged.length;
      totalReturned += returned.length;
      perLab.push({
        labId: lab.id,
        labName: lab.name,
        department: lab.department || 'LNMIIT',
        pendingCount: pending.length,
        damagedCount: damaged.length,
        pendingItems: pending,
        damagedItems: damaged,
      });
    }

    return {
      rollNo: normalized,
      studentName: detectedName,
      totalPending,
      totalDamaged,
      totalReturned,
      isCleared: totalPending === 0 && totalDamaged === 0,
      perLab,
    };
  }, [labs, normalized, defaultName]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Student Lab No-Dues Verification
              </h2>
              <p className="text-xs text-slate-300">
                Check pending or damaged items across all {labs.length} LNMIIT Labs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close no dues modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 flex-1 overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQueryRoll(rollNo.trim().toUpperCase());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              required
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="Enter Student Roll No (e.g. 22UCS001)..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono uppercase text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#F84464] hover:bg-[#E03554] text-xs font-bold text-white flex items-center gap-1.5 shadow-sm"
            >
              <Search className="w-4 h-4" />
              Check All Labs
            </button>
          </form>

          {checkResult && (
            <>
              <div
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  checkResult.isCleared
                    ? 'border-[#1EA83C]/40 bg-emerald-50 text-emerald-900'
                    : 'border-[#F84464]/40 bg-[#FFF0F3] text-[#D91B42]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {checkResult.isCleared ? (
                    <CheckCircle2 className="w-7 h-7 text-[#1EA83C] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-7 h-7 text-[#F84464] shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-extrabold font-mono">
                      {checkResult.rollNo}
                      {checkResult.studentName ? ` · ${checkResult.studentName}` : ''}
                    </div>
                    <div className="text-xs font-semibold">
                      {checkResult.isCleared
                        ? `NO DUES — Cleared across all ${labs.length} labs (${checkResult.totalReturned} returned)`
                        : `${checkResult.totalPending} pending return(s), ${checkResult.totalDamaged} damaged item(s)`}
                    </div>
                  </div>
                </div>

                {checkResult.isCleared && (
                  <button
                    type="button"
                    onClick={() => {
                      downloadNoDuesPdf(
                        {
                          rollNo: checkResult.rollNo,
                          name: checkResult.studentName,
                          department: defaultDept,
                        },
                        checkResult.perLab
                      );
                      onToast && onToast('Official Lab No-Dues Certificate (PDF) downloaded!');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-bold text-white flex items-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    No-Dues Certificate (PDF)
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#333545] text-white text-[11px] uppercase">
                      <th className="py-2 px-3 border-r border-white/10">Lab</th>
                      <th className="py-2 px-3 border-r border-white/10 text-center">Pending</th>
                      <th className="py-2 px-3 border-r border-white/10 text-center">Damaged</th>
                      <th className="py-2 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {checkResult.perLab.map((r) => {
                      const ok = r.pendingCount === 0 && r.damagedCount === 0;
                      return (
                        <tr key={r.labId} className="bg-white">
                          <td className="py-2.5 px-3 border-r border-slate-200">
                            <div className="font-bold text-[#1F2533]">{r.labName}</div>
                            <div className="text-[10px] text-slate-400">{r.department}</div>
                            {!ok && (
                              <div className="mt-1 text-[11px] text-[#D91B42]">
                                {[...r.pendingItems, ...r.damagedItems]
                                  .map((it) => `${it.qty}× ${it.itemName} (${it.status})`)
                                  .join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono font-bold">
                            {r.pendingCount}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono font-bold">
                            {r.damagedCount}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                ok
                                  ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                                  : 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40'
                              }`}
                            >
                              {ok ? 'CLEAR' : 'DUE'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
