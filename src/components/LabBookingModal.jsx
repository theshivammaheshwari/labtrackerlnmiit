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
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  buildQuizStudentsTemplateCsv,
  downloadFile,
  formatTime12h,
  getLabTimetableEntries,
  parseQuizStudentsExcel,
  parseSlotTo24h,
  stationName,
  timesOverlap,
} from '../utils/tracker';
import { downloadQuizSeatingPdf } from '../utils/pdfRegisters';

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

function getWeekDates(baseDateStr) {
  const base = baseDateStr ? new Date(`${baseDateStr}T00:00:00`) : new Date();
  const sun = new Date(base);
  sun.setDate(base.getDate() - base.getDay());
  return WEEK_DAYS.map((dayName, idx) => {
    const d = new Date(sun);
    d.setDate(sun.getDate() + idx);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return { dayName, iso, label };
  });
}

function shiftDateIso(dateStr, deltaDays) {
  const d = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  d.setDate(d.getDate() + deltaDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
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
  onOpenMultiBooking,
  onToast,
}) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('');
  const [quizTitle, setQuizTitle] = useState('');
  const [studentCount, setStudentCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [slotPickerOpen, setSlotPickerOpen] = useState(false);
  const [showWeeklyTt, setShowWeeklyTt] = useState(true);
  const [customStart, setCustomStart] = useState('14:00');
  const [customEnd, setCustomEnd] = useState('16:00');

  const [passwordDrafts, setPasswordDrafts] = useState({});
  const [showPwdMap, setShowPwdMap] = useState({});
  const [activeBookingId, setActiveBookingId] = useState(null);
  const excelInputRef = useRef(null);

  if (!open || !lab) return null;

  const ttEntries = getLabTimetableEntries(lab);
  const selectedDay = getDayKey(date);
  const visibleBookings = canEdit
    ? bookings
    : bookings.filter((b) => user && b.facultyUid === user.uid);

  const getDowntimeForDate = (targetDate) => {
    if (!targetDate) return null;
    const list = Array.isArray(lab?.notices) ? lab.notices : [];
    return (
      list.find((n) => {
        if (n.active === false || !n.blockBookings) return false;
        if (!n.fromDate && !n.toDate) return false;
        if (n.fromDate && targetDate < n.fromDate) return false;
        if (n.toDate && targetDate > n.toDate) return false;
        return true;
      }) || null
    );
  };

  const activeDowntimeOnDate = getDowntimeForDate(date);

  const getRangeStatus = (dayKey, startTime, endTime, targetDate = null) => {
    const dtNotice = getDowntimeForDate(targetDate);
    if (dtNotice) {
      return { busy: true, reason: `Downtime: ${dtNotice.title}`, kind: 'class' };
    }
    const ttConflict = ttEntries.find(
      (e) =>
        e.day === dayKey &&
        isEntryActiveOnDate(e, targetDate) &&
        timesOverlap(startTime, endTime, e.startTime, e.endTime)
    );
    if (ttConflict) {
      return { busy: true, reason: `Class: ${ttConflict.course}`, kind: 'class' };
    }
    if (targetDate) {
      const bookingConflict = bookings.find((b) => {
        if (b.status !== 'approved' && b.status !== 'pending') return false;
        if (b.date !== targetDate) return false;
        const parsed = parseSlotTo24h(b.timeSlot);
        if (!parsed) return b.timeSlot === `${formatTime12h(startTime)} - ${formatTime12h(endTime)}`;
        return timesOverlap(startTime, endTime, parsed.startTime, parsed.endTime);
      });
      if (bookingConflict) {
        return {
          busy: true,
          reason: bookingConflict.status === 'approved' ? 'Booked (Approved)' : 'Booked (Pending)',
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
    if (activeDowntimeOnDate) {
      onToast?.(`Bookings are blocked on ${date}: ${activeDowntimeOnDate.title}`);
      return;
    }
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
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-7xl max-h-[94vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                PC Lab Booking &amp; Quiz Management
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                {lab.name} · Healthy PCs: {healthyCount} · Max Bookable: {maxBookable} (5 Backup Reserved)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenMultiBooking && (
              <button
                type="button"
                onClick={onOpenMultiBooking}
                className="px-3 py-1.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-bold text-white shadow-sm transition-colors"
                title="Book multiple PC labs together for the same date & time slot"
              >
                Book Multiple Labs →
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close lab booking modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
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
                  {activeDowntimeOnDate && (
                    <div className="rounded-lg border border-[#F84464] bg-[#FFF0F3] px-3.5 py-2.5 text-xs font-bold text-[#D91B42] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Lab Downtime on {date}: {activeDowntimeOnDate.title} (Bookings blocked)
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm text-[#1F2533]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Time Slot (Click for Timetable) *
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
                          placeholder="Click to pick from Timetable"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm text-[#1F2533] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                        <Clock className="w-4 h-4 text-[#F84464] absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Course / Quiz Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                        placeholder="e.g. CS201 Mid-Term Quiz"
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm text-[#1F2533]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                        Students / PCs (Max {maxBookable}) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={maxBookable}
                        value={studentCount}
                        onChange={(e) => setStudentCount(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm font-mono font-bold text-[#1F2533]"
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
                      className="flex-1 min-w-[240px] rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm text-[#1F2533]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white shadow-sm shrink-0"
                    >
                      Send Booking Request
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Once the Lab In-Charge approves your booking, you can upload the Student Roll No. Excel sheet and set the Quiz Password.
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

                      {(() => {
                        const dayClasses = ttEntries.filter(
                          (e) => e.day === selectedDay && isEntryActiveOnDate(e, date)
                        );
                        const dayBookings = bookings.filter(
                          (b) =>
                            (b.status === 'approved' || b.status === 'pending') &&
                            b.date === date
                        );
                        return (
                          <div className="text-[11px] text-slate-600 bg-white rounded-lg border border-slate-200 px-3 py-1.5 flex flex-wrap gap-x-4 gap-y-1">
                            <span>
                              <strong>{selectedDay} Classes:</strong>{' '}
                              {dayClasses.length > 0
                                ? dayClasses
                                    .map(
                                      (c) =>
                                        `${c.course} (${formatTime12h(c.startTime)}–${formatTime12h(c.endTime)})`
                                    )
                                    .join(', ')
                                : 'None'}
                            </span>
                            {dayBookings.length > 0 && (
                              <span className="text-amber-700">
                                <strong>Booked on {date}:</strong>{' '}
                                {dayBookings.map((b) => b.timeSlot).join(', ')}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {QUICK_SLOTS.map((qs) => {
                          const slotLabel = `${formatTime12h(qs.start)} - ${formatTime12h(qs.end)}`;
                          const st = getRangeStatus(selectedDay, qs.start, qs.end, date);
                          const isSelected = timeSlot === slotLabel;
                          return (
                            <button
                              key={slotLabel}
                              type="button"
                              disabled={st.busy}
                              onClick={() => {
                                setTimeSlot(slotLabel);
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
                              <div className="text-[10px] font-mono font-bold">{slotLabel}</div>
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

                      {/* Custom 2hr / 3hr / Any Time Range Picker */}
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#1F2533]">Custom Duration (2hr / 3hr / Any):</span>
                        <input
                          type="time"
                          value={customStart}
                          onChange={(e) => setCustomStart(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                        <span>to</span>
                        <input
                          type="time"
                          value={customEnd}
                          onChange={(e) => setCustomEnd(e.target.value)}
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                        {(() => {
                          const valid = customStart && customEnd && customStart < customEnd;
                          const st = valid ? getRangeStatus(selectedDay, customStart, customEnd, date) : null;
                          return (
                            <>
                              <button
                                type="button"
                                disabled={!valid || st?.busy}
                                onClick={() => {
                                  setTimeSlot(`${formatTime12h(customStart)} - ${formatTime12h(customEnd)}`);
                                  setSlotPickerOpen(false);
                                }}
                                className="px-3 py-1 rounded-lg bg-[#333545] hover:bg-[#1F2533] disabled:opacity-40 text-white text-xs font-semibold"
                              >
                                Use Custom Slot
                              </button>
                              {valid && st?.busy && (
                                <span className="text-[11px] font-semibold text-[#D91B42]">
                                  Overlaps with {st.reason}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </>
              )}
            </form>
          ) : !canEdit && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong>Only Verified Faculty / Staff can book PC Labs.</strong> If you are a Faculty or Staff member, please save your Role as{' '}
                <strong>Faculty</strong> or <strong>Staff</strong> in <strong>My Profile</strong> to request one-time Admin verification.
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

          {/* Read-Only Full Weekly Timetable (Sun–Sat) for Everyone */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#F84464]" />
                  Weekly Lab Timetable (Sunday – Saturday)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Admin-managed official timetable · Sabhi users ko same schedule dikhta hai.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWeeklyTt((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#F5F5FA] hover:bg-slate-200 text-xs font-semibold text-[#1F2533]"
              >
                {showWeeklyTt ? 'Hide Weekly Grid' : 'View Weekly Timetable'}
              </button>
            </div>

            {showWeeklyTt && (() => {
              const weekCols = getWeekDates(date);
              const todayIso = new Date().toISOString().slice(0, 10);
              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F5F5FA] border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDate(shiftDateIso(date, -7))}
                        className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-100"
                        title="Previous Week"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-bold text-[#1F2533] px-1">
                        {weekCols[0].label} – {weekCols[6].label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDate(shiftDateIso(date, 7))}
                        className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-100"
                        title="Next Week"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDate(todayIso)}
                        className="ml-1 px-2 py-0.5 rounded border border-slate-300 bg-white hover:border-[#F84464] text-[11px] font-semibold text-slate-600"
                      >
                        Today
                      </button>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] font-semibold">
                      <span className="flex items-center gap-1 text-[#D91B42]">
                        <span className="w-2 h-2 rounded-full bg-[#F84464]" /> Class
                      </span>
                      <span className="flex items-center gap-1 text-amber-700">
                        <span className="w-2 h-2 rounded-full bg-amber-500" /> Quiz Booked
                      </span>
                      <span className="flex items-center gap-1 text-[#1EA83C]">
                        <span className="w-2 h-2 rounded-full bg-[#1EA83C]" /> Free
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <div className="grid grid-cols-7 min-w-[720px] border border-slate-200 rounded-xl overflow-hidden bg-white">
                      {weekCols.map((col) => {
                        const isSelected = col.iso === date;
                        const isToday = col.iso === todayIso;
                        const dayClasses = ttEntries
                          .filter((e) => e.day === col.dayName && isEntryActiveOnDate(e, col.iso))
                          .sort((a, b) => a.startTime.localeCompare(b.startTime));
                        const dayBookings = bookings.filter(
                          (b) =>
                            (b.status === 'approved' || b.status === 'pending') &&
                            b.date === col.iso
                        );

                        return (
                          <div
                            key={col.iso}
                            onClick={() => setDate(col.iso)}
                            className={`border-r last:border-r-0 border-slate-200 flex flex-col cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#FFF0F3]/25' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <div
                              className={`px-2.5 py-2.5 text-center border-b border-slate-200 ${
                                isSelected
                                  ? 'bg-[#F84464] text-white'
                                  : isToday
                                  ? 'bg-[#333545] text-white'
                                  : 'bg-[#F5F5FA] text-[#1F2533]'
                              }`}
                            >
                              <div className="text-xs font-bold uppercase opacity-90">
                                {col.dayName}
                              </div>
                              <div className="text-sm font-extrabold">{col.label}</div>
                            </div>

                            <div className="p-2 space-y-2 flex-1 min-h-[140px]">
                              {dayClasses.map((item) => (
                                <div
                                  key={item.id}
                                  className="rounded-lg border border-[#F84464]/40 bg-[#FFF0F3] px-2.5 py-2 text-xs"
                                >
                                  <div className="font-bold text-[#D91B42] leading-snug" title={item.course}>
                                    {item.course}
                                  </div>
                                  <div className="font-mono text-[11px] text-slate-700 mt-1">
                                    {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                                  </div>
                                  {(item.facultyName || item.taNames) && (
                                    <div className="text-[10px] text-slate-600 mt-0.5 leading-tight">
                                      {item.facultyName && <div>Fac: {item.facultyName}</div>}
                                      {item.taNames && <div>TA: {item.taNames}</div>}
                                    </div>
                                  )}
                                </div>
                              ))}

                              {dayBookings.map((b) => (
                                <div
                                  key={b.id}
                                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs"
                                >
                                  <div className="font-bold text-amber-900">
                                    Booked ({b.status})
                                  </div>
                                  <div className="font-mono text-[11px] text-amber-800 mt-1">
                                    {b.timeSlot}
                                  </div>
                                </div>
                              ))}

                              {dayClasses.length === 0 && dayBookings.length === 0 && (
                                <div className="h-full flex items-center justify-center text-xs font-semibold text-[#1EA83C] py-8">
                                  Free
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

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
