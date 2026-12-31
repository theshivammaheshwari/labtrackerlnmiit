import React, { useMemo, useState } from 'react';
import {
  X,
  Cpu,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Search,
  Users,
  Calendar,
  Download,
} from 'lucide-react';
import { downloadDamageRecoverySlipPdf } from '../utils/pdfRegisters';

export default function BtpKitsModal({
  open,
  lab,
  canEdit = false,
  onClose,
  onSaveKits,
  onToast,
}) {
  const [projectTitle, setProjectTitle] = useState('');
  const [facultyGuide, setFacultyGuide] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedItemQty, setSelectedItemQty] = useState(1);
  const [kitItems, setKitItems] = useState([]);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [members, setMembers] = useState([{ rollNo: '', name: '' }]);

  const [statusFilter, setStatusFilter] = useState('issued'); // 'issued' | 'overdue' | 'returned' | 'damaged' | 'all'
  const [search, setSearch] = useState('');

  const kits = useMemo(
    () => (Array.isArray(lab?.btpKits) ? lab.btpKits : []),
    [lab?.btpKits]
  );

  const inventory = useMemo(
    () => (Array.isArray(lab?.inventory) ? lab.inventory : []),
    [lab?.inventory]
  );

  const availableMap = useMemo(() => {
    const issued = {};
    for (const loan of Array.isArray(lab?.inventoryLoans) ? lab.inventoryLoans : []) {
      if (loan.status === 'issued') {
        issued[loan.itemId] = (issued[loan.itemId] || 0) + (Number(loan.qty) || 1);
      }
    }
    for (const k of kits) {
      if (k.status === 'issued' && Array.isArray(k.items)) {
        for (const it of k.items) {
          issued[it.itemId] = (issued[it.itemId] || 0) + (Number(it.qty) || 1);
        }
      }
    }
    for (const it of kitItems) {
      issued[it.itemId] = (issued[it.itemId] || 0) + (Number(it.qty) || 1);
    }
    const map = {};
    for (const item of inventory) {
      const avail = Math.max(
        0,
        (Number(item.totalQty) || 0) - (Number(item.damagedQty) || 0) - (issued[item.id] || 0)
      );
      map[item.id] = avail;
    }
    return map;
  }, [inventory, lab?.inventoryLoans, kits, kitItems]);

  const issuableInventory = useMemo(
    () => inventory.filter((item) => (availableMap[item.id] || 0) > 0),
    [inventory, availableMap]
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  const filteredKits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kits.filter((k) => {
      const isOverdue = k.status === 'issued' && k.dueDate && k.dueDate < todayStr;
      if (statusFilter === 'issued' && k.status !== 'issued') return false;
      if (statusFilter === 'overdue' && !isOverdue) return false;
      if (statusFilter === 'returned' && k.status !== 'returned') return false;
      if (statusFilter === 'damaged' && k.status !== 'damaged') return false;
      if (q) {
        const stuText = (k.students || [])
          .map((s) => `${s.rollNo} ${s.name}`)
          .join(' ');
        const hay = `${k.projectTitle || ''} ${k.facultyGuide || ''} ${
          k.componentsSummary || ''
        } ${stuText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [kits, statusFilter, search, todayStr]);

  if (!open || !lab) return null;

  const handleMemberChange = (idx, field, val) => {
    setMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m))
    );
  };

  const handleAddKitComponent = () => {
    const targetId = selectedItemId || issuableInventory[0]?.id || '';
    const item = inventory.find((x) => x.id === targetId);
    if (!item) return;
    const avail = availableMap[item.id] || 0;
    const qty = Math.max(1, Math.min(avail, Number(selectedItemQty) || 1));
    if (qty <= 0 || avail <= 0) {
      onToast?.('No available stock left for this component.');
      return;
    }
    setKitItems((prev) => {
      const existing = prev.find((p) => p.itemId === item.id);
      if (existing) {
        return prev.map((p) =>
          p.itemId === item.id ? { ...p, qty: p.qty + qty } : p
        );
      }
      return [...prev, { itemId: item.id, itemName: item.name, qty }];
    });
    setSelectedItemQty(1);
    setSelectedItemId('');
  };

  const handleIssueKit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (kitItems.length === 0 && !extraNotes.trim()) {
      onToast?.('Please add at least one component from the Lab Inventory list.');
      return;
    }
    const validMembers = members
      .map((m) => ({
        rollNo: m.rollNo.trim().toUpperCase(),
        name: m.name.trim(),
      }))
      .filter((m) => m.rollNo);

    if (validMembers.length === 0) {
      onToast?.('Please enter at least one student Roll No.');
      return;
    }

    const summaryParts = kitItems.map((it) => `${it.qty}x ${it.itemName}`);
    if (extraNotes.trim()) summaryParts.push(extraNotes.trim());

    const entry = {
      id: `btp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      projectTitle: projectTitle.trim(),
      facultyGuide: facultyGuide.trim(),
      items: kitItems,
      componentsSummary: summaryParts.join(', '),
      extraNotes: extraNotes.trim(),
      students: validMembers,
      issueDate: issueDate || todayStr,
      dueDate: dueDate || '',
      status: 'issued',
      remarks: '',
      createdAt: new Date().toISOString(),
      issuedBy: lab.ownerName || 'Lab In-Charge',
    };

    await onSaveKits([entry, ...kits]);
    setProjectTitle('');
    setFacultyGuide('');
    setKitItems([]);
    setExtraNotes('');
    setDueDate('');
    setMembers([{ rollNo: '', name: '' }]);
  };

  const handleUpdateStatus = async (kit, nextStatus) => {
    if (!canEdit) return;
    const remarks =
      nextStatus === 'damaged'
        ? window.prompt('Enter damage / missing component details:', kit.remarks || '') ?? null
        : '';
    if (nextStatus === 'damaged' && remarks === null) return;

    const next = kits.map((k) =>
      k.id === kit.id
        ? {
            ...k,
            status: nextStatus,
            remarks: remarks || k.remarks || '',
            returnedAt: new Date().toISOString(),
          }
        : k
    );
    await onSaveKits(next);
  };

  const handleDelete = async (id) => {
    if (!canEdit) return;
    if (!window.confirm('Delete this BTP / Project kit record?')) return;
    await onSaveKits(kits.filter((k) => k.id !== id));
  };

  const issuedCount = kits.filter((k) => k.status === 'issued').length;
  const overdueCount = kits.filter(
    (k) => k.status === 'issued' && k.dueDate && k.dueDate < todayStr
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-6xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                BTP / Capstone Project Hardware Kit Tracker
              </h2>
              <p className="text-xs text-slate-300">
                {lab.name} · {issuedCount} Active Kit(s) · Linked directly with Student No-Dues Verification
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close BTP kits modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Issue New BTP Kit Form */}
          {canEdit && (
            <form
              onSubmit={handleIssueKit}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#F84464]" />
                Issue Hardware Kit for BTP / Capstone Project
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Smart Grid Fault Detection Unit"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Faculty Guide *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. A. Sharma"
                    value={facultyGuide}
                    onChange={(e) => setFacultyGuide(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Return Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F5F5FA] p-3.5">
                <label className="block text-xs font-semibold uppercase text-slate-500">
                  Select Components from Lab Inventory ({issuableInventory.length} Available) *
                </label>

                {issuableInventory.length === 0 ? (
                  <p className="text-xs text-amber-700 font-medium">
                    No available items in Lab Inventory. Add stock in the Lab Inventory tab first, or enter custom kit details below.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedItemId || issuableInventory[0]?.id || ''}
                      onChange={(e) => setSelectedItemId(e.target.value)}
                      className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#1F2533]"
                    >
                      {issuableInventory.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.category || item.itemType}) — Avail: {availableMap[item.id]}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={availableMap[selectedItemId || issuableInventory[0]?.id] || 1}
                      value={selectedItemQty}
                      onChange={(e) => setSelectedItemQty(e.target.value)}
                      className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm font-mono font-bold text-center"
                      title="Quantity"
                    />
                    <button
                      type="button"
                      onClick={handleAddKitComponent}
                      className="px-3.5 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Kit
                    </button>
                  </div>
                )}

                {kitItems.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {kitItems.map((it) => (
                      <span
                        key={it.itemId}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#1F2533]"
                      >
                        <span className="font-mono text-[#F84464] font-bold">{it.qty}x</span>
                        <span>{it.itemName}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setKitItems((prev) => prev.filter((x) => x.itemId !== it.itemId))
                          }
                          className="text-slate-400 hover:text-[#D91B42] ml-0.5"
                          title="Remove component"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      placeholder="Additional notes / accessories (optional, e.g. USB cable, power adapter)"
                      value={extraNotes}
                      onChange={(e) => setExtraNotes(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <input
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold focus:outline-none"
                      title="Issue Date"
                    />
                  </div>
                </div>
              </div>

              {/* Group Members */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#F84464]" />
                    Project Group Members (Linked to No-Dues) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setMembers((prev) => [...prev, { rollNo: '', name: '' }])}
                    className="text-xs font-bold text-[#F84464] hover:underline"
                  >
                    + Add Group Member
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {members.map((m, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Roll No (e.g. 22UCS001)"
                        value={m.rollNo}
                        onChange={(e) => handleMemberChange(idx, 'rollNo', e.target.value)}
                        className="w-36 rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5 text-xs font-mono uppercase focus:bg-white"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Student Name"
                        value={m.name}
                        onChange={(e) => handleMemberChange(idx, 'name', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5 text-xs focus:bg-white"
                      />
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMembers((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-slate-400 hover:text-[#D91B42]"
                          title="Remove member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs sm:text-sm font-bold text-white shadow-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Issue Project Kit
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'issued', label: `Active (${issuedCount})` },
                { id: 'overdue', label: `Overdue (${overdueCount})` },
                { id: 'returned', label: 'Returned' },
                { id: 'damaged', label: 'Damaged' },
                { id: 'all', label: `All (${kits.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    statusFilter === f.id
                      ? 'bg-[#333545] text-white border-[#333545]'
                      : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search project, roll no, guide..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] pl-9 pr-3 py-1.5 text-xs sm:text-sm focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Kits List */}
          {filteredKits.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <Cpu className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-[#1F2533]">No Project Kits Found</p>
              <p className="text-xs text-slate-500">
                No BTP or Capstone hardware kits match the selected filter.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredKits.map((k) => {
                const isOverdue = k.status === 'issued' && k.dueDate && k.dueDate < todayStr;
                return (
                  <div
                    key={k.id}
                    className={`rounded-xl border p-4 shadow-sm space-y-3 ${
                      isOverdue
                        ? 'border-[#F84464]/50 bg-[#FFF0F3]/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm sm:text-base font-bold text-[#1F2533]">
                            {k.projectTitle}
                          </h4>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              k.status === 'returned'
                                ? 'bg-emerald-100 text-[#1EA83C]'
                                : k.status === 'damaged'
                                ? 'bg-rose-100 text-[#D91B42]'
                                : isOverdue
                                ? 'bg-[#F84464] text-white'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isOverdue ? 'Overdue' : k.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Faculty Guide: <strong className="text-[#1F2533]">{k.facultyGuide}</strong>
                        </div>
                      </div>

                      <div className="text-xs font-mono text-slate-600 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#F84464]" />
                        <span>
                          Issued: <strong>{k.issueDate}</strong> · Due: <strong>{k.dueDate || '—'}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-[#F5F5FA] px-3 py-2 text-xs text-[#1F2533]">
                      <strong>Hardware Kit:</strong> {k.componentsSummary}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(k.students || []).map((st, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-[#1F2533]"
                        >
                          <span className="font-mono text-[#D91B42]">{st.rollNo}</span>
                          {st.name ? ` · ${st.name}` : ''}
                        </span>
                      ))}
                    </div>

                    {k.remarks && (
                      <div className="text-xs text-[#D91B42] font-medium">
                        Remarks: {k.remarks}
                      </div>
                    )}

                    {canEdit && (
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                        {k.status === 'damaged' && (
                          <button
                            type="button"
                            onClick={() => {
                              const amtStr = window.prompt(
                                `Enter Damage Recovery / Fine Amount (Rs.) for BTP Kit "${k.projectTitle}":`,
                                '0'
                              );
                              if (amtStr === null) return;
                              downloadDamageRecoverySlipPdf(lab, {
                                borrowerName: (k.students || []).map((s) => s.name || s.rollNo).join(', '),
                                rollNo: (k.students || []).map((s) => s.rollNo).join(', '),
                                itemName: `${k.projectTitle} (${k.componentsSummary})`,
                                qty: 1,
                                recoveryAmount: Number(amtStr) || 0,
                                reason: k.remarks || 'BTP Hardware Kit damaged / incomplete return',
                                date: k.returnedAt
                                  ? new Date(k.returnedAt).toLocaleDateString('en-IN')
                                  : new Date().toLocaleDateString('en-IN'),
                                kind: 'BTP Project Kit',
                              });
                              onToast?.('Damage Recovery Slip (PDF) downloaded!');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Recovery Slip (PDF)
                          </button>
                        )}
                        {k.status === 'issued' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(k, 'returned')}
                              className="px-3 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Returned
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(k, 'damaged')}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 bg-[#FFF0F3] hover:bg-rose-100 text-[#D91B42] text-xs font-semibold flex items-center gap-1"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Mark Damaged
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(k.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3]"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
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
