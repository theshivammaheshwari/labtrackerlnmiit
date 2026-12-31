import React, { useState } from 'react';
import {
  X,
  Bell,
  Package,
  Clock,
  ShieldAlert,
  CheckSquare,
  MessageCircle,
  Mail,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { stationName } from '../utils/tracker';

function daysDiff(targetDate, todayStr) {
  if (!targetDate) return null;
  return Math.ceil((Date.parse(targetDate) - Date.parse(todayStr)) / 86400000);
}

export function computeLabActionAlerts({
  lab,
  totalPcs = 0,
  labType = 'computer',
  assetsMap = {},
  inventory = [],
  loans = [],
  requests = [],
  issueReports = [],
  bookings = [],
  todayStr = new Date().toISOString().slice(0, 10),
}) {
  if (!lab) {
    return {
      lowStock: [],
      overdueReturns: [],
      maintenanceAlerts: [],
      pendingRequestsCount: 0,
      pendingBookingsCount: 0,
      pendingIssuesCount: 0,
      totalCount: 0,
    };
  }

  // 1. Out of Stock / Low Stock Alerts (avail <= 0)
  const issuedMap = {};
  for (const ln of loans) {
    if (ln.status === 'issued') {
      issuedMap[ln.itemId] = (issuedMap[ln.itemId] || 0) + (Number(ln.qty) || 1);
    }
  }
  const btpKits = Array.isArray(lab.btpKits) ? lab.btpKits : [];
  for (const k of btpKits) {
    if (k.status === 'issued' && Array.isArray(k.items)) {
      for (const it of k.items) {
        issuedMap[it.itemId] = (issuedMap[it.itemId] || 0) + (Number(it.qty) || 1);
      }
    }
  }

  const lowStock = [];
  for (const item of inventory) {
    const total = Number(item.totalQty) || 0;
    const damaged = Number(item.damagedQty) || 0;
    const avail = Math.max(0, total - damaged - (issuedMap[item.id] || 0));
    if (avail <= 0) {
      lowStock.push({
        id: item.id,
        name: item.name,
        category: item.category || item.itemType || 'Inventory',
        avail,
        total,
      });
    }
  }

  // 2. Overdue Returns (Loans + BTP Kits)
  const overdueReturns = [];
  for (const ln of loans) {
    if (ln.status === 'issued' && ln.dueDate && ln.dueDate < todayStr) {
      overdueReturns.push({
        kind: 'loan',
        id: ln.id,
        title: ln.itemName,
        qty: ln.qty || 1,
        borrowerName: ln.borrowerName || 'Student',
        rollNo: ln.rollNo || '',
        phone: ln.phone || '',
        email: ln.email || '',
        dueDate: ln.dueDate,
      });
    }
  }
  for (const k of btpKits) {
    if (k.status === 'issued' && k.dueDate && k.dueDate < todayStr) {
      overdueReturns.push({
        kind: 'btp',
        id: k.id,
        title: `BTP Kit: ${k.projectTitle}`,
        qty: 1,
        borrowerName: (k.students || []).map((s) => s.rollNo).join(', ') || 'BTP Group',
        rollNo: k.students?.[0]?.rollNo || '',
        phone: '',
        email: '',
        dueDate: k.dueDate,
      });
    }
  }

  // 3. AMC / Warranty / Calibration Expiring Soon (<= 30 days) or Expired
  const maintenanceAlerts = [];
  for (let id = 1; id <= totalPcs; id++) {
    const a = assetsMap[id];
    if (!a) continue;
    if (a.nextCalibrationDate) {
      const d = daysDiff(a.nextCalibrationDate, todayStr);
      if (d !== null && d <= 30) {
        maintenanceAlerts.push({
          id: `cal-${id}`,
          pcId: id,
          name: stationName(id, labType),
          kind: 'Calibration Due',
          date: a.nextCalibrationDate,
          daysLeft: d,
        });
      }
    }
    if (a.amcExpiryDate) {
      const d = daysDiff(a.amcExpiryDate, todayStr);
      if (d !== null && d <= 30) {
        maintenanceAlerts.push({
          id: `amc-${id}`,
          pcId: id,
          name: stationName(id, labType),
          kind: 'AMC / Warranty',
          date: a.amcExpiryDate,
          daysLeft: d,
        });
      }
    }
  }
  for (const item of inventory) {
    if (item.amcExpiry) {
      const d = daysDiff(item.amcExpiry, todayStr);
      if (d !== null && d <= 30) {
        maintenanceAlerts.push({
          id: `inv-amc-${item.id}`,
          name: item.name,
          kind: 'Inventory AMC',
          date: item.amcExpiry,
          daysLeft: d,
        });
      }
    }
  }

  const pendingRequestsCount = requests.filter((r) => r.status === 'pending').length;
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const pendingIssuesCount = issueReports.filter((r) => r.status === 'pending').length;

  const totalCount =
    lowStock.length +
    overdueReturns.length +
    maintenanceAlerts.length +
    pendingRequestsCount +
    pendingBookingsCount +
    pendingIssuesCount;

  return {
    lowStock,
    overdueReturns,
    maintenanceAlerts,
    pendingRequestsCount,
    pendingBookingsCount,
    pendingIssuesCount,
    totalCount,
  };
}

export default function ActionCenterModal({
  open,
  labName,
  ownerEmail,
  alerts,
  onClose,
  onJumpInventory,
  onJumpBtpKits,
  onJumpRequests,
  onJumpBookings,
  onJumpIssues,
  onSelectStation,
}) {
  const [tab, setTab] = useState('all'); // 'all' | 'stock' | 'overdue' | 'amc' | 'approvals'

  if (!open) return null;

  const {
    lowStock = [],
    overdueReturns = [],
    maintenanceAlerts = [],
    pendingRequestsCount = 0,
    pendingBookingsCount = 0,
    pendingIssuesCount = 0,
    totalCount = 0,
  } = alerts || {};

  const approvalsTotal = pendingRequestsCount + pendingBookingsCount + pendingIssuesCount;

  const buildWaUrl = (item) => {
    const digits = String(item.phone || '').replace(/\D/g, '');
    const intl = digits.length >= 10 ? (digits.length === 10 ? `91${digits}` : digits) : '';
    const msg = `Hi ${item.borrowerName}, reminder from ${labName || 'LNMIIT Lab'}: Your issued item "${item.title}" (Qty: ${item.qty}) was due on ${item.dueDate}. Please return it at the earliest.`;
    return intl
      ? `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const buildMailUrl = (item) => {
    const subject = `Overdue Return Reminder: ${item.title} (${labName || 'LNMIIT Lab'})`;
    const body = `Hi ${item.borrowerName},\n\nThis is a reminder from ${labName || 'LNMIIT Lab'} to return "${item.title}" (Qty: ${item.qty}), which was due on ${item.dueDate}.\n\nThank you.`;
    const authParam = ownerEmail ? `authuser=${encodeURIComponent(ownerEmail)}&` : '';
    return `https://mail.google.com/mail/?${authParam}view=cm&fs=1&to=${encodeURIComponent(
      item.email || ''
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Lab Action Center</h2>
              <p className="text-xs text-slate-300">
                {labName} · {totalCount} active alert(s) requiring attention
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close action center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-5 py-2.5 bg-white border-b border-slate-200 flex flex-wrap gap-1.5 shrink-0">
          {[
            { id: 'all', label: `All (${totalCount})` },
            { id: 'approvals', label: `Pending Approvals (${approvalsTotal})` },
            { id: 'overdue', label: `Overdue Returns (${overdueReturns.length})` },
            { id: 'stock', label: `Low Stock (${lowStock.length})` },
            { id: 'amc', label: `AMC / Calibration (${maintenanceAlerts.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                tab === t.id
                  ? 'bg-[#333545] text-white border-[#333545]'
                  : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {totalCount === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#1EA83C] mx-auto" />
              <p className="text-base font-bold text-[#1F2533]">All Caught Up!</p>
              <p className="text-xs text-slate-500">
                No low stock items, overdue returns, expiring AMCs, or pending approvals.
              </p>
            </div>
          ) : (
            <>
              {/* 4. Pending Approvals */}
              {(tab === 'all' || tab === 'approvals') && approvalsTotal > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-[#F84464]" />
                    Pending Approvals ({approvalsTotal})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {pendingRequestsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpRequests?.();
                        }}
                        className="rounded-xl border border-[#F84464]/40 bg-white p-4 text-left hover:bg-[#FFF0F3]/40 transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="text-lg font-extrabold font-mono text-[#D91B42]">
                            {pendingRequestsCount}
                          </div>
                          <div className="text-xs font-bold text-[#1F2533]">
                            Component Requests
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#F84464]" />
                      </button>
                    )}
                    {pendingBookingsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpBookings?.();
                        }}
                        className="rounded-xl border border-amber-300 bg-white p-4 text-left hover:bg-amber-50 transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="text-lg font-extrabold font-mono text-amber-700">
                            {pendingBookingsCount}
                          </div>
                          <div className="text-xs font-bold text-[#1F2533]">
                            PC Lab Bookings
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-amber-600" />
                      </button>
                    )}
                    {pendingIssuesCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpIssues?.();
                        }}
                        className="rounded-xl border border-sky-300 bg-white p-4 text-left hover:bg-sky-50 transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="text-lg font-extrabold font-mono text-sky-700">
                            {pendingIssuesCount}
                          </div>
                          <div className="text-xs font-bold text-[#1F2533]">
                            Reported Issues
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-sky-600" />
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* 2. Overdue Returns */}
              {(tab === 'all' || tab === 'overdue') && overdueReturns.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#F84464]" />
                    Overdue Returns ({overdueReturns.length})
                  </h3>
                  <div className="space-y-2">
                    {overdueReturns.map((item) => (
                      <div
                        key={`${item.kind}-${item.id}`}
                        className="rounded-xl border border-[#F84464]/40 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#1F2533]">
                            {item.title}{' '}
                            <span className="font-mono text-xs text-[#D91B42]">×{item.qty}</span>
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            Borrower: <strong>{item.borrowerName}</strong>
                            {item.rollNo ? ` (${item.rollNo})` : ''} · Due:{' '}
                            <strong className="text-[#D91B42] font-mono">{item.dueDate}</strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.kind === 'loan' ? (
                            <>
                              <a
                                href={buildWaUrl(item)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded-lg bg-[#25D366] text-[#0b2e13] text-xs font-bold inline-flex items-center gap-1"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                              {item.email && (
                                <a
                                  href={buildMailUrl(item)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                  Email
                                </a>
                              )}
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onJumpBtpKits?.();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#333545] text-white text-xs font-semibold"
                            >
                              Open BTP Kits
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 1. Low Stock Alerts */}
              {(tab === 'all' || tab === 'stock') && lowStock.length > 0 && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-amber-600" />
                      Low / Out of Stock Items (Available &le; 0) ({lowStock.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpInventory?.();
                      }}
                      className="text-xs font-bold text-[#F84464] hover:underline"
                    >
                      Open Lab Inventory →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {lowStock.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-amber-300 bg-white p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1F2533] truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{item.category}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold shrink-0 ${
                            item.avail === 0
                              ? 'bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/40'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.avail}/{item.total} left
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 3. AMC / Warranty / Calibration */}
              {(tab === 'all' || tab === 'amc') && maintenanceAlerts.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#F84464]" />
                    AMC, Warranty &amp; Calibration Alerts ({maintenanceAlerts.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {maintenanceAlerts.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => {
                          if (m.pcId && onSelectStation) {
                            onClose();
                            onSelectStation(m.pcId);
                          }
                        }}
                        className={`rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 ${
                          m.pcId ? 'cursor-pointer hover:border-[#F84464]' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1F2533] truncate">{m.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {m.kind} · <span className="font-mono">{m.date}</span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            m.daysLeft < 0
                              ? 'bg-[#F84464] text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {m.daysLeft < 0 ? `Expired (${Math.abs(m.daysLeft)}d ago)` : `${m.daysLeft}d left`}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
