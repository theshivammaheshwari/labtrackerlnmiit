import React, { useRef, useState } from 'react';
import {
  X,
  CalendarCheck,
  Upload,
  Download,
  KeyRound,
  CheckCircle2,
  XCircle,
  Undo2,
  Eye,
  EyeOff,
  BadgeCheck,
  AlertTriangle,
  Monitor,
  Clock,
  Calendar,
  Save,
} from 'lucide-react';
import {
  buildQuizStudentsTemplateCsv,
  downloadFile,
  parseQuizStudentsExcel,
  stationName,
} from '../utils/tracker';
import { downloadQuizSeatingPdf } from '../utils/pdfRegisters';

const BACKUP_BUFFER = 5;

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIME_SLOTS = [
  '08:00 AM - 09:00 AM',
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
  '05:00 PM - 06:00 PM',
  '06:00 PM - 07:00 PM',
];

function getDayKey(dateStr) {
  if (!dateStr) return 'Mon';
  const d = new Date(`${dateStr}T00:00:00`);
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return names[d.getDay()] || 'Mon';
}

export default function LabBookingModal({
  open,
  lab,
  healthyPcIds = [],
  user,
  userProfile,
  isVerifiedFaculty = false,
  canEdit = false,
  bookings = [],
  onClose,
  onOpenProfile,
  onSubmitBooking,
  onApproveBooking,
  onRejectBooking,
  onWithdrawBooking,
  onSaveBookingDetails,
  onReleaseBookingPcs,
  onSaveTimetable,
  onToast,
}) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('');
  const [quizTitle, setQuizTitle] = useState('');
  const [studentCount, setStudentCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [slotPickerOpen, setSlotPickerOpen] = useState(false);
  const [editingTimetable, setEditingTimetable] = useState(false);
  const [ttDraft, setTtDraft] = useState(() => lab?.timetable || {});

  const [passwordDrafts, setPasswordDrafts] = useState({});
  const [showPwdMap, setShowPwdMap] = useState({});
  const [activeBookingId, setActiveBookingId] = useState(null);
  const excelInputRef = useRef(null);

  if (!open || !lab) return null;

  const timetable = lab.timetable || {};
  const selectedDay = getDayKey(date);
  const visibleBookings = canEdit
    ? bookings
    : bookings.filter((b) => user && b.facultyUid === user.uid);

  const getSlotStatus = (dayKey, slot, targetDate = null) => {
    const classLabel = timetable?.[dayKey]?.[slot];
    if (classLabel) {
      return { busy: true, reason: `Class: ${classLabel}`, kind: 'class' };
    }
    if (targetDate) {
      const existing = bookings.find(
        (b) =>
          (b.status === 'approved' || b.status === 'pending') &&
          b.date === targetDate &&
          b.timeSlot === slot
      );
      if (existing) {
        return {
          busy: true,
          reason: existing.status === 'approved' ? 'Booked (Approved)' : 'Booked (Pending)',
          kind: 'booked',
        };
      }
    }
    return { busy: false, reason: 'Free', kind: 'free' };
  };

  const healthyCount = healthyPcIds.length;
  const maxBookable = Math.max(0, healthyCount - BACKUP_BUFFER);

  const handleBookSubmit = (e) => {
    e.preventDefault();
    if (!isVerifiedFaculty || maxBookable <= 0) return;
    const count = Math.max(1, Math.min(maxBookable, Number(studentCount) || 1));
    onSubmitBooking({
      date,
      timeSlot: timeSlot.trim(),
      quizTitle: quizTitle.trim(),
      studentCount: count,
      notes: notes.trim(),
    });
    setTimeSlot('');
    setQuizTitle('');
    setStudentCount(1);
    setNotes('');
  };

  const handleStudentExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const booking = bookings.find((b) => b.id === activeBookingId);
    if (!file || !booking) return;
    try {
      const parsed = parseQuizStudentsExcel(await file.arrayBuffer(), booking.studentCount);
      const allotted = Array.isArray(booking.allottedPcs) ? booking.allottedPcs : [];
      const mappedStudents = parsed.map((st, idx) => ({
        rollNo: st.rollNo,
        name: st.name,
        pcId: allotted[idx] || null,
      }));
      await onSaveBookingDetails(booking, {
        students: mappedStudents,
      });
      onToast(`Uploaded ${mappedStudents.length} student(s) & mapped to allotted PCs!`);
    } catch (err) {
      console.error('Student Excel upload error:', err);
      onToast(err?.message || 'Could not parse Student Roll No Excel.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                PC Lab Booking &amp; Quiz Management
              </h2>
              <p className="text-xs text-slate-300">
                {lab.name} · Healthy PCs: {healthyCount} · Max Bookable: {maxBookable} (5 Backup Reserved)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close lab booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Live Capacity Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Healthy PCs Now</span>
              <div className="mt-1 text-xl font-bold font-mono text-[#1EA83C]">{healthyCount}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Runtime Backup</span>
              <div className="mt-1 text-xl font-bold font-mono text-amber-600">{BACKUP_BUFFER} PCs</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-semibold uppercase text-slate-400">Max Bookable</span>
              <div className="mt-1 text-xl font-bold font-mono text-[#333545]">{maxBookable} PCs</div>
            </div>
          </div>

          {/* Faculty Booking Request Form */}
          {isVerifiedFaculty ? (
            <form
              onSubmit={handleBookSubmit}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-[#F84464]" />
                  Request PC Lab Booking
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-[#1EA83C]/30 text-[10px] font-bold text-[#1EA83C] inline-flex items-center gap-1">
                  <BadgeCheck className="w-3 h-3" />
                  Verified {userProfile?.role === 'Staff' ? 'Staff' : 'Faculty'} ({userProfile?.name || user?.displayName})
                </span>
              </div>

              {maxBookable <= 0 ? (
                <div className="rounded-lg border border-rose-200 bg-[#FFF0F3] px-3.5 py-2.5 text-xs font-semibold text-[#D91B42] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Currently not enough Healthy PCs (need &gt; 5 healthy PCs to keep 5 backup PCs).
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs text-[#1F2533]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                        Time Slot (Click to View Timetable) *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={timeSlot}
                          onFocus={() => setSlotPickerOpen(true)}
                          onClick={() => setSlotPickerOpen(true)}
                          onChange={(e) => setTimeSlot(e.target.value)}
                          placeholder="Click to pick from Lab Timetable"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs text-[#1F2533] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                        <Clock className="w-3.5 h-3.5 text-[#F84464] absolute right-2.5 top-2.5 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                        Course / Quiz Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                        placeholder="e.g. CS201 Mid-Term Quiz"
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs text-[#1F2533]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                        Students / PCs (Max {maxBookable}) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={maxBookable}
                        value={studentCount}
                        onChange={(e) => setStudentCount(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-mono font-bold text-[#1F2533]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <input
                      type="text"
                      maxLength={200}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional note for Lab Creator (e.g. Safe Exam Browser / Internet off)..."
                      className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs text-[#1F2533]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white shadow-sm shrink-0"
                    >
                      Send Booking Request
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Lab Creator ke approve karne ke baad aap Student Roll No Excel aur Quiz Password share kar paayenge.
                  </p>

                  {slotPickerOpen && (
                    <div className="rounded-xl border border-slate-300 bg-[#F5F5FA] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#F84464]" />
                          <span>
                            Lab Timetable for {date} ({selectedDay}) — Click any Free slot to pick
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSlotPickerOpen(false)}
                          className="text-[11px] font-semibold text-slate-500 hover:text-[#1F2533]"
                        >
                          Hide Timetable
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {TIME_SLOTS.map((slot) => {
                          const st = getSlotStatus(selectedDay, slot, date);
                          const isSelected = timeSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={st.busy}
                              onClick={() => {
                                setTimeSlot(slot);
                                setSlotPickerOpen(false);
                              }}
                              className={`p-2 rounded-lg border text-left transition-all ${
                                st.busy
                                  ? st.kind === 'booked'
                                    ? 'bg-amber-50 border-amber-300 text-amber-800 cursor-not-allowed opacity-80'
                                    : 'bg-[#FFF0F3] border-[#F84464]/40 text-[#D91B42] cursor-not-allowed opacity-80'
                                  : isSelected
                                  ? 'bg-[#333545] border-[#333545] text-white shadow-sm'
                                  : 'bg-white border-[#1EA83C]/50 text-[#1F2533] hover:bg-emerald-50'
                              }`}
                            >
                              <div className="text-[10px] font-mono font-bold">{slot}</div>
                              <div
                                className={`text-[10px] mt-0.5 font-semibold truncate ${
                                  st.busy
                                    ? ''
                                    : isSelected
                                    ? 'text-emerald-300'
                                    : 'text-[#1EA83C]'
                                }`}
                              >
                                {st.busy ? st.reason : 'Free · Pick'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </form>
          ) : !canEdit && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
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
                  className="px-3 py-1.5 rounded-lg bg-[#333545] text-white font-semibold shrink-0"
                >
                  Open My Profile
                </button>
              )}
            </div>
          )}

          {/* Lab Creator Weekly Timetable Editor */}
          {canEdit && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#F84464]" />
                    Weekly Lab Timetable (Free vs Class Slots)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Faculty booking karte waqt yahi timetable dekhegi. Busy slots par class name set karein.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {editingTimetable ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSaveTimetable && onSaveTimetable(ttDraft);
                          setEditingTimetable(false);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save Timetable
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTtDraft(lab.timetable || {});
                          setEditingTimetable(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setTtDraft(lab.timetable || {});
                        setEditingTimetable(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white"
                    >
                      Edit Timetable
                    </button>
                  )}
                </div>
              </div>

              {editingTimetable && (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-[10px] border-collapse">
                    <thead>
                      <tr className="bg-[#333545] text-white">
                        <th className="p-2 text-left border-r border-white/10">Time Slot</th>
                        {WEEK_DAYS.map((d) => (
                          <th key={d} className="p-2 text-center border-r border-white/10">
                            {d}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {TIME_SLOTS.map((slot) => (
                        <tr key={slot}>
                          <td className="p-1.5 font-mono font-bold text-[#1F2533] border-r border-slate-200 whitespace-nowrap bg-[#F5F5FA]">
                            {slot}
                          </td>
                          {WEEK_DAYS.map((d) => {
                            const val = ttDraft?.[d]?.[slot] || '';
                            return (
                              <td key={d} className="p-1 border-r border-slate-200 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextLabel = window.prompt(
                                      `${d} (${slot})\nClass / Course name daalein (ya khaali chhodein Free karne ke liye):`,
                                      val
                                    );
                                    if (nextLabel === null) return;
                                    const trimmed = nextLabel.trim();
                                    setTtDraft((prev) => {
                                      const dayObj = { ...(prev[d] || {}) };
                                      if (trimmed) dayObj[slot] = trimmed;
                                      else delete dayObj[slot];
                                      return { ...prev, [d]: dayObj };
                                    });
                                  }}
                                  className={`w-full px-1.5 py-1 rounded text-[10px] font-semibold transition-colors ${
                                    val
                                      ? 'bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/40'
                                      : 'bg-emerald-50 text-[#1EA83C] border border-[#1EA83C]/30 hover:bg-emerald-100'
                                  }`}
                                >
                                  {val || 'Free'}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Hidden Excel input for Roll No upload */}
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleStudentExcelUpload}
          />

          {/* Bookings List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {canEdit ? `Lab Booking Requests (${visibleBookings.length})` : `My Lab Bookings (${visibleBookings.length})`}
            </h3>
            {visibleBookings.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                No PC Lab booking requests yet.
              </div>
            ) : (
              visibleBookings.map((b) => {
                const isOwnerFaculty = Boolean(user && b.facultyUid === user.uid);
                const allotted = Array.isArray(b.allottedPcs) ? b.allottedPcs : [];
                const backup = Array.isArray(b.backupPcs) ? b.backupPcs : [];
                const students = Array.isArray(b.students) ? b.students : [];
                const pwdVisible = Boolean(showPwdMap[b.id]);

                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#1F2533]">{b.quizTitle}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              b.status === 'approved'
                                ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                                : b.status === 'rejected'
                                ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40'
                                : b.status === 'withdrawn'
                                ? 'bg-slate-100 text-slate-500 border-slate-300'
                                : 'bg-amber-50 text-amber-700 border-amber-300'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          <strong>{b.date}</strong> · {b.timeSlot} · <strong>{b.studentCount} PCs</strong> requested
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Faculty: <strong>{b.facultyName}</strong> ({b.facultyEmail}) · {b.facultyDept}
                        </div>
                        {b.notes && (
                          <div className="text-[11px] text-slate-600 mt-1 italic">Note: {b.notes}</div>
                        )}
                        {b.rejectReason && (
                          <div className="text-[11px] text-[#D91B42] mt-1">Reason: {b.rejectReason}</div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {canEdit && b.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onApproveBooking(b)}
                              className="px-3 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve &amp; Allot
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const reason = window.prompt('Optional reject reason:', '') ?? null;
                                if (reason !== null) onRejectBooking(b, reason.trim());
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-[#FFF0F3] text-xs font-semibold text-[#D91B42] flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {isOwnerFaculty && (b.status === 'pending' || b.status === 'approved') && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Withdraw booking "${b.quizTitle}"?`)) {
                                onWithdrawBooking(b);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Withdraw
                          </button>
                        )}

                        {canEdit && b.status === 'approved' && !b.pcsReleased && (
                          <button
                            type="button"
                            onClick={() => onReleaseBookingPcs(b)}
                            className="px-2.5 py-1.5 rounded-lg border border-violet-300 bg-violet-50 hover:bg-violet-100 text-xs font-semibold text-violet-800"
                            title="Quiz complete hone ke baad allotted PCs ko wapas Healthy mark karein"
                          >
                            Release Reserved PCs
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Approved Section: Allotted PCs + 5 Backup PCs + Student Excel + Quiz Password + PDF */}
                    {b.status === 'approved' && (
                      <div className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-3.5 space-y-3 text-xs">
                        <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-slate-700">
                          <div>
                            <strong>Allotted ({allotted.length}):</strong>{' '}
                            <span className="font-mono">
                              {allotted.slice(0, 8).map((id) => stationName(id, 'computer')).join(', ')}
                              {allotted.length > 8 ? ` ... +${allotted.length - 8} more` : ''}
                            </span>
                          </div>
                          <div>
                            <strong className="text-amber-700">5 Backup PCs:</strong>{' '}
                            <span className="font-mono">
                              {backup.map((id) => stationName(id, 'computer')).join(', ') || 'None'}
                            </span>
                          </div>
                        </div>

                        {/* Faculty post-approval actions: Upload Roll No Excel + Share Quiz Password */}
                        {isOwnerFaculty && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveBookingId(b.id);
                                excelInputRef.current?.click();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white flex items-center gap-1.5"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              {students.length > 0
                                ? `Re-upload Roll No Excel (${students.length})`
                                : 'Upload Roll No Excel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                downloadFile(
                                  'quiz-students-template.csv',
                                  'text/csv;charset=utf-8',
                                  buildQuizStudentsTemplateCsv()
                                );
                                onToast('Student Roll No template downloaded.');
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Template
                            </button>

                            <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
                              <KeyRound className="w-3.5 h-3.5 text-[#F84464] shrink-0" />
                              <input
                                type="text"
                                maxLength={80}
                                value={passwordDrafts[b.id] ?? b.quizPassword ?? ''}
                                onChange={(e) =>
                                  setPasswordDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                                }
                                placeholder="Enter Quiz Password..."
                                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-[#1F2533]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const pwd = (passwordDrafts[b.id] ?? b.quizPassword ?? '').trim();
                                  if (!pwd) {
                                    onToast('Please enter quiz password first.');
                                    return;
                                  }
                                  onSaveBookingDetails(b, { quizPassword: pwd });
                                  onToast('Quiz password shared with Lab Creator!');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white shrink-0"
                              >
                                Share Password
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Lab Creator / Faculty view of Quiz Password & Seating PDF */}
                        {(canEdit || isOwnerFaculty) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                            <div className="flex items-center gap-2">
                              <KeyRound className="w-3.5 h-3.5 text-[#F84464]" />
                              <span className="font-semibold text-slate-700">Quiz Password:</span>
                              {b.quizPassword ? (
                                <>
                                  <span className="px-2 py-0.5 rounded bg-white border border-slate-300 font-mono font-bold text-[#1F2533]">
                                    {pwdVisible ? b.quizPassword : '••••••••'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowPwdMap((prev) => ({ ...prev, [b.id]: !prev[b.id] }))
                                    }
                                    className="p-1 rounded hover:bg-slate-200 text-slate-600"
                                    title={pwdVisible ? 'Hide password' : 'Show password'}
                                  >
                                    {pwdVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                </>
                              ) : (
                                <span className="text-slate-400 italic">Not shared by faculty yet</span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                downloadQuizSeatingPdf(lab, b);
                                onToast('Official Quiz Seating & Attendance PDF downloaded!');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#333545] hover:bg-[#F84464] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Seating &amp; Sign Sheet (PDF)
                              {students.length > 0 && ` (${students.length})`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
