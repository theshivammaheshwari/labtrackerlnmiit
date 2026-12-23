import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  CalendarCheck,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Monitor,
  Clock,
  Calendar,
  Upload,
  Download,
  KeyRound,
  Save,
  Undo2,
  Wand2,
  BadgeCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { db, collection, addDoc, updateDoc, doc, onSnapshot, query, orderBy } from '../firebase';
import {
  DEFAULT_TOTAL_PCS,
  buildQuizStudentsTemplateCsv,
  downloadFile,
  formatTime12h,
  getLabTimetableEntries,
  parseQuizStudentsExcel,
  parseSlotTo24h,
  timesOverlap,
} from '../utils/tracker';
import { downloadQuizSeatingPdf } from '../utils/pdfRegisters';
import { buildWhatsAppAlertUrl, sendSilentEmailAlert } from '../utils/notifications';

const BACKUP_BUFFER = 5;
const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const QUICK_SLOTS = [
  { start: '08:00', end: '09:00' },
  { start: '09:00', end: '10:00' },
  { start: '10:00', end: '11:00' },
  { start: '11:00', end: '12:00' },
  { start: '12:00', end: '13:00' },
  { start: '14:00', end: '15:00' },
  { start: '15:00', end: '16:00' },
  { start: '16:00', end: '17:00' },
  { start: '17:00', end: '18:00' },
  { start: '18:00', end: '19:00' },
];

function getDayKey(dateStr) {
  if (!dateStr) return 'Sun';
  const d = new Date(`${dateStr}T00:00:00`);
  return WEEK_DAYS[d.getDay()] || 'Sun';
}

function isEntryActiveOnDate(entry, targetDate) {
  if (!targetDate) return true;
  if (entry.validFrom && targetDate < entry.validFrom) return false;
  if (entry.validTo && targetDate > entry.validTo) return false;
  return true;
}

export default function MultiLabBookingModal({
  open,
  labs = [],
  user,
  userProfile,
  isVerifiedFaculty = false,
  onClose,
  onOpenProfile,
  onToast,
}) {
  const [tab, setTab] = useState('book'); // 'book' | 'batches'
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('');
  const [slotPickerOpen, setSlotPickerOpen] = useState(false);
  const [customStart, setCustomStart] = useState('14:00');
  const [customEnd, setCustomEnd] = useState('16:00');
  const [quizTitle, setQuizTitle] = useState('');
  const [totalStudents, setTotalStudents] = useState(100);
  const [notes, setNotes] = useState('');
  const [selectedCounts, setSelectedCounts] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [bookingsByLab, setBookingsByLab] = useState({});
  const [batchPwdDrafts, setBatchPwdDrafts] = useState({});
  const [showPwdMap, setShowPwdMap] = useState({});
  const [activeBatchId, setActiveBatchId] = useState(null);
  const excelInputRef = useRef(null);

  const pcLabs = useMemo(
    () => labs.filter((l) => (l.labType || 'computer') === 'computer'),
    [labs]
  );

  // Subscribe to bookings of all PC labs while modal is open
  useEffect(() => {
    if (!open || !user || pcLabs.length === 0) {
      setBookingsByLab({});
      return;
    }
    const unsubs = pcLabs.map((l) => {
      const q = query(collection(db, 'labs', l.id, 'bookings'), orderBy('createdAt', 'desc'));
      return onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, labId: l.id, labName: l.name, ...d.data() }));
          setBookingsByLab((prev) => ({ ...prev, [l.id]: list }));
        },
        (err) => console.error(`Bookings listener error (${l.name}):`, err)
      );
    });
    return () => {
      unsubs.forEach((u) => u && u());
    };
  }, [open, user, pcLabs]);

  const parsedSelectedSlot = useMemo(() => parseSlotTo24h(timeSlot), [timeSlot]);
  const selectedDay = getDayKey(date);

  const labStatuses = useMemo(() => {
    return pcLabs.map((l) => {
      const total = l.totalPcs || DEFAULT_TOTAL_PCS;
      const recs = l.records || {};
      let healthyCount = 0;
      for (let id = 1; id <= total; id++) {
        if ((recs[id]?.status || 'ok') === 'ok') healthyCount++;
      }
      const maxBookable = Math.max(0, healthyCount - BACKUP_BUFFER);

      let busy = false;
      let reason = 'Free';
      let kind = 'free';

      const dtNotice = date
        ? (Array.isArray(l.notices) ? l.notices : []).find((n) => {
            if (n.active === false || !n.blockBookings) return false;
            if (!n.fromDate && !n.toDate) return false;
            if (n.fromDate && date < n.fromDate) return false;
            if (n.toDate && date > n.toDate) return false;
            return true;
          })
        : null;

      if (maxBookable <= 0) {
        busy = true;
        reason = 'Insufficient PCs (<=5 healthy)';
        kind = 'capacity';
      } else if (dtNotice) {
        busy = true;
        reason = `Downtime: ${dtNotice.title}`;
        kind = 'class';
      } else if (parsedSelectedSlot && date) {
        const ttEntries = getLabTimetableEntries(l);
        const ttConflict = ttEntries.find(
          (e) =>
            e.day === selectedDay &&
            isEntryActiveOnDate(e, date) &&
            timesOverlap(parsedSelectedSlot.startTime, parsedSelectedSlot.endTime, e.startTime, e.endTime)
        );
        if (ttConflict) {
          busy = true;
          reason = `Class: ${ttConflict.course}`;
          kind = 'class';
        } else {
          const list = bookingsByLab[l.id] || [];
          const bookingConflict = list.find((b) => {
            if (b.status !== 'approved' && b.status !== 'pending') return false;
            if (b.date !== date) return false;
            const parsed = parseSlotTo24h(b.timeSlot);
            if (!parsed) return b.timeSlot === timeSlot.trim();
            return timesOverlap(
              parsedSelectedSlot.startTime,
              parsedSelectedSlot.endTime,
              parsed.startTime,
              parsed.endTime
            );
          });
          if (bookingConflict) {
            busy = true;
            reason =
              bookingConflict.status === 'approved' ? 'Booked (Approved)' : 'Booked (Pending)';
            kind = 'booked';
          }
        }
      }

      return {
        lab: l,
        healthyCount,
        maxBookable,
        busy,
        reason,
        kind,
      };
    });
  }, [pcLabs, parsedSelectedSlot, date, selectedDay, bookingsByLab, timeSlot]);

  // Clear selections if a selected lab becomes busy after changing date/slot
  useEffect(() => {
    setSelectedCounts((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const st of labStatuses) {
        if (next[st.lab.id] && st.busy) {
          delete next[st.lab.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [labStatuses]);

  const totalSelectedPcs = useMemo(
    () => Object.values(selectedCounts).reduce((sum, n) => sum + (Number(n) || 0), 0),
    [selectedCounts]
  );

  const selectedLabEntries = useMemo(
    () =>
      labStatuses.filter(
        (st) => !st.busy && Number(selectedCounts[st.lab.id]) > 0
      ),
    [labStatuses, selectedCounts]
  );

  // Group user's multi-lab bookings by batchId
  const myBatches = useMemo(() => {
    if (!user) return [];
    const map = {};
    for (const list of Object.values(bookingsByLab)) {
      for (const b of list) {
        if (b.facultyUid !== user.uid || !b.batchId) continue;
        if (!map[b.batchId]) {
          map[b.batchId] = {
            batchId: b.batchId,
            quizTitle: b.quizTitle,
            date: b.date,
            timeSlot: b.timeSlot,
            batchTotalStudents: b.batchTotalStudents || 0,
            createdAt: b.createdAt,
            items: [],
          };
        }
        map[b.batchId].items.push(b);
      }
    }
    return Object.values(map).sort(
      (a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0)
    );
  }, [bookingsByLab, user]);

  if (!open) return null;

  const handleAutoSelectLabs = () => {
    const target = Math.max(1, Number(totalStudents) || 1);
    const freeLabs = labStatuses.filter((st) => !st.busy && st.maxBookable > 0);
    if (freeLabs.length === 0) {
      onToast?.('No free PC labs available for this date & slot.');
      return;
    }
    let remaining = target;
    const next = {};
    for (const st of freeLabs) {
      if (remaining <= 0) break;
      const take = Math.min(st.maxBookable, remaining);
      next[st.lab.id] = take;
      remaining -= take;
    }
    setSelectedCounts(next);
    if (remaining > 0) {
      onToast?.(
        `Selected all ${Object.keys(next).length} free lab(s) (${target - remaining} PCs). ${remaining} students short.`
      );
    } else {
      onToast?.(`Auto-selected ${Object.keys(next).length} lab(s) for ${target} students!`);
    }
  };

  const toggleLabSelection = (st) => {
    if (st.busy) return;
    setSelectedCounts((prev) => {
      const next = { ...prev };
      if (next[st.lab.id]) {
        delete next[st.lab.id];
      } else {
        const remainingNeeded = Math.max(1, (Number(totalStudents) || 1) - totalSelectedPcs);
        next[st.lab.id] = Math.min(st.maxBookable, remainingNeeded);
      }
      return next;
    });
  };

  const handleSubmitMultiBooking = async (e) => {
    e.preventDefault();
    if (!user || !isVerifiedFaculty) return;
    if (!date || !timeSlot.trim() || !quizTitle.trim()) {
      onToast?.('Please fill Date, Time Slot, and Course / Quiz Name.');
      return;
    }
    if (selectedLabEntries.length === 0) {
      onToast?.('Please select at least 1 free PC lab (or click Auto-Select Labs).');
      return;
    }

    setSubmitting(true);
    const batchId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const facultyName = userProfile?.name || user.displayName || 'Faculty / Staff';
    const facultyDept = userProfile?.department || 'LNMIIT';

    try {
      for (const st of selectedLabEntries) {
        const count = Math.max(1, Math.min(st.maxBookable, Number(selectedCounts[st.lab.id]) || 1));
        await addDoc(collection(db, 'labs', st.lab.id, 'bookings'), {
          date,
          timeSlot: timeSlot.trim(),
          quizTitle: quizTitle.trim(),
          studentCount: count,
          notes: notes.trim(),
          batchId,
          batchTotalStudents: Number(totalStudents) || totalSelectedPcs,
          batchLabCount: selectedLabEntries.length,
          facultyUid: user.uid,
          facultyEmail: user.email || '',
          facultyName,
          facultyDept,
          status: 'pending',
          allottedPcs: [],
          backupPcs: [],
          students: [],
          quizPassword: '',
          pcsReleased: false,
          createdAt: now,
        });

        if (st.lab.ownerEmail) {
          const portalUrl = `${window.location.origin}/?lab=${encodeURIComponent(st.lab.id)}`;
          sendSilentEmailAlert({
            type: 'booking',
            toEmail: st.lab.ownerEmail,
            labName: st.lab.name,
            subject: `[LNMIIT Lab] Multi-Lab Booking Request: ${quizTitle.trim()}`,
            summary: `${facultyName} requested ${count} PCs in ${st.lab.name} (part of ${selectedLabEntries.length}-lab batch).`,
            details: [
              { label: 'Course / Quiz', value: quizTitle.trim() },
              { label: 'Date & Slot', value: `${date} · ${timeSlot.trim()}` },
              { label: 'PCs Requested', value: `${count} (+ 5 backup)` },
              { label: 'Requested By', value: `${facultyName} (${user.email})` },
            ],
            portalUrl,
          });
        }
      }

      onToast?.(
        `Sent booking requests to ${selectedLabEntries.length} PC lab(s) (${totalSelectedPcs} PCs)!`
      );
      setTimeSlot('');
      setQuizTitle('');
      setNotes('');
      setSelectedCounts({});
      setTab('batches');
    } catch (err) {
      console.error('Multi-lab booking error:', err);
      onToast?.('Could not submit multi-lab booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdrawBatch = async (batch) => {
    const activeItems = batch.items.filter(
      (b) => b.status === 'pending' || b.status === 'approved'
    );
    if (activeItems.length === 0) return;
    try {
      const now = new Date().toISOString();
      await Promise.all(
        activeItems.map((b) =>
          updateDoc(doc(db, 'labs', b.labId, 'bookings', b.id), {
            status: 'withdrawn',
            withdrawnAt: now,
          })
        )
      );
      onToast?.(`Withdrew ${activeItems.length} lab booking(s) in this batch.`);
    } catch (err) {
      console.error('Withdraw batch error:', err);
      onToast?.('Could not withdraw batch.');
    }
  };

  const handleApplyBatchPassword = async (batch) => {
    const pwd = (batchPwdDrafts[batch.batchId] ?? '').trim();
    const approvedItems = batch.items.filter((b) => b.status === 'approved');
    if (approvedItems.length === 0) return;
    try {
      const now = new Date().toISOString();
      await Promise.all(
        approvedItems.map((b) =>
          updateDoc(doc(db, 'labs', b.labId, 'bookings', b.id), {
            quizPassword: pwd,
            detailsUpdatedAt: now,
          })
        )
      );
      onToast?.(`Quiz Password saved for ${approvedItems.length} approved lab(s)!`);
    } catch (err) {
      console.error('Batch password error:', err);
      onToast?.('Could not save quiz password.');
    }
  };

  const handleBatchExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const batch = myBatches.find((b) => b.batchId === activeBatchId);
    if (!file || !batch) return;

    const approvedItems = batch.items.filter((b) => b.status === 'approved');
    if (approvedItems.length === 0) {
      onToast?.('No approved labs in this batch yet.');
      return;
    }

    const totalApprovedCapacity = approvedItems.reduce(
      (sum, b) => sum + ((b.allottedPcs && b.allottedPcs.length) || Number(b.studentCount) || 0),
      0
    );

    try {
      const parsed = parseQuizStudentsExcel(await file.arrayBuffer(), totalApprovedCapacity);
      let offset = 0;
      const now = new Date().toISOString();
      await Promise.all(
        approvedItems.map((b) => {
          const allotted = Array.isArray(b.allottedPcs) ? b.allottedPcs : [];
          const cap = allotted.length || Number(b.studentCount) || 0;
          const slice = parsed.slice(offset, offset + cap).map((st, idx) => ({
            rollNo: st.rollNo,
            name: st.name,
            pcId: allotted[idx] || null,
          }));
          offset += cap;
          return updateDoc(doc(db, 'labs', b.labId, 'bookings', b.id), {
            students: slice,
            detailsUpdatedAt: now,
          });
        })
      );
      onToast?.(
        `Uploaded ${parsed.length} students & auto-split across ${approvedItems.length} approved lab(s)!`
      );
    } catch (err) {
      console.error('Batch Excel upload error:', err);
      onToast?.(err?.message || 'Could not parse Student Roll No Excel.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-7xl max-h-[94vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                Multi-Lab Booking &amp; Batch Quiz Manager
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Ek hi form se multiple PC labs book karein · Auto-split Student Excel &amp; Quiz Password
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('book')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                tab === 'book'
                  ? 'bg-[#F84464] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              Book Multiple Labs
            </button>
            <button
              type="button"
              onClick={() => setTab('batches')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 ${
                tab === 'batches'
                  ? 'bg-[#F84464] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <span>My Multi-Lab Batches</span>
              {myBatches.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-[#333545] text-[10px] font-mono">
                  {myBatches.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close multi-lab booking modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {tab === 'book' ? (
            !isVerifiedFaculty ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <strong>Only Verified Faculty / Staff can book PC Labs.</strong> Agar aap Faculty ya Staff hain, toh{' '}
                  <strong>My Profile</strong> mein Role = <strong>Faculty</strong> ya <strong>Staff</strong> save karein (one-time Admin approval ke baad Verified badge mil jayega).
                </div>
                {user && onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile();
                    }}
                    className="px-4 py-2 rounded-lg bg-[#333545] text-white text-xs font-semibold shrink-0"
                  >
                    Open My Profile
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitMultiBooking} className="space-y-5">
                {/* Step 1: Common Quiz Details */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                      <CalendarCheck className="w-4 h-4 text-[#F84464]" />
                      Step 1: Date, Time Slot &amp; Total Students
                    </h3>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-[#1EA83C]/30 text-xs font-bold text-[#1EA83C] inline-flex items-center gap-1">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Verified {userProfile?.role === 'Staff' ? 'Staff' : 'Faculty'} ({userProfile?.name || user?.displayName})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().slice(0, 10)}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Time Slot *
                      </label>
                      <button
                        type="button"
                        onClick={() => setSlotPickerOpen((v) => !v)}
                        className={`w-full rounded-lg border px-3.5 py-2.5 text-sm font-semibold text-left flex items-center justify-between transition-colors ${
                          timeSlot
                            ? 'border-slate-300 bg-white text-[#1F2533]'
                            : 'border-[#F84464]/50 bg-[#FFF0F3] text-[#D91B42]'
                        }`}
                      >
                        <span className="truncate">{timeSlot || 'Pick Time Slot...'}</span>
                        <Clock className="w-4 h-4 text-[#F84464] shrink-0" />
                      </button>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Course / Quiz Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. CS-201 Mid-Sem Quiz"
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Total Students *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={2000}
                        value={totalStudents}
                        onChange={(e) => setTotalStudents(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm font-mono font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                      />
                    </div>
                  </div>

                  {slotPickerOpen && (
                    <div className="rounded-xl border border-slate-300 bg-[#F5F5FA] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#F84464]" />
                          Pick a 1-Hour Slot or Custom Range for {date} ({selectedDay})
                        </span>
                        <button
                          type="button"
                          onClick={() => setSlotPickerOpen(false)}
                          className="text-xs font-semibold text-slate-500 hover:text-[#1F2533]"
                        >
                          Close
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {QUICK_SLOTS.map((qs) => {
                          const label = `${formatTime12h(qs.start)} - ${formatTime12h(qs.end)}`;
                          const isSelected = timeSlot === label;
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => {
                                setTimeSlot(label);
                                setSlotPickerOpen(false);
                              }}
                              className={`p-2 rounded-lg border text-xs font-mono font-bold transition-all ${
                                isSelected
                                  ? 'bg-[#333545] border-[#333545] text-white'
                                  : 'bg-white border-slate-300 text-[#1F2533] hover:border-[#F84464]'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#1F2533]">Custom Range (2hr / 3hr / Any):</span>
                        <input
                          type="time"
                          value={customStart}
                          onChange={(e) => setCustomStart(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                        />
                        <span>to</span>
                        <input
                          type="time"
                          value={customEnd}
                          onChange={(e) => setCustomEnd(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                        />
                        <button
                          type="button"
                          disabled={!customStart || !customEnd || customStart >= customEnd}
                          onClick={() => {
                            setTimeSlot(`${formatTime12h(customStart)} - ${formatTime12h(customEnd)}`);
                            setSlotPickerOpen(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] disabled:opacity-40 text-white text-xs font-semibold"
                        >
                          Use Custom Slot
                        </button>
                      </div>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Optional notes for Lab Creators (e.g., Safe Exam Browser / software required)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2 text-sm focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Step 2: Live Availability Matrix */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                        <Monitor className="w-4 h-4 text-[#F84464]" />
                        Step 2: Select PC Labs ({pcLabs.length} PC Labs Available)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {parsedSelectedSlot
                          ? `Showing live Timetable & Booking availability for ${date} (${timeSlot})`
                          : 'Pick Date & Time Slot above to see live Busy/Free status for each lab.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAutoSelectLabs}
                      className="px-4 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-bold text-white flex items-center gap-1.5 shadow-sm"
                    >
                      <Wand2 className="w-4 h-4 text-[#F84464]" />
                      Auto-Select Labs for {Number(totalStudents) || 0} Students
                    </button>
                  </div>

                  {pcLabs.length === 0 ? (
                    <div className="text-sm text-slate-500 py-6 text-center">
                      No Computer / PC Labs found.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {labStatuses.map((st) => {
                        const isChecked = !st.busy && Number(selectedCounts[st.lab.id]) > 0;
                        return (
                          <div
                            key={st.lab.id}
                            className={`rounded-xl border p-3.5 transition-all ${
                              st.busy
                                ? 'bg-slate-50 border-slate-200 opacity-75'
                                : isChecked
                                ? 'bg-emerald-50/40 border-[#1EA83C] ring-1 ring-[#1EA83C]/30 shadow-sm'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  disabled={st.busy}
                                  checked={isChecked}
                                  onChange={() => toggleLabSelection(st)}
                                  className="mt-1 w-4 h-4 accent-[#1EA83C] cursor-pointer"
                                />
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-[#1F2533] truncate">
                                    {st.lab.name}
                                  </div>
                                  <div className="text-xs text-slate-500 truncate">
                                    {st.lab.department ? `${st.lab.department} · ` : ''}
                                    {st.lab.location}
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                    In-Charge: {st.lab.ownerName || st.lab.ownerEmail || '—'}
                                  </div>
                                </div>
                              </label>

                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                  st.busy
                                    ? st.kind === 'booked'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-[#D91B42]'
                                    : 'bg-emerald-100 text-[#1EA83C]'
                                }`}
                              >
                                {st.busy ? st.reason : `Free · Max ${st.maxBookable}`}
                              </span>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                              <span className="text-slate-500">
                                Healthy: <strong className="text-[#1F2533]">{st.healthyCount}</strong>{' '}
                                <span className="text-[11px]">(5 backup)</span>
                              </span>
                              {!st.busy && isChecked && (
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-[#1F2533]">Book PCs:</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={st.maxBookable}
                                    value={selectedCounts[st.lab.id] ?? 1}
                                    onChange={(e) => {
                                      const val = Math.max(
                                        1,
                                        Math.min(st.maxBookable, Number(e.target.value) || 1)
                                      );
                                      setSelectedCounts((prev) => ({ ...prev, [st.lab.id]: val }));
                                    }}
                                    className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono font-bold text-center"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Summary & Submit */}
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-[#1F2533] flex flex-wrap items-center gap-3">
                      <span>
                        Selected Labs:{' '}
                        <strong className="font-mono text-[#F84464]">{selectedLabEntries.length}</strong>
                      </span>
                      <span>
                        Total PCs Selected:{' '}
                        <strong
                          className={`font-mono ${
                            totalSelectedPcs >= (Number(totalStudents) || 0)
                              ? 'text-[#1EA83C]'
                              : 'text-amber-600'
                          }`}
                        >
                          {totalSelectedPcs} / {Number(totalStudents) || 0}
                        </strong>
                      </span>
                      {totalSelectedPcs > 0 && totalSelectedPcs < (Number(totalStudents) || 0) && (
                        <span className="text-xs font-semibold text-amber-700 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {(Number(totalStudents) || 0) - totalSelectedPcs} more PC(s) needed
                        </span>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || selectedLabEntries.length === 0}
                      className="px-5 py-2.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] disabled:opacity-40 text-sm font-bold text-white shadow-sm flex items-center gap-2 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting
                        ? 'Sending Requests...'
                        : `Submit Booking to ${selectedLabEntries.length} Lab(s)`}
                    </button>
                  </div>
                </div>
              </form>
            )
          ) : (
            /* Tab 2: My Multi-Lab Batches */
            <div className="space-y-4">
              {myBatches.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
                  <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-[#1F2533]">
                    No Multi-Lab Batches Yet
                  </p>
                  <p className="text-xs text-slate-500">
                    Use the &ldquo;Book Multiple Labs&rdquo; tab to book multiple PC labs at once.
                  </p>
                </div>
              ) : (
                myBatches.map((batch) => {
                  const approvedItems = batch.items.filter((b) => b.status === 'approved');
                  const activeItems = batch.items.filter(
                    (b) => b.status === 'pending' || b.status === 'approved'
                  );
                  const totalApprovedPcs = approvedItems.reduce(
                    (sum, b) => sum + ((b.allottedPcs && b.allottedPcs.length) || Number(b.studentCount) || 0),
                    0
                  );
                  const firstPwd = approvedItems.find((b) => b.quizPassword)?.quizPassword || '';
                  const pwdValue = batchPwdDrafts[batch.batchId] ?? firstPwd;
                  const showPwd = Boolean(showPwdMap[batch.batchId]);

                  return (
                    <div
                      key={batch.batchId}
                      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-bold text-[#1F2533]">{batch.quizTitle}</h4>
                            <span className="px-2 py-0.5 rounded-full bg-[#F5F5FA] border border-slate-200 text-xs font-bold text-[#333545]">
                              {batch.items.length} Labs
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-[#1EA83C]/30 text-xs font-bold text-[#1EA83C]">
                              {approvedItems.length}/{batch.items.length} Approved
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            Date: <strong className="text-[#1F2533]">{batch.date}</strong> · Slot:{' '}
                            <strong className="text-[#1F2533]">{batch.timeSlot}</strong> · Target Students:{' '}
                            <strong className="text-[#1F2533]">{batch.batchTotalStudents}</strong>
                          </div>
                        </div>

                        {activeItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleWithdrawBatch(batch)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-[#D91B42] text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Withdraw Entire Batch
                          </button>
                        )}
                      </div>

                      {/* Labs in this batch */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {batch.items.map((b) => {
                          const labObj = labs.find((l) => l.id === b.labId);
                          const waUrl =
                            b.status === 'pending' && labObj?.ownerPhone
                              ? buildWhatsAppAlertUrl(
                                  labObj.ownerPhone,
                                  `Hi ${labObj.ownerName || 'Lab In-Charge'}, reminder for PC Lab booking request in *${b.labName}*.\nQuiz: ${b.quizTitle}\nDate & Slot: ${b.date} (${b.timeSlot})\nPCs: ${b.studentCount}`
                                )
                              : null;
                          return (
                            <div
                              key={b.id}
                              className="rounded-lg border border-slate-200 bg-[#F5F5FA] p-3 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-[#1F2533] truncate">{b.labName}</div>
                                <div className="text-[11px] text-slate-500">
                                  Requested: <strong>{b.studentCount} PCs</strong>
                                  {b.status === 'approved' && b.students?.length > 0 && (
                                    <span className="ml-1.5 text-[#1EA83C] font-semibold">
                                      · {b.students.length} students mapped
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 rounded bg-[#25D366] text-[#0b2e13] text-[10px] font-bold"
                                  >
                                    WhatsApp
                                  </a>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    b.status === 'approved'
                                      ? 'bg-emerald-100 text-[#1EA83C]'
                                      : b.status === 'rejected'
                                      ? 'bg-rose-100 text-[#D91B42]'
                                      : b.status === 'withdrawn'
                                      ? 'bg-slate-200 text-slate-600'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Batch Excel Auto-Split & Shared Quiz Password */}
                      {approvedItems.length > 0 && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
                          <div className="text-xs font-bold text-[#1F2533]">
                            Batch Quiz Controls ({approvedItems.length} Approved Lab(s) · {totalApprovedPcs} Allotted PCs)
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="flex items-center gap-2">
                              <KeyRound className="w-4 h-4 text-[#F84464] shrink-0" />
                              <input
                                type={showPwd ? 'text' : 'password'}
                                placeholder="Shared Quiz Password for all approved labs"
                                value={pwdValue}
                                onChange={(e) =>
                                  setBatchPwdDrafts((prev) => ({
                                    ...prev,
                                    [batch.batchId]: e.target.value,
                                  }))
                                }
                                className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setShowPwdMap((prev) => ({
                                    ...prev,
                                    [batch.batchId]: !showPwd,
                                  }))
                                }
                                className="p-1.5 rounded border border-slate-300 bg-white text-slate-600"
                                title="Show/Hide Password"
                              >
                                {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApplyBatchPassword(batch)}
                                className="px-3 py-1.5 rounded bg-[#333545] hover:bg-[#1F2533] text-white text-xs font-semibold flex items-center gap-1"
                              >
                                <Save className="w-3.5 h-3.5" />
                                Apply All
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveBatchId(batch.batchId);
                                  excelInputRef.current?.click();
                                }}
                                className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                Upload 1 Excel (Auto-Split)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadFile(
                                    'quiz-students-template.csv',
                                    'text/csv;charset=utf-8',
                                    buildQuizStudentsTemplateCsv()
                                  )
                                }
                                className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-600 flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Template
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  let count = 0;
                                  approvedItems.forEach((b) => {
                                    const labObj = labs.find((l) => l.id === b.labId);
                                    if (labObj) {
                                      downloadQuizSeatingPdf(labObj, b);
                                      count++;
                                    }
                                  });
                                  onToast?.(`Downloaded ${count} Seating PDF(s)!`);
                                }}
                                className="px-3 py-1.5 rounded bg-[#F84464] hover:bg-[#E03554] text-white text-xs font-semibold flex items-center gap-1.5"
                              >
                                <Download className="w-3.5 h-3.5" />
                                All Seating PDFs
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleBatchExcelUpload}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
