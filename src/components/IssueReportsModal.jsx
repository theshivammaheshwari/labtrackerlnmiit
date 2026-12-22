import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle2, XCircle, Wrench } from 'lucide-react';
import { stationName } from '../utils/tracker';

export default function IssueReportsModal({
  open,
  labName,
  labType = 'computer',
  canEdit = true,
  reports = [],
  itSupportList = [],
  onClose,
  onApprove,
  onDismiss,
  onAssignToIt,
}) {
  const [selectedItByRep, setSelectedItByRep] = useState({});
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {canEdit ? 'Reported PC / Bench Issues' : 'My Reported Issues'}
              </h2>
              <p className="text-xs text-slate-300">
                {labName} · {reports.filter((r) => r.status === 'pending').length} pending review
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close issue reports"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {reports.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500">
              No issue reports from students or faculty yet.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  rep.status === 'pending'
                    ? 'border-[#F84464]/40 bg-[#FFF0F3]/40 shadow-sm'
                    : 'border-slate-200 bg-slate-50 opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#333545] text-white font-mono text-xs font-bold">
                      {stationName(rep.pcId, labType)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        rep.status === 'approved'
                          ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                          : rep.status === 'escalated_it'
                          ? 'bg-sky-50 text-sky-700 border-sky-300'
                          : rep.status === 'dismissed'
                          ? 'bg-slate-100 text-slate-500 border-slate-300'
                          : 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]'
                      }`}
                    >
                      {rep.status === 'escalated_it' ? 'Assigned to IT' : rep.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {rep.createdAt ? new Date(rep.createdAt).toLocaleString() : ''}
                  </span>
                </div>

                {rep.issues?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rep.issues.map((iss) => (
                      <span
                        key={iss}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-[#F84464]/40 text-[11px] font-semibold text-[#D91B42]"
                      >
                        {iss}
                      </span>
                    ))}
                  </div>
                )}

                {rep.notes && (
                  <p className="text-xs text-[#1F2533] bg-white rounded-lg border border-slate-200 p-2.5 whitespace-pre-wrap">
                    {rep.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
                  <div>
                    Reported by <strong>{rep.reporterName}</strong>
                    {rep.reporterRollNo ? ` (${rep.reporterRollNo})` : ''}
                    {rep.reporterEmail ? ` · ${rep.reporterEmail}` : ''}
                    {rep.reporterPhone ? ` · ${rep.reporterPhone}` : ''}
                  </div>

                  {canEdit && rep.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onApprove(rep)}
                        className="px-3 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve &amp; Mark Open
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismiss(rep)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>

                {canEdit &&
                  labType === 'computer' &&
                  (rep.status === 'pending' || rep.status === 'approved') &&
                  onAssignToIt && (
                    <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
                      <Wrench className="w-3.5 h-3.5 text-[#F84464] shrink-0" />
                      {itSupportList.length === 0 ? (
                        <span className="text-[11px] text-slate-500">
                          IT Support emails not configured yet (Admin Panel → IT Support).
                        </span>
                      ) : (
                        <>
                          <select
                            value={selectedItByRep[rep.id] || itSupportList[0]?.email || ''}
                            onChange={(e) =>
                              setSelectedItByRep((prev) => ({
                                ...prev,
                                [rep.id]: e.target.value,
                              }))
                            }
                            className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#1F2533]"
                          >
                            {itSupportList.map((m) => (
                              <option key={m.email} value={m.email}>
                                {m.name ? `${m.name} (${m.email})` : m.email}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const email =
                                selectedItByRep[rep.id] || itSupportList[0]?.email || '';
                              const member = itSupportList.find((m) => m.email === email);
                              if (email) onAssignToIt(rep, member || { email });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                          >
                            <Wrench className="w-3.5 h-3.5 text-[#F84464]" />
                            Assign to IT &amp; Email
                          </button>
                        </>
                      )}
                    </div>
                  )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
