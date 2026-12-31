import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  FileCheck2,
  Search,
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  FileSpreadsheet,
  Users,
} from 'lucide-react';
import { downloadFile } from '../utils/tracker';
import { downloadNoDuesPdf } from '../utils/pdfRegisters';

function evaluateStudentNoDues(labs, rawRollNo, defaultName = '') {
  const normalized = String(rawRollNo || '').trim().toUpperCase();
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
        status: 'issued',
        issueDate: k.issueDate,
        notes: k.componentsSummary,
      }));
    const kitDamaged = matchingKits
      .filter((k) => k.status === 'damaged')
      .map((k) => ({
        itemName: `BTP Kit: ${k.projectTitle}`,
        qty: 1,
        status: 'damaged',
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
}

function parseRollListText(text) {
  const tokens = String(text || '')
    .split(/[\s,;|\n\r\t]+/)
    .map((t) => t.trim().toUpperCase())
    .filter((t) => t.length >= 3);
  return [...new Set(tokens)];
}

export default function NoDuesModal({
  open,
  labs = [],
  defaultRollNo = '',
  defaultName = '',
  defaultDept = 'LNMIIT',
  onClose,
  onToast,
}) {
  const [tab, setTab] = useState('single'); // 'single' | 'bulk'
  const [rollNo, setRollNo] = useState(defaultRollNo);
  const [queryRoll, setQueryRoll] = useState(defaultRollNo);

  const [bulkText, setBulkText] = useState('');
  const [bulkRolls, setBulkRolls] = useState([]);
  const [bulkFilter, setBulkFilter] = useState('all'); // 'all' | 'due' | 'clear'
  const excelInputRef = useRef(null);

  const checkResult = useMemo(
    () => evaluateStudentNoDues(labs, queryRoll, defaultName),
    [labs, queryRoll, defaultName]
  );

  const bulkResults = useMemo(() => {
    if (bulkRolls.length === 0) return [];
    return bulkRolls.map((r) => evaluateStudentNoDues(labs, r, '')).filter(Boolean);
  }, [labs, bulkRolls]);

  const filteredBulk = useMemo(() => {
    if (bulkFilter === 'due') return bulkResults.filter((r) => !r.isCleared);
    if (bulkFilter === 'clear') return bulkResults.filter((r) => r.isCleared);
    return bulkResults;
  }, [bulkResults, bulkFilter]);

  if (!open) return null;

  const handleBulkRun = (e) => {
    e.preventDefault();
    const list = parseRollListText(bulkText);
    if (list.length === 0) {
      onToast?.('Please paste at least one Roll No or upload an Excel/CSV file.');
      return;
    }
    setBulkRolls(list);
  };

  const handleBulkExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      const extracted = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!Array.isArray(row)) continue;
        const cell = String(row[0] || '').trim().toUpperCase();
        if (!cell) continue;
        if (i === 0 && (cell.includes('ROLL') || cell.includes('ID') || cell.includes('STUDENT'))) {
          continue;
        }
        extracted.push(cell);
      }
      const unique = [...new Set(extracted)];
      if (unique.length === 0) {
        onToast?.('No Roll Numbers found in the first column of the file.');
        return;
      }
      setBulkText(unique.join('\n'));
      setBulkRolls(unique);
      onToast?.(`Loaded ${unique.length} Roll Number(s) for batch No-Dues check!`);
    } catch (err) {
      console.error('Bulk No-Dues Excel error:', err);
      onToast?.('Could not read Excel/CSV file.');
    }
  };

  const handleExportBulkCsv = () => {
    if (bulkResults.length === 0) return;
    const header = ['Roll_No', 'Student_Name', 'Status', 'Pending_Count', 'Damaged_Count', 'Due_Details'];
    const lines = [header.join(',')];
    for (const r of bulkResults) {
      const dueDetails = r.perLab
        .filter((l) => l.pendingCount > 0 || l.damagedCount > 0)
        .map(
          (l) =>
            `${l.labName}: ${[...l.pendingItems, ...l.damagedItems]
              .map((it) => `${it.qty}x ${it.itemName} (${it.status})`)
              .join('; ')}`
        )
        .join(' | ');
      const row = [
        r.rollNo,
        r.studentName || '',
        r.isCleared ? 'CLEARED' : 'DUES PENDING',
        r.totalPending,
        r.totalDamaged,
        dueDetails || 'None',
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
      lines.push(row.join(','));
    }
    downloadFile(
      `batch-no-dues-report-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8',
      lines.join('\n')
    );
    onToast?.('Batch No-Dues Report (Excel CSV) downloaded!');
  };

  const clearedCount = bulkResults.filter((r) => r.isCleared).length;
  const dueCount = bulkResults.length - clearedCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Student Lab No-Dues Verification
              </h2>
              <p className="text-xs text-slate-300">
                Check pending, damaged, or BTP kit items across all {labs.length} LNMIIT Labs
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('single')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === 'single'
                  ? 'bg-[#F84464] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              Single Student
            </button>
            <button
              type="button"
              onClick={() => setTab('bulk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                tab === 'bulk'
                  ? 'bg-[#F84464] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Bulk Batch Check
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close no dues modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 flex-1 overflow-y-auto">
          {tab === 'single' ? (
            <>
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
            </>
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={handleBulkRun}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1F2533]">
                      Bulk Batch No-Dues Check (100+ Students)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Paste Roll Numbers (comma, space, or newline separated) or upload an Excel/CSV file.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => excelInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Excel / CSV
                    </button>
                    <input
                      ref={excelInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      className="hidden"
                      onChange={handleBulkExcelUpload}
                    />
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Paste Roll Numbers here (e.g. 22UCS001, 22UCS002, 22UEC014)..."
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] p-3 text-xs font-mono uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 resize-y"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Detected: <strong className="font-mono text-[#1F2533]">{parseRollListText(bulkText).length}</strong> unique Roll No(s)
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-bold text-white flex items-center gap-1.5 shadow-sm"
                  >
                    <Search className="w-4 h-4" />
                    Verify All Roll Numbers
                  </button>
                </div>
              </form>

              {bulkResults.length > 0 && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { id: 'all', label: `All (${bulkResults.length})` },
                        { id: 'due', label: `Dues Pending (${dueCount})` },
                        { id: 'clear', label: `Cleared (${clearedCount})` },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setBulkFilter(f.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            bulkFilter === f.id
                              ? 'bg-[#333545] text-white border-[#333545]'
                              : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleExportBulkCsv}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Export Batch Report (Excel)
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#333545] text-white text-[11px] uppercase">
                          <th className="py-2.5 px-3 border-r border-white/10">Roll No</th>
                          <th className="py-2.5 px-3 border-r border-white/10">Name</th>
                          <th className="py-2.5 px-3 border-r border-white/10 text-center">Pending</th>
                          <th className="py-2.5 px-3 border-r border-white/10 text-center">Damaged</th>
                          <th className="py-2.5 px-3 border-r border-white/10">Due Details</th>
                          <th className="py-2.5 px-3 text-center">Status / Cert</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredBulk.map((r) => {
                          const dueLabs = r.perLab.filter(
                            (l) => l.pendingCount > 0 || l.damagedCount > 0
                          );
                          return (
                            <tr key={r.rollNo} className="hover:bg-slate-50/80">
                              <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-bold text-[#1F2533]">
                                {r.rollNo}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600">
                                {r.studentName || '—'}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono font-bold">
                                {r.totalPending}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono font-bold">
                                {r.totalDamaged}
                              </td>
                              <td className="py-2.5 px-3 border-r border-slate-200 text-[11px] text-[#D91B42]">
                                {dueLabs.length === 0
                                  ? <span className="text-slate-400">None</span>
                                  : dueLabs
                                      .map(
                                        (l) =>
                                          `${l.labName}: ${[...l.pendingItems, ...l.damagedItems]
                                            .map((it) => `${it.qty}× ${it.itemName}`)
                                            .join(', ')}`
                                      )
                                      .join(' | ')}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {r.isCleared ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      downloadNoDuesPdf(
                                        {
                                          rollNo: r.rollNo,
                                          name: r.studentName,
                                          department: defaultDept,
                                        },
                                        r.perLab
                                      );
                                      onToast?.(`Downloaded No-Dues PDF for ${r.rollNo}`);
                                    }}
                                    className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#1EA83C] border border-[#1EA83C]/30 text-[10px] font-bold hover:bg-emerald-100 inline-flex items-center gap-1"
                                    title="Download No-Dues Certificate PDF"
                                  >
                                    <span>CLEAR</span>
                                    <Download className="w-3 h-3" />
                                  </button>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/40 text-[10px] font-bold">
                                    DUE
                                  </span>
                                )}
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
          )}
        </div>
      </div>
    </div>
  );
}
