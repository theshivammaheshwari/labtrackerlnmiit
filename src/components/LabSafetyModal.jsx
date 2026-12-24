import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Flame,
  HeartPulse,
  Zap,
  Phone,
  Save,
} from 'lucide-react';

export function getSafetySummary(safety, todayStr) {
  if (!safety) {
    return { status: 'unconfigured', label: 'Not Configured', issues: ['Safety checklist not yet filled'] };
  }
  const issues = [];
  if (!safety.fireExtinguisherExpiry) {
    issues.push('Fire extinguisher expiry not set');
  } else if (safety.fireExtinguisherExpiry < todayStr) {
    issues.push('Fire extinguisher expired');
  } else {
    const diffDays =
      (Date.parse(safety.fireExtinguisherExpiry) - Date.parse(todayStr)) / 86400000;
    if (diffDays <= 30) issues.push('Fire extinguisher expiring within 30 days');
  }

  if (safety.firstAidStatus && safety.firstAidStatus !== 'Ready') {
    issues.push(`First-Aid Kit: ${safety.firstAidStatus}`);
  } else if (!safety.firstAidStatus) {
    issues.push('First-Aid status not set');
  }

  if (safety.electricalEarthingStatus && safety.electricalEarthingStatus !== 'Verified') {
    issues.push(`Electrical / MCB: ${safety.electricalEarthingStatus}`);
  } else if (!safety.electricalEarthingStatus) {
    issues.push('Electrical / MCB check not set');
  }

  return {
    status: issues.length === 0 ? 'compliant' : 'attention',
    label: issues.length === 0 ? 'Compliant' : `${issues.length} Alert(s)`,
    issues,
  };
}

export default function LabSafetyModal({
  open,
  lab,
  canEdit = false,
  onClose,
  onSaveSafety,
}) {
  const [fireExtinguisherExpiry, setFireExtinguisherExpiry] = useState('');
  const [fireExtinguisherType, setFireExtinguisherType] = useState('CO2 / ABC Dry Powder');
  const [firstAidStatus, setFirstAidStatus] = useState('Ready');
  const [firstAidLastChecked, setFirstAidLastChecked] = useState('');
  const [electricalEarthingStatus, setElectricalEarthingStatus] = useState('Verified');
  const [lastElectricalAudit, setLastElectricalAudit] = useState('');
  const [safetyOfficerName, setSafetyOfficerName] = useState('');
  const [safetyOfficerPhone, setSafetyOfficerPhone] = useState('');
  const [emergencyNotes, setEmergencyNotes] = useState('');

  useEffect(() => {
    if (!open || !lab) return;
    const s = lab.safetyCompliance || {};
    setFireExtinguisherExpiry(s.fireExtinguisherExpiry || '');
    setFireExtinguisherType(s.fireExtinguisherType || 'CO2 / ABC Dry Powder');
    setFirstAidStatus(s.firstAidStatus || 'Ready');
    setFirstAidLastChecked(s.firstAidLastChecked || '');
    setElectricalEarthingStatus(s.electricalEarthingStatus || 'Verified');
    setLastElectricalAudit(s.lastElectricalAudit || '');
    setSafetyOfficerName(s.safetyOfficerName || lab.ownerName || '');
    setSafetyOfficerPhone(s.safetyOfficerPhone || lab.ownerPhone || '');
    setEmergencyNotes(s.emergencyNotes || '');
  }, [open, lab]);

  if (!open || !lab) return null;

  const todayStr = new Date().toISOString().slice(0, 10);
  const summary = getSafetySummary(lab.safetyCompliance, todayStr);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    await onSaveSafety({
      fireExtinguisherExpiry,
      fireExtinguisherType: fireExtinguisherType.trim(),
      firstAidStatus,
      firstAidLastChecked,
      electricalEarthingStatus,
      lastElectricalAudit,
      safetyOfficerName: safetyOfficerName.trim(),
      safetyOfficerPhone: safetyOfficerPhone.trim(),
      emergencyNotes: emergencyNotes.trim(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Lab Safety &amp; Compliance Readiness
              </h2>
              <p className="text-xs text-slate-300">
                {lab.name} · Fire Safety, First-Aid, Electrical &amp; Emergency Contacts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close safety modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Status Banner */}
          <div
            className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              summary.status === 'compliant'
                ? 'border-[#1EA83C]/40 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {summary.status === 'compliant' ? (
                <ShieldCheck className="w-6 h-6 text-[#1EA83C] shrink-0" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
              )}
              <div>
                <div className="text-sm font-bold">
                  Compliance Status: {summary.label}
                </div>
                {summary.issues.length > 0 ? (
                  <ul className="mt-1 text-xs list-disc list-inside space-y-0.5">
                    {summary.issues.map((iss) => (
                      <li key={iss}>{iss}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs mt-0.5">
                    All safety checks are active and up to date.
                  </p>
                )}
              </div>
            </div>
          </div>

          {canEdit ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Fire Extinguisher */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div className="text-xs font-bold uppercase text-[#1F2533] flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-[#F84464]" />
                    Fire Extinguisher
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Extinguisher Type
                    </label>
                    <input
                      type="text"
                      value={fireExtinguisherType}
                      onChange={(e) => setFireExtinguisherType(e.target.value)}
                      placeholder="e.g. CO2 / ABC Dry Powder"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Refill / Inspection Expiry Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={fireExtinguisherExpiry}
                      onChange={(e) => setFireExtinguisherExpiry(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-mono font-semibold focus:bg-white"
                    />
                  </div>
                </div>

                {/* First-Aid Kit */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div className="text-xs font-bold uppercase text-[#1F2533] flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-[#1EA83C]" />
                    First-Aid Kit
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Kit Status *
                    </label>
                    <select
                      value={firstAidStatus}
                      onChange={(e) => setFirstAidStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-semibold focus:bg-white"
                    >
                      <option value="Ready">Ready (Stocked)</option>
                      <option value="Needs Refill">Needs Refill</option>
                      <option value="Missing">Missing / Unavailable</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Last Checked Date
                    </label>
                    <input
                      type="date"
                      value={firstAidLastChecked}
                      onChange={(e) => setFirstAidLastChecked(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-mono focus:bg-white"
                    />
                  </div>
                </div>

                {/* Electrical & MCB */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div className="text-xs font-bold uppercase text-[#1F2533] flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    Electrical / Earthing / MCB
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Inspection Status *
                    </label>
                    <select
                      value={electricalEarthingStatus}
                      onChange={(e) => setElectricalEarthingStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-semibold focus:bg-white"
                    >
                      <option value="Verified">Verified (Safe)</option>
                      <option value="Pending Check">Pending Check</option>
                      <option value="Issue Reported">Issue Reported</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Last Electrical Audit Date
                    </label>
                    <input
                      type="date"
                      value={lastElectricalAudit}
                      onChange={(e) => setLastElectricalAudit(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-mono focus:bg-white"
                    />
                  </div>
                </div>

                {/* Safety Officer */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div className="text-xs font-bold uppercase text-[#1F2533] flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-sky-600" />
                    Lab Safety Contact
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Safety Officer / In-Charge Name
                    </label>
                    <input
                      type="text"
                      value={safetyOfficerName}
                      onChange={(e) => setSafetyOfficerName(e.target.value)}
                      placeholder="e.g. Lab In-Charge"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Emergency Phone / Ext.
                    </label>
                    <input
                      type="text"
                      value={safetyOfficerPhone}
                      onChange={(e) => setSafetyOfficerPhone(e.target.value)}
                      placeholder="e.g. +91 9876543210 / Ext. 104"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-mono focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Emergency Exit / Main MCB / Safety Notes
                </label>
                <textarea
                  rows={2}
                  value={emergencyNotes}
                  onChange={(e) => setEmergencyNotes(e.target.value)}
                  placeholder="e.g. Main power cut-off MCB is next to the entry door. Nearest fire exit is Staircase B."
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs focus:bg-white resize-y"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-bold text-white shadow-sm flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Save Safety Checklist
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[10px]">Fire Extinguisher</div>
                <div className="text-sm font-bold text-[#1F2533]">{fireExtinguisherType || '—'}</div>
                <div className="text-slate-600 font-mono">
                  Expiry: <strong>{fireExtinguisherExpiry || 'Not set'}</strong>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[10px]">First-Aid Kit</div>
                <div className="text-sm font-bold text-[#1F2533]">{firstAidStatus || '—'}</div>
                <div className="text-slate-600 font-mono">
                  Last Checked: <strong>{firstAidLastChecked || '—'}</strong>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[10px]">Electrical / MCB</div>
                <div className="text-sm font-bold text-[#1F2533]">{electricalEarthingStatus || '—'}</div>
                <div className="text-slate-600 font-mono">
                  Last Audit: <strong>{lastElectricalAudit || '—'}</strong>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1">
                <div className="font-bold text-slate-500 uppercase text-[10px]">Safety Officer</div>
                <div className="text-sm font-bold text-[#1F2533]">{safetyOfficerName || '—'}</div>
                <div className="text-slate-600 font-mono">{safetyOfficerPhone || '—'}</div>
              </div>
              {emergencyNotes && (
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="font-bold text-slate-500 uppercase text-[10px] mb-1">
                    Emergency Instructions
                  </div>
                  <p className="text-xs text-[#1F2533]">{emergencyNotes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
