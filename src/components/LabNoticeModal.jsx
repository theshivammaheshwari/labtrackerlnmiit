import React, { useState } from 'react';
import { X, Megaphone, AlertTriangle, Plus, Trash2, CheckCircle2, Ban } from 'lucide-react';

export default function LabNoticeModal({
  open,
  lab,
  canEdit = false,
  onClose,
  onSaveNotices,
  onToast,
}) {
  const [type, setType] = useState('downtime'); // 'downtime' | 'info'
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [blockBookings, setBlockBookings] = useState(true);

  if (!open || !lab) return null;

  const notices = Array.isArray(lab.notices) ? lab.notices : [];

  const handleAddNotice = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!title.trim()) {
      onToast?.('Please enter a notice title.');
      return;
    }
    if (fromDate && toDate && fromDate > toDate) {
      onToast?.('"From Date" cannot be after "To Date".');
      return;
    }

    const entry = {
      id: `notice_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title: title.trim(),
      message: message.trim(),
      fromDate: fromDate || '',
      toDate: toDate || '',
      blockBookings: type === 'downtime' ? Boolean(blockBookings) : false,
      active: true,
      createdAt: new Date().toISOString(),
      createdBy: lab.ownerName || 'Lab In-Charge',
    };

    await onSaveNotices([entry, ...notices]);
    setTitle('');
    setMessage('');
  };

  const handleToggleActive = async (id) => {
    if (!canEdit) return;
    const next = notices.map((n) => (n.id === id ? { ...n, active: n.active === false } : n));
    await onSaveNotices(next);
  };

  const handleDelete = async (id) => {
    if (!canEdit) return;
    if (!window.confirm('Delete this notice?')) return;
    await onSaveNotices(notices.filter((n) => n.id !== id));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Lab Notice Board &amp; Scheduled Downtime
              </h2>
              <p className="text-xs text-slate-300">
                {lab.name} · Active notices appear as a top banner for all users
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close lab notice modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {canEdit && (
            <form
              onSubmit={handleAddNotice}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#F84464]" />
                Post Notice / Scheduled Downtime
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Notice Type *
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold focus:bg-white focus:outline-none"
                  >
                    <option value="downtime">Scheduled Downtime (Lab Closed / Maintenance)</option>
                    <option value="info">General Notice / Announcement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lab Closed for Network Upgrade"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    From Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    To Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Details / Message
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Electrical panel maintenance from 10 AM to 5 PM. Please use CP Lab 2."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm focus:bg-white focus:outline-none resize-y"
                />
              </div>

              {type === 'downtime' && (
                <label className="flex items-center gap-2 text-xs font-semibold text-[#D91B42] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={blockBookings}
                    onChange={(e) => setBlockBookings(e.target.checked)}
                    className="w-4 h-4 accent-[#F84464]"
                  />
                  Automatically block PC Lab Bookings during these downtime dates
                </label>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs sm:text-sm font-bold text-white shadow-sm flex items-center gap-1.5"
                >
                  <Megaphone className="w-4 h-4" />
                  Publish Notice
                </button>
              </div>
            </form>
          )}

          {/* Existing Notices */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              All Notices ({notices.length})
            </h3>
            {notices.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                No notices or scheduled downtime posted for this lab.
              </div>
            ) : (
              notices.map((n) => {
                const isActive = n.active !== false;
                const isDowntime = n.type === 'downtime';
                return (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3.5 space-y-2 ${
                      !isActive
                        ? 'border-slate-200 bg-slate-100 opacity-70'
                        : isDowntime
                        ? 'border-[#F84464]/50 bg-[#FFF0F3]'
                        : 'border-amber-300 bg-amber-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {isDowntime ? (
                          <AlertTriangle className="w-4 h-4 text-[#D91B42] shrink-0" />
                        ) : (
                          <Megaphone className="w-4 h-4 text-amber-700 shrink-0" />
                        )}
                        <span className="text-sm font-bold text-[#1F2533]">{n.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isActive
                              ? isDowntime
                                ? 'bg-[#F84464] text-white'
                                : 'bg-amber-200 text-amber-900'
                              : 'bg-slate-300 text-slate-700'
                          }`}
                        >
                          {isActive ? (isDowntime ? 'Downtime Active' : 'Notice Active') : 'Paused'}
                        </span>
                        {n.blockBookings && isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#F84464]/40 text-[10px] font-bold text-[#D91B42] inline-flex items-center gap-1">
                            <Ban className="w-3 h-3" />
                            Bookings Blocked
                          </span>
                        )}
                      </div>

                      {canEdit && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(n.id)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#1F2533] flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {isActive ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(n.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-white"
                            title="Delete notice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {n.message && <p className="text-xs text-[#1F2533]">{n.message}</p>}

                    {(n.fromDate || n.toDate) && (
                      <div className="text-[11px] font-mono text-slate-600">
                        Duration: <strong>{n.fromDate || 'Any'}</strong> →{' '}
                        <strong>{n.toDate || 'Any'}</strong>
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
