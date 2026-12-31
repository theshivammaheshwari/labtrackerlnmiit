import React, { useEffect, useMemo, useState } from 'react';
import { X, Radio, CheckCircle2, Clock, Monitor, ArrowRight } from 'lucide-react';
import { db, collection, onSnapshot, query, orderBy } from '../firebase';
import {
  DEFAULT_TOTAL_PCS,
  formatTime12h,
  getLabTimetableEntries,
  parseSlotTo24h,
  timesOverlap,
} from '../utils/tracker';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function addMinutes(hhmm, mins) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + mins);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function FreeLabsNowModal({
  open,
  labs = [],
  user,
  onSelectLab,
  onClose,
}) {
  const [bookingsByLab, setBookingsByLab] = useState({});
  const [filterType, setFilterType] = useState('computer'); // 'computer' | 'all'
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, [open]);

  const pcLabs = useMemo(
    () => labs.filter((l) => (l.labType || 'computer') === 'computer'),
    [labs]
  );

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
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setBookingsByLab((prev) => ({ ...prev, [l.id]: list }));
        },
        () => {}
      );
    });
    return () => unsubs.forEach((u) => u && u());
  }, [open, user, pcLabs]);

  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const todayDay = WEEK_DAYS[now.getDay()] || 'Sun';
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const nextCheckHHMM = addMinutes(currentHHMM, 15);

  const labCards = useMemo(() => {
    const target = filterType === 'computer' ? pcLabs : labs;
    return target
      .map((l) => {
        const total = l.totalPcs || DEFAULT_TOTAL_PCS;
        const recs = l.records || {};
        let healthy = 0;
        for (let id = 1; id <= total; id++) {
          if ((recs[id]?.status || 'ok') === 'ok') healthy++;
        }

        // 1. Check Downtime Notice
        const dtNotice = (Array.isArray(l.notices) ? l.notices : []).find((n) => {
          if (n.active === false || n.type !== 'downtime') return false;
          if (n.fromDate && todayIso < n.fromDate) return false;
          if (n.toDate && todayIso > n.toDate) return false;
          return true;
        });

        // 2. Check Timetable Classes today
        const todayClasses = getLabTimetableEntries(l)
          .filter((e) => {
            if (e.day !== todayDay) return false;
            if (e.validFrom && todayIso < e.validFrom) return false;
            if (e.validTo && todayIso > e.validTo) return false;
            return true;
          })
          .sort((a, b) => a.startTime.localeCompare(b.startTime));

        const activeClass = todayClasses.find((e) =>
          timesOverlap(currentHHMM, nextCheckHHMM, e.startTime, e.endTime)
        );

        // 3. Check Bookings today
        const todayBookings = (bookingsByLab[l.id] || []).filter(
          (b) => (b.status === 'approved' || b.status === 'pending') && b.date === todayIso
        );
        const activeBooking = todayBookings.find((b) => {
          const parsed = parseSlotTo24h(b.timeSlot);
          return parsed && timesOverlap(currentHHMM, nextCheckHHMM, parsed.startTime, parsed.endTime);
        });

        let busy = false;
        let statusText = 'Free Now';
        let detailText = '';

        if (dtNotice) {
          busy = true;
          statusText = 'Downtime / Closed';
          detailText = dtNotice.title;
        } else if (activeClass) {
          busy = true;
          statusText = 'In Class';
          detailText = `${activeClass.course} until ${formatTime12h(activeClass.endTime)}`;
        } else if (activeBooking) {
          busy = true;
          statusText = 'Quiz / Booked';
          detailText = `${activeBooking.quizTitle} (${activeBooking.timeSlot})`;
        } else {
          // Find next upcoming class/booking today
          const nextClass = todayClasses.find((e) => e.startTime > currentHHMM);
          detailText = nextClass
            ? `Free until ${formatTime12h(nextClass.startTime)} (${nextClass.course})`
            : 'Free for the rest of today';
        }

        return {
          lab: l,
          healthy,
          total,
          busy,
          statusText,
          detailText,
        };
      })
      .sort((a, b) => Number(a.busy) - Number(b.busy));
  }, [filterType, pcLabs, labs, bookingsByLab, todayIso, todayDay, currentHHMM, nextCheckHHMM]);

  if (!open) return null;

  const freeCount = labCards.filter((c) => !c.busy).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#1EA83C] text-white">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Free Labs Right Now</h2>
              <p className="text-xs text-slate-300">
                {todayDay}, {todayIso} · {formatTime12h(currentHHMM)} · {freeCount} of {labCards.length} lab(s) available
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterType('computer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                filterType === 'computer'
                  ? 'bg-[#333545] text-white border-[#333545]'
                  : 'bg-[#F5F5FA] text-slate-600 border-slate-200'
              }`}
            >
              PC Labs Only ({pcLabs.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                filterType === 'all'
                  ? 'bg-[#333545] text-white border-[#333545]'
                  : 'bg-[#F5F5FA] text-slate-600 border-slate-200'
              }`}
            >
              All Labs ({labs.length})
            </button>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Checked against Timetable, Quiz Bookings &amp; Downtime Notices
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {labCards.map((c) => (
            <div
              key={c.lab.id}
              className={`rounded-xl border p-4 bg-white shadow-sm flex flex-col justify-between gap-3 ${
                c.busy ? 'border-slate-200 opacity-85' : 'border-[#1EA83C]/50 ring-1 ring-[#1EA83C]/20'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-bold text-[#1F2533]">{c.lab.name}</div>
                  <div className="text-xs text-slate-500">
                    {c.lab.department ? `${c.lab.department} · ` : ''}
                    {c.lab.location}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase flex items-center gap-1 shrink-0 ${
                    c.busy
                      ? 'bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/30'
                      : 'bg-emerald-50 text-[#1EA83C] border border-[#1EA83C]/40'
                  }`}
                >
                  {c.busy ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                  {c.statusText}
                </span>
              </div>

              <div className="text-xs font-medium text-slate-700 bg-[#F5F5FA] rounded-lg px-3 py-2 border border-slate-200">
                {c.detailText}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-[#F84464]" />
                  <span>
                    <strong className="text-[#1EA83C] font-mono">{c.healthy}</strong> / {c.total} Healthy
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectLab?.(c.lab.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  Open Lab
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
