import React, { useEffect, useState } from 'react';
import {
  X,
  Shield,
  Plus,
  Trash2,
  LogOut,
  Lock,
  UserCheck,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  ArrowRightLeft,
  Users,
  Calendar,
  Save,
} from 'lucide-react';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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

export const DEFAULT_ALLOWED_EMAILS = [
  'smaheshwari@lnmiit.ac.in',
  'shivangee.singh@lnmiit.ac.in',
  'manish.mittal@lnmiit.ac.in',
  'dinesh.sharma@lnmiit.ac.in',
  'aditya.raj@lnmiit.ac.in',
  'rajasva.choudhary@lnmiit.ac.in',
  'vipin.sain@lnmiit.ac.in',
  'kamta.sharma@lnmiit.ac.in',
  'vinodece@lnmiit.ac.in',
  'dharmpal@lnmiit.ac.in',
  'pksharma@lnmiit.ac.in',
  'lnsharma@lnmiit.ac.in',
  'kushamakar@lnmiit.ac.in',
  'kushmakar@lnmiit.ac.in',
  'ajay.naresh@lnmiit.ac.in',
  'satish.yadav@lnmiit.ac.in',
  'bhagwan@lnmiit.ac.in',
  'udayveer.singh@lnmiit.ac.in',
];

const ADMIN_USER = 'admin';
const ADMIN_PASS = 'TestPassword123!';

export default function AdminPanelModal({
  open,
  isAdmin,
  allowedEmails = [],
  verifiedFacultyEmails = [],
  facultyRequests = [],
  labs = [],
  onClose,
  onAdminLogin,
  onAdminLogout,
  onSaveEmails,
  onApproveFaculty,
  onRejectFaculty,
  onAddVerifiedFaculty,
  onRemoveVerifiedFaculty,
  onTransferLabOwnership,
  onUpdateLabStaff,
  onSaveTimetable,
  onToast,
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newFacultyEmail, setNewFacultyEmail] = useState('');
  const [adminTab, setAdminTab] = useState('creators'); // 'creators' | 'faculty' | 'labs' | 'timetable'
  const [targetLabId, setTargetLabId] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');

  // Admin Timetable Quick-Fill state
  const [ttDraft, setTtDraft] = useState({});
  const [ttCourse, setTtCourse] = useState('');
  const [ttValidFrom, setTtValidFrom] = useState('');
  const [ttValidTo, setTtValidTo] = useState('');
  const [ttDays, setTtDays] = useState([]);
  const [ttSlots, setTtSlots] = useState([]);

  useEffect(() => {
    if (labs.length > 0 && !labs.some((l) => l.id === targetLabId)) {
      setTargetLabId(labs[0].id);
    }
  }, [labs, targetLabId]);

  const selectedTargetLab = labs.find((l) => l.id === targetLabId) || null;

  useEffect(() => {
    setTtDraft(selectedTargetLab?.timetable || {});
  }, [selectedTargetLab?.id, selectedTargetLab?.timetable]);

  if (!open) return null;

  const pendingFaculty = facultyRequests.filter((r) => r.status === 'pending');
  const assignedStaff = Array.isArray(selectedTargetLab?.assignedStaffEmails)
    ? selectedTargetLab.assignedStaffEmails
    : [];

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (username.trim() === ADMIN_USER && password === ADMIN_PASS) {
      setError('');
      setUsername('');
      setPassword('');
      onAdminLogin();
    } else {
      setError('Invalid admin username or password.');
    }
  };

  const handleAddEmail = (e) => {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.endsWith('@lnmiit.ac.in')) {
      onToast('Only @lnmiit.ac.in email addresses can be added.');
      return;
    }
    if (allowedEmails.includes(cleaned)) {
      onToast('This email is already in the authorized list.');
      return;
    }
    onSaveEmails([...allowedEmails, cleaned]);
    setNewEmail('');
    onToast(`Added ${cleaned} to authorized list.`);
  };

  const handleRemoveEmail = (emailToRemove) => {
    if (!window.confirm(`Remove "${emailToRemove}" from authorized lab creators?`)) {
      return;
    }
    onSaveEmails(allowedEmails.filter((e) => e !== emailToRemove));
    onToast(`Removed ${emailToRemove}.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {isAdmin ? 'Admin · Authorized Lab Creators' : 'Admin Login'}
              </h2>
              <p className="text-xs text-slate-300">
                {isAdmin
                  ? `${allowedEmails.length} authorized @lnmiit.ac.in account(s)`
                  : 'Sign in to manage allowed lab creator emails'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close admin panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAdmin ? (
          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-[#FFF0F3] px-3.5 py-2 text-xs font-semibold text-[#D91B42]">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Admin Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white flex items-center gap-1.5"
              >
                <Lock className="w-4 h-4" />
                Login as Admin
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex border-b border-slate-200 bg-[#F5F5FA] px-5 pt-2 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAdminTab('creators')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
                  adminTab === 'creators'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                Lab Creators ({allowedEmails.length})
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('faculty')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition-colors ${
                  adminTab === 'faculty'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                <span>Faculty / Staff Verification ({verifiedFacultyEmails.length})</span>
                {pendingFaculty.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] font-mono leading-none">
                    {pendingFaculty.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('labs')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  adminTab === 'labs'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Lab Handover &amp; Staff ({labs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('timetable')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  adminTab === 'timetable'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Timetable (Sun–Sat)</span>
              </button>
            </div>

            {adminTab === 'creators' ? (
              <>
                <form
                  onSubmit={handleAddEmail}
                  className="p-5 border-b border-slate-200 bg-[#F5F5FA] flex gap-2 shrink-0"
                >
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Add @lnmiit.ac.in email..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add User
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto p-5 space-y-2">
                  {allowedEmails.map((email, idx) => (
                    <div
                      key={email}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-slate-400 w-5">{idx + 1}.</span>
                        <UserCheck className="w-4 h-4 text-[#1EA83C] shrink-0" />
                        <span className="font-semibold text-[#1F2533] truncate">{email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveEmail(email)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3] shrink-0"
                        title="Remove authorized email"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : adminTab === 'faculty' ? (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const cleaned = newFacultyEmail.trim().toLowerCase();
                    if (!cleaned || !cleaned.endsWith('@lnmiit.ac.in')) {
                      onToast('Only @lnmiit.ac.in email addresses can be verified.');
                      return;
                    }
                    onAddVerifiedFaculty && onAddVerifiedFaculty(cleaned);
                    setNewFacultyEmail('');
                  }}
                  className="p-5 border-b border-slate-200 bg-[#F5F5FA] flex gap-2 shrink-0"
                >
                  <input
                    type="email"
                    required
                    value={newFacultyEmail}
                    onChange={(e) => setNewFacultyEmail(e.target.value)}
                    placeholder="Verify @lnmiit.ac.in faculty / staff email..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0"
                  >
                    <BadgeCheck className="w-4 h-4" />
                    Verify
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {pendingFaculty.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        Pending Verification Requests ({pendingFaculty.length})
                      </h3>
                      {pendingFaculty.map((req) => (
                        <div
                          key={req.id}
                          className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-[#1F2533] flex items-center gap-1.5">
                                <span>{req.name || 'Faculty / Staff'}</span>
                                <span className="px-1.5 py-0.5 rounded bg-white border border-amber-300 text-[10px] font-bold text-amber-800">
                                  {req.role || 'Faculty'}
                                </span>
                              </div>
                              <div className="text-slate-600">{req.email}</div>
                              <div className="text-[11px] text-slate-500">
                                {req.department || 'LNMIIT'} · ID: {req.rollNo || '—'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onApproveFaculty && onApproveFaculty(req)}
                                className="px-2.5 py-1 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-white font-semibold flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onRejectFaculty && onRejectFaculty(req)}
                                className="px-2 py-1 rounded-lg border border-rose-200 bg-white text-[#D91B42] hover:bg-[#FFF0F3] font-semibold flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Verified Faculty &amp; Staff ({verifiedFacultyEmails.length})
                    </h3>
                    {verifiedFacultyEmails.length === 0 ? (
                      <p className="text-xs text-slate-400">No verified faculty yet.</p>
                    ) : (
                      verifiedFacultyEmails.map((email, idx) => (
                        <div
                          key={email}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-slate-400 w-5">{idx + 1}.</span>
                            <BadgeCheck className="w-4 h-4 text-[#1EA83C] shrink-0" />
                            <span className="font-semibold text-[#1F2533] truncate">{email}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveVerifiedFaculty && onRemoveVerifiedFaculty(email)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3] shrink-0"
                            title="Revoke verified faculty"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            ) : adminTab === 'labs' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {labs.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No labs created yet.</p>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Select Lab to Manage
                      </label>
                      <select
                        value={targetLabId}
                        onChange={(e) => setTargetLabId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-semibold text-[#1F2533]"
                      >
                        {labs.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name} ({l.department || 'LNMIIT'}) — Owner: {l.ownerEmail || l.ownerName}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedTargetLab && (
                      <>
                        {/* Transfer Ownership */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const cleaned = newOwnerEmail.trim().toLowerCase();
                            if (!cleaned || !cleaned.endsWith('@lnmiit.ac.in')) {
                              onToast('Only @lnmiit.ac.in email addresses can own a lab.');
                              return;
                            }
                            if (
                              !window.confirm(
                                `Transfer "${selectedTargetLab.name}" ownership to ${cleaned}? Purane creator ka edit access hat jayega.`
                              )
                            ) {
                              return;
                            }
                            onTransferLabOwnership &&
                              onTransferLabOwnership(selectedTargetLab, {
                                ownerEmail: cleaned,
                                ownerName: newOwnerName.trim(),
                                ownerPhone: newOwnerPhone.trim(),
                              });
                            setNewOwnerEmail('');
                            setNewOwnerName('');
                            setNewOwnerPhone('');
                          }}
                          className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                              <ArrowRightLeft className="w-4 h-4 text-[#F84464]" />
                              Switch / Transfer Lab Creator
                            </h3>
                            <span className="text-[11px] text-slate-500">
                              Current: <strong>{selectedTargetLab.ownerEmail || 'N/A'}</strong>
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="email"
                              required
                              value={newOwnerEmail}
                              onChange={(e) => setNewOwnerEmail(e.target.value)}
                              placeholder="New Creator @lnmiit.ac.in *"
                              className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#1F2533]"
                            />
                            <input
                              type="text"
                              value={newOwnerName}
                              onChange={(e) => setNewOwnerName(e.target.value)}
                              placeholder="New In-Charge Name (optional)"
                              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#1F2533]"
                            />
                            <input
                              type="tel"
                              value={newOwnerPhone}
                              onChange={(e) => setNewOwnerPhone(e.target.value)}
                              placeholder="New Phone (optional)"
                              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-[#1F2533]"
                            />
                          </div>
                          <button
                            type="submit"
                            className="w-full py-2 rounded-lg bg-[#333545] hover:bg-[#F84464] text-xs font-semibold text-white transition-colors"
                          >
                            Transfer Lab Ownership
                          </button>
                        </form>

                        {/* Assign Staff to Lab */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                          <h3 className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                            <Users className="w-4 h-4 text-[#1EA83C]" />
                            Assign Staff to {selectedTargetLab.name} ({assignedStaff.length})
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Assigned staff is lab ka Floor Map, Inventory, Issue Reports aur Bookings manage kar sakte hain.
                          </p>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const cleaned = newStaffEmail.trim().toLowerCase();
                              if (!cleaned || !cleaned.endsWith('@lnmiit.ac.in')) {
                                onToast('Only @lnmiit.ac.in email addresses can be assigned.');
                                return;
                              }
                              if (assignedStaff.includes(cleaned)) {
                                onToast('This staff member is already assigned to this lab.');
                                return;
                              }
                              onUpdateLabStaff &&
                                onUpdateLabStaff(selectedTargetLab, [...assignedStaff, cleaned]);
                              setNewStaffEmail('');
                            }}
                            className="flex gap-2"
                          >
                            <input
                              type="email"
                              required
                              value={newStaffEmail}
                              onChange={(e) => setNewStaffEmail(e.target.value)}
                              placeholder="Staff @lnmiit.ac.in email..."
                              className="flex-1 rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs text-[#1F2533]"
                            />
                            <button
                              type="submit"
                              className="px-3.5 py-2 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1 shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Assign
                            </button>
                          </form>

                          {assignedStaff.length > 0 && (
                            <div className="space-y-1.5">
                              {assignedStaff.map((email) => (
                                <div
                                  key={email}
                                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F5F5FA] px-3 py-2 text-xs"
                                >
                                  <span className="font-semibold text-[#1F2533] truncate">{email}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateLabStaff &&
                                      onUpdateLabStaff(
                                        selectedTargetLab,
                                        assignedStaff.filter((x) => x !== email)
                                      )
                                    }
                                    className="p-1 rounded text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3]"
                                    title="Remove assigned staff"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {labs.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No labs created yet.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Select Lab Timetable (Admin Only)
                        </label>
                        <select
                          value={targetLabId}
                          onChange={(e) => setTargetLabId(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs font-semibold text-[#1F2533]"
                        >
                          {labs.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name} ({l.department || 'LNMIIT'})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Clear entire weekly timetable for this lab?')) {
                              setTtDraft({});
                            }
                          }}
                          className="px-3 py-2 rounded-lg border border-rose-200 bg-[#FFF0F3] text-xs font-semibold text-[#D91B42]"
                        >
                          Clear All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedTargetLab && onSaveTimetable) {
                              onSaveTimetable(selectedTargetLab, ttDraft);
                            }
                          }}
                          className="px-4 py-2 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Timetable
                        </button>
                      </div>
                    </div>

                    {/* Quick Batch-Add Course Form */}
                    <div className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-4 space-y-3">
                      <div className="text-xs font-bold text-[#1F2533]">
                        Quick Batch-Add Course (Multiple Days &amp; Slots ek saath fill karein)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          maxLength={80}
                          value={ttCourse}
                          onChange={(e) => setTtCourse(e.target.value)}
                          placeholder="Course / Lab Name (e.g. CN Lab)"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#1F2533]"
                        />
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">From:</span>
                          <input
                            type="date"
                            value={ttValidFrom}
                            onChange={(e) => setTtValidFrom(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-[#1F2533]"
                            title="Course start date (optional)"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">To:</span>
                          <input
                            type="date"
                            value={ttValidTo}
                            onChange={(e) => setTtValidTo(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-[#1F2533]"
                            title="Course end date (optional)"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Select Days (Sun – Sat):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {WEEK_DAYS.map((d) => {
                            const active = ttDays.includes(d);
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() =>
                                  setTtDays((prev) =>
                                    prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
                                  )
                                }
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                                  active
                                    ? 'bg-[#333545] text-white border-[#333545]'
                                    : 'bg-white text-slate-600 border-slate-300 hover:border-[#F84464]'
                                }`}
                              >
                                {d}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Select Time Slots:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {TIME_SLOTS.map((s) => {
                            const active = ttSlots.includes(s);
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() =>
                                  setTtSlots((prev) =>
                                    prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
                                  )
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-mono font-semibold border transition-colors ${
                                  active
                                    ? 'bg-[#F84464] text-white border-[#F84464]'
                                    : 'bg-white text-slate-600 border-slate-300 hover:border-[#F84464]'
                                }`}
                              >
                                {s}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-500">
                          {ttDays.length} day(s) × {ttSlots.length} slot(s) selected
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const course = ttCourse.trim();
                            if (!course) {
                              onToast('Please enter Course / Lab Name first.');
                              return;
                            }
                            if (ttDays.length === 0 || ttSlots.length === 0) {
                              onToast('Select at least 1 Day and 1 Time Slot.');
                              return;
                            }
                            setTtDraft((prev) => {
                              const next = { ...prev };
                              for (const d of ttDays) {
                                const dayObj = { ...(next[d] || {}) };
                                for (const s of ttSlots) {
                                  dayObj[s] = {
                                    course,
                                    validFrom: ttValidFrom || '',
                                    validTo: ttValidTo || '',
                                  };
                                }
                                next[d] = dayObj;
                              }
                              return next;
                            });
                            onToast(`Applied "${course}" to ${ttDays.length * ttSlots.length} slot(s). Click Save Timetable!`);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white"
                        >
                          Apply to Selected Slots
                        </button>
                      </div>
                    </div>

                    {/* Sun-Sat Grid */}
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                                const raw = ttDraft?.[d]?.[slot];
                                const course = typeof raw === 'string' ? raw : raw?.course || '';
                                const range =
                                  raw && typeof raw === 'object' && (raw.validFrom || raw.validTo)
                                    ? `${raw.validFrom || '…'} → ${raw.validTo || '…'}`
                                    : '';
                                return (
                                  <td key={d} className="p-1 border-r border-slate-200 text-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextCourse = window.prompt(
                                          `${d} (${slot})\nCourse name (ya khaali chhodein Free karne ke liye):`,
                                          course
                                        );
                                        if (nextCourse === null) return;
                                        const trimmed = nextCourse.trim();
                                        setTtDraft((prev) => {
                                          const dayObj = { ...(prev[d] || {}) };
                                          if (trimmed) {
                                            dayObj[slot] = {
                                              course: trimmed,
                                              validFrom: (typeof raw === 'object' ? raw?.validFrom : '') || ttValidFrom || '',
                                              validTo: (typeof raw === 'object' ? raw?.validTo : '') || ttValidTo || '',
                                            };
                                          } else {
                                            delete dayObj[slot];
                                          }
                                          return { ...prev, [d]: dayObj };
                                        });
                                      }}
                                      className={`w-full px-1.5 py-1 rounded text-[10px] font-semibold transition-colors ${
                                        course
                                          ? 'bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/40'
                                          : 'bg-emerald-50 text-[#1EA83C] border border-[#1EA83C]/30 hover:bg-emerald-100'
                                      }`}
                                      title={range ? `Active: ${range}` : undefined}
                                    >
                                      <div className="truncate max-w-[85px] mx-auto">{course || 'Free'}</div>
                                      {range && <div className="text-[8px] font-normal text-slate-500">{range}</div>}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={onAdminLogout}
                className="px-3 py-1.5 rounded-lg border border-rose-200 bg-[#FFF0F3] hover:bg-rose-100 text-xs font-semibold text-[#D91B42] flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Admin Logout
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-[#333545] text-white text-xs font-semibold hover:bg-[#1F2533]"
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
