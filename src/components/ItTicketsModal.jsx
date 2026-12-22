import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Wrench,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Monitor,
  Send,
  UserCheck,
} from 'lucide-react';
import {
  db,
  collection,
  doc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
} from '../firebase';
import { stationName } from '../utils/tracker';

const TICKET_STATUS_META = {
  assigned: {
    label: 'Assigned to IT',
    badge: 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40',
  },
  in_progress: {
    label: 'In Progress',
    badge: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  resolved: {
    label: 'Resolved',
    badge: 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/40',
  },
};

export default function ItTicketsModal({
  open,
  labs = [],
  user,
  isAdmin = false,
  isItSupport = false,
  selectedLabId = '',
  onClose,
  onToast,
}) {
  const [ticketsByLab, setTicketsByLab] = useState({});
  const [statusFilter, setStatusFilter] = useState('active'); // 'active' | 'resolved' | 'all'
  const [onlyMine, setOnlyMine] = useState(false);
  const [remarksDrafts, setRemarksDrafts] = useState({});
  const [updatingId, setUpdatingId] = useState('');

  const pcLabs = useMemo(
    () => labs.filter((l) => (l.labType || 'computer') === 'computer'),
    [labs]
  );

  const userEmailLower = (user?.email || '').trim().toLowerCase();

  useEffect(() => {
    if (!open || !user || pcLabs.length === 0) {
      setTicketsByLab({});
      return;
    }
    const unsubs = pcLabs.map((l) => {
      const q = query(collection(db, 'labs', l.id, 'itTickets'), orderBy('createdAt', 'desc'));
      return onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            labId: l.id,
            labName: l.name,
            labLocation: l.location,
            ...d.data(),
          }));
          setTicketsByLab((prev) => ({ ...prev, [l.id]: list }));
        },
        (err) => console.error(`IT tickets listener error (${l.name}):`, err)
      );
    });
    return () => {
      unsubs.forEach((u) => u && u());
    };
  }, [open, user, pcLabs]);

  const canManageLabTicket = (lab) => {
    if (!user || !lab) return false;
    if (isAdmin || isItSupport) return true;
    const isOwner =
      user.uid === lab.ownerUid ||
      (userEmailLower && userEmailLower === (lab.ownerEmail || '').trim().toLowerCase());
    const isStaff =
      Array.isArray(lab.assignedStaffEmails) &&
      userEmailLower &&
      lab.assignedStaffEmails.map((e) => String(e).trim().toLowerCase()).includes(userEmailLower);
    return Boolean(isOwner || isStaff);
  };

  const allTickets = useMemo(() => {
    const list = [];
    for (const l of pcLabs) {
      const labTickets = ticketsByLab[l.id] || [];
      const canSeeLab = isAdmin || isItSupport || canManageLabTicket(l);
      if (!canSeeLab) continue;
      for (const t of labTickets) {
        list.push(t);
      }
    }
    return list.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
  }, [pcLabs, ticketsByLab, isAdmin, isItSupport, userEmailLower, user?.uid]);

  const visibleTickets = useMemo(() => {
    return allTickets.filter((t) => {
      if (statusFilter === 'active' && t.status === 'resolved') return false;
      if (statusFilter === 'resolved' && t.status !== 'resolved') return false;
      if (onlyMine && (t.assignedToEmail || '').toLowerCase() !== userEmailLower) return false;
      if (!isAdmin && !isItSupport && selectedLabId && t.labId !== selectedLabId) {
        // Lab owners see their own labs (all of them or selected)
        return true;
      }
      return true;
    });
  }, [allTickets, statusFilter, onlyMine, userEmailLower, isAdmin, isItSupport, selectedLabId]);

  if (!open) return null;

  const handleUpdateTicketStatus = async (ticket, nextStatus) => {
    const labObj = labs.find((l) => l.id === ticket.labId);
    if (!canManageLabTicket(labObj)) {
      onToast?.('Only IT Support or the Lab Owner can update ticket status.');
      return;
    }

    setUpdatingId(ticket.id);
    const now = new Date().toISOString();
    const remarks = (remarksDrafts[ticket.id] ?? ticket.itRemarks ?? '').trim();
    const actorName = user?.displayName || user?.email || 'IT / Lab In-Charge';

    try {
      await updateDoc(doc(db, 'labs', ticket.labId, 'itTickets', ticket.id), {
        status: nextStatus,
        itRemarks: remarks,
        updatedAt: now,
        ...(nextStatus === 'resolved'
          ? {
              resolvedAt: now,
              resolvedByEmail: user?.email || '',
              resolvedByName: actorName,
            }
          : {}),
      });

      // Sync PC status on the Floor Map + Maintenance Log
      if (labObj && ticket.pcId) {
        const prevRecords = labObj.records || {};
        const prevEntry = prevRecords[ticket.pcId] || {};
        const prevHistory = labObj.history || {};
        const prevLogs = Array.isArray(prevHistory[ticket.pcId]) ? prevHistory[ticket.pcId] : [];

        const mappedPcStatus =
          nextStatus === 'resolved' ? 'ok' : nextStatus === 'in_progress' ? 'progress' : 'open';

        const nextRecords = {
          ...prevRecords,
          [ticket.pcId]: {
            ...prevEntry,
            status: mappedPcStatus,
            issues: nextStatus === 'resolved' ? [] : prevEntry.issues || ticket.issues || [],
            notes:
              nextStatus === 'resolved'
                ? remarks
                  ? `IT Resolved: ${remarks}`
                  : 'Resolved by IT Support'
                : remarks || prevEntry.notes || ticket.notes || '',
            updated: now,
          },
        };

        const nextHistory = {
          ...prevHistory,
          [ticket.pcId]: [
            {
              status: mappedPcStatus,
              issues: ticket.issues || [],
              notes: `[IT Ticket ${nextStatus.toUpperCase()}] ${remarks || ticket.notes || 'Updated by IT'}`,
              timestamp: now,
              personName: actorName,
              department: isItSupport ? 'IT Support' : labObj.department || '',
              by: `${actorName}${isItSupport ? ' (IT Support)' : ''}`,
            },
            ...prevLogs,
          ].slice(0, 50),
        };

        await updateDoc(doc(db, 'labs', labObj.id), {
          records: nextRecords,
          history: nextHistory,
          updatedAt: now,
        });
      }

      onToast?.(
        nextStatus === 'resolved'
          ? `${stationName(ticket.pcId, 'computer')} marked Resolved & Healthy!`
          : `Ticket updated to ${TICKET_STATUS_META[nextStatus]?.label || nextStatus}.`
      );
    } catch (err) {
      console.error('Update IT ticket error:', err);
      onToast?.('Could not update IT ticket status.');
    } finally {
      setUpdatingId('');
    }
  };

  const activeCount = allTickets.filter((t) => t.status !== 'resolved').length;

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
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                IT Support Repair Tickets (PC Floor Map)
              </h2>
              <p className="text-xs text-slate-300">
                {activeCount} active ticket(s) · Only IT Support &amp; Lab Owner can update status
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close IT tickets modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'active', label: `Active (${activeCount})` },
              { id: 'resolved', label: `Resolved (${allTickets.length - activeCount})` },
              { id: 'all', label: `All (${allTickets.length})` },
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

          {isItSupport && (
            <label className="flex items-center gap-2 text-xs font-semibold text-[#1F2533] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyMine}
                onChange={(e) => setOnlyMine(e.target.checked)}
                className="w-4 h-4 accent-[#F84464]"
              />
              Show only tickets assigned to me ({userEmailLower})
            </label>
          )}
        </div>

        {/* Ticket List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {visibleTickets.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-[#1F2533]">No IT Tickets Found</p>
              <p className="text-xs text-slate-500">
                Lab Owners can assign unresolvable PC issues to IT Support from Issue Reports or PC Editor.
              </p>
            </div>
          ) : (
            visibleTickets.map((t) => {
              const meta = TICKET_STATUS_META[t.status] || TICKET_STATUS_META.assigned;
              const labObj = labs.find((l) => l.id === t.labId);
              const allowedToEdit = canManageLabTicket(labObj);
              const remarksVal = remarksDrafts[t.id] ?? t.itRemarks ?? '';

              return (
                <div
                  key={`${t.labId}-${t.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#333545] text-white font-mono text-xs font-bold flex items-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-[#F84464]" />
                        {t.pcLabel || stationName(t.pcId, 'computer')}
                      </span>
                      <span className="text-sm font-bold text-[#1F2533]">
                        {t.labName}
                        {t.labLocation ? ` (${t.labLocation})` : ''}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {t.createdAt ? new Date(t.createdAt).toLocaleString() : ''}
                    </span>
                  </div>

                  {/* Asset & Network Info */}
                  {(t.assetCode || t.ip || t.cpuModel) && (
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 bg-[#F5F5FA] rounded-lg px-3 py-1.5 border border-slate-200">
                      {t.assetCode && (
                        <span>
                          Asset: <strong className="font-mono text-[#1F2533]">{t.assetCode}</strong>
                        </span>
                      )}
                      {t.ip && (
                        <span>
                          IP: <strong className="font-mono text-[#1F2533]">{t.ip}</strong>
                        </span>
                      )}
                      {t.cpuModel && (
                        <span>
                          CPU: <strong className="text-[#1F2533]">{t.cpuModel}</strong>
                        </span>
                      )}
                    </div>
                  )}

                  {t.issues?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {t.issues.map((iss) => (
                        <span
                          key={iss}
                          className="px-2.5 py-0.5 rounded-full bg-[#FFF0F3] border border-[#F84464]/30 text-[11px] font-semibold text-[#D91B42]"
                        >
                          {iss}
                        </span>
                      ))}
                    </div>
                  )}

                  {t.notes && (
                    <p className="text-xs text-[#1F2533] bg-slate-50 rounded-lg border border-slate-200 p-2.5 whitespace-pre-wrap">
                      {t.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div>
                      Assigned to IT:{' '}
                      <strong className="text-[#1F2533]">
                        {t.assignedToName ? `${t.assignedToName} (${t.assignedToEmail})` : t.assignedToEmail}
                      </strong>
                    </div>
                    <div>
                      Escalated by: <strong className="text-[#1F2533]">{t.assignedByName || t.assignedByEmail}</strong>
                    </div>
                  </div>

                  {allowedToEdit && (
                    <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <input
                        type="text"
                        placeholder="IT / Owner repair remarks (e.g. SMPS replaced, OS fixed)..."
                        value={remarksVal}
                        onChange={(e) =>
                          setRemarksDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                      />
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={updatingId === t.id || t.status === 'in_progress'}
                          onClick={() => handleUpdateTicketStatus(t, 'in_progress')}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          In Progress
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === t.id || t.status === 'resolved'}
                          onClick={() => handleUpdateTicketStatus(t, 'resolved')}
                          className="px-3 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Resolved
                        </button>
                      </div>
                    </div>
                  )}

                  {t.status === 'resolved' && t.resolvedAt && (
                    <div className="text-[11px] font-semibold text-[#1EA83C] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      Resolved by {t.resolvedByName || t.resolvedByEmail} on{' '}
                      {new Date(t.resolvedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
