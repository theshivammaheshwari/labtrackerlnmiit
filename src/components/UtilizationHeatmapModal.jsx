import React, { useEffect, useMemo, useState } from 'react';
import { X, Activity, Calendar, Clock } from 'lucide-react';
import { db, collection, onSnapshot, query, orderBy } from '../firebase';
import { formatTime12h, getLabTimetableEntries, parseSlotTo24h, timesOverlap } from '../utils/tracker';

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
];

function nextHour(hhmm) {
  const h = Number(hhmm.slice(0, 2));
  return `${String(h + 1).padStart(2, '0')}:00`;
}

function getWeekDayMap(refDateStr) {
  const base = refDateStr ? new Date(`${refDateStr}T00:00:00`) : new Date();
  const day = base.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(base);
  mon.setDate(base.getDate() + diffToMon);
  const map = {};
  WEEK_DAYS.forEach((dName, idx) => {
    const dt = new Date(mon);
    dt.setDate(mon.getDate() + idx);
    map[dName] = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
  });
  return map;
}

export default function UtilizationHeatmapModal({ open, labs = [], user, onClose }) {
  const [selectedLabFilter, setSelectedLabFilter] = useState('all');
  const [bookingsByLab, setBookingsByLab] = useState({});
  const [refDate, setRefDate] = useState(() => new Date().toISOString().slice(0, 10));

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
    return () => {
      unsubs.forEach((u) => u && u());
    };
  }, [open, user, pcLabs]);

  const weekIsoByDay = useMemo(() => getWeekDayMap(refDate), [refDate]);

  const targetLabs = useMemo(() => {
    if (selectedLabFilter === 'all') return labs;
    return labs.filter((l) => l.id === selectedLabFilter);
  }, [labs, selectedLabFilter]);

  const heatmapGrid = useMemo(() => {
    const grid = {};
    for (const day of WEEK_DAYS) {
      const dateIso = weekIsoByDay[day];
      grid[day] = {};
      for (const hr of HOURS) {
        const endHr = nextHour(hr);
        const busyItems = [];

        for (const l of targetLabs) {
          const ttEntries = getLabTimetableEntries(l);
          const ttHit = ttEntries.find((e) => {
            if (e.day !== day) return false;
            if (e.validFrom && dateIso < e.validFrom) return false;
            if (e.validTo && dateIso > e.validTo) return false;
            return timesOverlap(hr, endHr, e.startTime, e.endTime);
          });

          const labBookings = bookingsByLab[l.id] || [];
          const bkHit = labBookings.find((b) => {
            if (b.status !== 'approved' && b.status !== 'pending') return false;
            if (b.date !== dateIso) return false;
            const parsed = parseSlotTo24h(b.timeSlot);
            if (!parsed) return false;
            return timesOverlap(hr, endHr, parsed.startTime, parsed.endTime);
          });

          if (ttHit || bkHit) {
            busyItems.push({
              labName: l.name,
              label: ttHit ? ttHit.course : `Quiz: ${bkHit.quizTitle}`,
              kind: ttHit ? 'class' : 'booking',
            });
          }
        }

        grid[day][hr] = {
          count: busyItems.length,
          total: Math.max(1, targetLabs.length),
          items: busyItems,
        };
      }
    }
    return grid;
  }, [targetLabs, weekIsoByDay, bookingsByLab]);

  const labUtilizationRows = useMemo(() => {
    const totalWeeklySlots = 6 * 10; // Mon-Sat, 8 AM - 6 PM (60 hours benchmark)
    return labs.map((l) => {
      let classHours = 0;
      let bookingHours = 0;
      for (const day of WEEK_DAYS) {
        if (day === 'Sun') continue;
        const dateIso = weekIsoByDay[day];
        for (const hr of HOURS.slice(0, 10)) {
          const endHr = nextHour(hr);
          const ttEntries = getLabTimetableEntries(l);
          const hasClass = ttEntries.some((e) => {
            if (e.day !== day) return false;
            if (e.validFrom && dateIso < e.validFrom) return false;
            if (e.validTo && dateIso > e.validTo) return false;
            return timesOverlap(hr, endHr, e.startTime, e.endTime);
          });
          if (hasClass) {
            classHours++;
          } else {
            const labBookings = bookingsByLab[l.id] || [];
            const hasBk = labBookings.some((b) => {
              if (b.status !== 'approved' && b.status !== 'pending') return false;
              if (b.date !== dateIso) return false;
              const parsed = parseSlotTo24h(b.timeSlot);
              return parsed && timesOverlap(hr, endHr, parsed.startTime, parsed.endTime);
            });
            if (hasBk) bookingHours++;
          }
        }
      }
      const totalBusy = classHours + bookingHours;
      const pct = Math.min(100, Math.round((totalBusy / totalWeeklySlots) * 100));
      return {
        lab: l,
        classHours,
        bookingHours,
        totalBusy,
        pct,
      };
    }).sort((a, b) => b.pct - a.pct);
  }, [labs, weekIsoByDay, bookingsByLab]);

  if (!open) return null;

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
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                Lab Utilization &amp; Peak-Hour Analytics Heatmap
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Weekly occupancy across Timetable Classes &amp; Quiz Bookings ({labs.length} Labs)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close heatmap modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Controls */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Scope
                </label>
                <select
                  value={selectedLabFilter}
                  onChange={(e) => setSelectedLabFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#1F2533]"
                >
                  <option value="all">All Labs Combined ({labs.length})</option>
                  {labs.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.department || 'LNMIIT'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Reference Week
                </label>
                <input
                  type="date"
                  value={refDate}
                  onChange={(e) => setRefDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs sm:text-sm font-mono font-semibold text-[#1F2533]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-2.5 py-1 rounded bg-emerald-100 text-[#1EA83C]">Free / Low</span>
              <span className="px-2.5 py-1 rounded bg-amber-100 text-amber-800">Moderate (40–70%)</span>
              <span className="px-2.5 py-1 rounded bg-[#FFF0F3] border border-[#F84464]/40 text-[#D91B42]">
                Peak Load (&gt;70%)
              </span>
            </div>
          </div>

          {/* Hourly Heatmap Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-bold text-[#1F2533] mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F84464]" />
              Weekly Peak-Hour Grid (8:00 AM – 7:00 PM)
            </h3>
            <table className="w-full min-w-[780px] border-collapse text-xs">
              <thead>
                <tr className="bg-[#333545] text-white">
                  <th className="p-2 text-left rounded-tl-lg">Day</th>
                  {HOURS.map((hr) => (
                    <th key={hr} className="p-2 text-center font-mono text-[11px]">
                      {formatTime12h(hr).replace(':00 ', '')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEEK_DAYS.map((day) => (
                  <tr key={day} className="border-b border-slate-200 last:border-b-0">
                    <td className="p-2.5 font-bold text-[#1F2533] bg-[#F5F5FA] whitespace-nowrap">
                      <div>{day}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {weekIsoByDay[day]?.slice(5)}
                      </div>
                    </td>
                    {HOURS.map((hr) => {
                      const cell = heatmapGrid[day][hr];
                      const ratio = cell.count / cell.total;
                      const colorClass =
                        cell.count === 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : ratio > 0.7
                          ? 'bg-[#F84464] text-white font-bold'
                          : ratio >= 0.4
                          ? 'bg-amber-200 text-amber-900 font-bold'
                          : 'bg-emerald-200 text-emerald-900 font-semibold';

                      const titleText =
                        cell.items.length > 0
                          ? cell.items.map((it) => `${it.labName}: ${it.label}`).join('\n')
                          : 'All Free';

                      return (
                        <td
                          key={hr}
                          title={titleText}
                          className={`p-2 text-center border-l border-slate-100 cursor-default ${colorClass}`}
                        >
                          {selectedLabFilter === 'all' ? (
                            <span className="font-mono text-[11px]">
                              {cell.count}/{cell.total}
                            </span>
                          ) : cell.count > 0 ? (
                            <span className="text-[10px] block truncate max-w-[75px]">
                              {cell.items[0]?.label}
                            </span>
                          ) : (
                            <span className="text-[10px] opacity-60">Free</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Per-Lab Utilization Ranking */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#F84464]" />
              Lab-Wise Weekly Utilization (Mon–Sat, 8 AM–6 PM Benchmark)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {labUtilizationRows.map((row) => (
                <div
                  key={row.lab.id}
                  className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#1F2533]">{row.lab.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.classHours}h Classes · {row.bookingHours}h Bookings · {row.totalBusy}h / 60h
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono ${
                        row.pct > 70
                          ? 'bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/40'
                          : row.pct >= 35
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-[#1EA83C]'
                      }`}
                    >
                      {row.pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        row.pct > 70
                          ? 'bg-[#F84464]'
                          : row.pct >= 35
                          ? 'bg-amber-500'
                          : 'bg-[#1EA83C]'
                      }`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
