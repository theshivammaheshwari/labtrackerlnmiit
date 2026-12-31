import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Tv,
  AlertTriangle,
  Megaphone,
  Calendar,
  Clock,
  ShieldCheck,
  Monitor,
} from 'lucide-react';
import {
  DEFAULT_TOTAL_PCS,
  FIXTURE_IDS,
  GRID_FIXTURES,
  LAB_TYPES,
  STATUS_LABELS,
  STATUS_STYLES,
  formatTime12h,
  getLabTimetableEntries,
  isFixtureId,
  stationName,
} from '../utils/tracker';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function KioskDisplayModal({
  open,
  lab,
  records = {},
  layout = { rows: 6, cols: 15, seats: [] },
  bookings = [],
  safetySummary,
  activeNotices = [],
  onClose,
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const labType = lab?.labType || 'computer';
  const totalPcs = lab?.totalPcs || DEFAULT_TOTAL_PCS;
  const unitPlural = LAB_TYPES[labType]?.pluralLabel || 'PCs';

  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const todayDay = WEEK_DAYS[now.getDay()] || 'Sun';
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const counts = useMemo(() => {
    const c = { ok: 0, open: 0, progress: 0, resolved: 0, reserved: 0 };
    for (let id = 1; id <= totalPcs; id++) {
      const st = records[id]?.status || 'ok';
      c[st] = (c[st] || 0) + 1;
    }
    return c;
  }, [records, totalPcs]);

  const todayClasses = useMemo(() => {
    if (!lab) return [];
    return getLabTimetableEntries(lab)
      .filter((e) => {
        if (e.day !== todayDay) return false;
        if (e.validFrom && todayIso < e.validFrom) return false;
        if (e.validTo && todayIso > e.validTo) return false;
        return true;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [lab, todayDay, todayIso]);

  const todayBookings = useMemo(
    () =>
      (Array.isArray(bookings) ? bookings : []).filter(
        (b) => b.status === 'approved' && b.date === todayIso
      ),
    [bookings, todayIso]
  );

  const rowsArray = useMemo(() => {
    const list = [];
    for (let r = 0; r < layout.rows; r++) {
      list.push(layout.seats.slice(r * layout.cols, (r + 1) * layout.cols));
    }
    return list;
  }, [layout]);

  if (!open || !lab) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1C28] text-white flex flex-col overflow-hidden">
      {/* Top Kiosk Header */}
      <header className="px-6 py-3.5 bg-[#272938] border-b border-white/10 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3.5">
          <div className="bg-white rounded-lg px-2 py-1 shrink-0">
            <img src="/lnmiit-logo.svg" alt="LNMIIT" className="h-9 w-auto object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Tv className="w-5 h-5 text-[#F84464]" />
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{lab.name}</h1>
              {lab.department && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-bold text-slate-200">
                  {lab.department}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              {lab.location} · In-Charge: {lab.ownerName || 'Lab Staff'} · Live Status Board
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xl sm:text-2xl font-mono font-extrabold text-emerald-300 leading-none">
              {now.toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {now.toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#F84464] hover:bg-[#E03554] text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 shadow-lg"
          >
            <X className="w-4 h-4" />
            Exit TV Mode
          </button>
        </div>
      </header>

      {/* Active Notice Banner */}
      {activeNotices.length > 0 && (
        <div className="px-6 py-2.5 bg-[#F84464] text-white flex flex-wrap items-center justify-center gap-4 text-sm font-bold shrink-0">
          {activeNotices.map((n) => (
            <span key={n.id} className="inline-flex items-center gap-2">
              {n.type === 'downtime' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <Megaphone className="w-4 h-4 shrink-0" />
              )}
              <span>{n.title}</span>
              {n.message && <span className="font-normal opacity-90">— {n.message}</span>}
            </span>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left 3 Columns: Live Floor Map & KPI Strip */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-xl bg-[#272938] border border-white/10 p-3.5">
              <div className="text-[11px] uppercase text-slate-400 font-semibold">
                Total {unitPlural}
              </div>
              <div className="text-2xl font-mono font-extrabold text-white mt-0.5">{totalPcs}</div>
            </div>
            <div className="rounded-xl bg-[#272938] border border-emerald-500/30 p-3.5">
              <div className="text-[11px] uppercase text-emerald-300 font-semibold">Healthy</div>
              <div className="text-2xl font-mono font-extrabold text-emerald-400 mt-0.5">
                {counts.ok}
              </div>
            </div>
            <div className="rounded-xl bg-[#272938] border border-[#F84464]/40 p-3.5">
              <div className="text-[11px] uppercase text-rose-300 font-semibold">Open Issues</div>
              <div className="text-2xl font-mono font-extrabold text-[#F84464] mt-0.5">
                {counts.open + counts.progress}
              </div>
            </div>
            <div className="rounded-xl bg-[#272938] border border-violet-400/30 p-3.5">
              <div className="text-[11px] uppercase text-violet-300 font-semibold">Reserved</div>
              <div className="text-2xl font-mono font-extrabold text-violet-300 mt-0.5">
                {counts.reserved}
              </div>
            </div>
            <div className="rounded-xl bg-[#272938] border border-white/10 p-3.5">
              <div className="text-[11px] uppercase text-slate-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Safety
              </div>
              <div className="text-sm font-bold text-white mt-1.5">
                {safetySummary?.label || 'Not Configured'}
              </div>
            </div>
          </div>

          <div className="flex-1 rounded-2xl bg-white text-[#1F2533] p-4 sm:p-5 shadow-xl flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
              <div className="text-sm font-extrabold flex items-center gap-2">
                <Monitor className="w-4 h-4 text-[#F84464]" />
                Live {LAB_TYPES[labType]?.unitLabel || 'PC'} Floor Map
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border-2 border-[#1EA83C] bg-white inline-block" />
                  Healthy
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border-2 border-[#F84464] bg-[#FFF0F3] inline-block" />
                  Open
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border-2 border-amber-500 bg-amber-50 inline-block" />
                  In Progress
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border-2 border-violet-600 bg-violet-50 inline-block" />
                  Reserved
                </span>
              </div>
            </div>

            <div className="space-y-1.5 overflow-x-auto">
              {rowsArray.map((rowSeats, rIdx) => (
                <div
                  key={rIdx}
                  className="flex items-center gap-1.5"
                  style={{ '--cols': layout.cols }}
                >
                  <span className="w-5 shrink-0 text-center font-mono text-xs font-bold text-slate-400">
                    {String.fromCharCode(65 + rIdx)}
                  </span>
                  <div className="flex-1 seat-grid-row">
                    {rowSeats.map((id, cIdx) => {
                      if (!id) {
                        return (
                          <div
                            key={`empty-${rIdx}-${cIdx}`}
                            className="seat-tile opacity-0 pointer-events-none"
                          />
                        );
                      }
                      const state = records[id]?.status || 'ok';
                      const style = STATUS_STYLES[state];
                      const isFx = isFixtureId(id);
                      return (
                        <div
                          key={id}
                          className={`seat-tile flex flex-col items-center justify-center ${
                            isFx ? 'border-dashed' : ''
                          } ${style.card}`}
                        >
                          <span className="seat-code font-mono font-bold">
                            {isFx ? GRID_FIXTURES[id].shortLabel : String(id).padStart(2, '0')}
                          </span>
                          {!isFx && (
                            <span className="seat-status hidden sm:block font-medium opacity-80 truncate max-w-full">
                              {STATUS_LABELS[state]}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Today's Timetable & Approved Bookings */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-[#272938] border border-white/10 p-4 space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-2 text-white">
              <Calendar className="w-4 h-4 text-[#F84464]" />
              Today&apos;s Timetable ({todayDay})
            </h2>
            {todayClasses.length === 0 ? (
              <p className="text-xs text-emerald-300 font-semibold py-2">
                No scheduled classes today.
              </p>
            ) : (
              <div className="space-y-2">
                {todayClasses.map((cls) => {
                  const isLiveNow =
                    currentHHMM >= cls.startTime && currentHHMM < cls.endTime;
                  return (
                    <div
                      key={cls.id}
                      className={`rounded-xl p-3 border text-xs ${
                        isLiveNow
                          ? 'bg-[#F84464]/20 border-[#F84464] text-white'
                          : 'bg-white/5 border-white/10 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold truncate">{cls.course}</span>
                        {isLiveNow && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F84464] text-[10px] font-bold uppercase shrink-0">
                            Live Now
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-slate-300 mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime12h(cls.startTime)} – {formatTime12h(cls.endTime)}
                      </div>
                      {(cls.facultyName || cls.taNames) && (
                        <div className="text-[11px] text-slate-400 mt-1">
                          {cls.facultyName ? `Faculty: ${cls.facultyName}` : ''}
                          {cls.facultyName && cls.taNames ? ' · ' : ''}
                          {cls.taNames ? `TA: ${cls.taNames}` : ''}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {labType === 'computer' && (
            <div className="rounded-2xl bg-[#272938] border border-white/10 p-4 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2 text-white">
                <Clock className="w-4 h-4 text-amber-400" />
                Today&apos;s Quiz Bookings
              </h2>
              {todayBookings.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No quiz bookings scheduled today.</p>
              ) : (
                <div className="space-y-2">
                  {todayBookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl p-3 bg-amber-500/10 border border-amber-400/30 text-xs space-y-1"
                    >
                      <div className="font-bold text-amber-200">{b.quizTitle}</div>
                      <div className="font-mono text-[11px] text-white">{b.timeSlot}</div>
                      <div className="text-[11px] text-slate-300">
                        {b.facultyName} · {b.studentCount} PCs
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
