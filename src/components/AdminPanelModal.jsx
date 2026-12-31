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
  Wrench,
} from 'lucide-react';
import { formatTime12h, getLabTimetableEntries, timesOverlap } from '../utils/tracker';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function addHoursToTime(hhmm, hours) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hhmm;
  const totalMins = Math.min(23 * 60 + 59, Number(m[1]) * 60 + Number(m[2]) + hours * 60);
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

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
  itSupportList = [],
  facultyRequests = [],
  registeredUsers = [],
  labs = [],
  onClose,
  onAdminLogin,
  onAdminLogout,
  onSaveEmails,
  onSaveItSupport,
  onApproveFaculty,
  onRejectFaculty,
  onAddVerifiedFaculty,
  onRemoveVerifiedFaculty,
  onUnlockUserRole,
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
  const [adminTab, setAdminTab] = useState('creators'); // 'creators' | 'faculty' | 'users' | 'labs' | 'timetable'
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [targetLabId, setTargetLabId] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newItEmail, setNewItEmail] = useState('');
  const [newItName, setNewItName] = useState('');
  const [newItPhone, setNewItPhone] = useState('');

  // Admin Timetable Quick-Fill state
  const [ttEntries, setTtEntries] = useState([]);
  const [ttCourse, setTtCourse] = useState('');
  const [ttFaculty, setTtFaculty] = useState('');
  const [ttTa, setTtTa] = useState('');
  const [ttValidFrom, setTtValidFrom] = useState('');
  const [ttValidTo, setTtValidTo] = useState('');
  const [ttDays, setTtDays] = useState([]);
  const [ttStartTime, setTtStartTime] = useState('14:00');
  const [ttEndTime, setTtEndTime] = useState('16:00');

  // Admin Class-Reschedule / Lab Swap Finder state
  const [swapDay, setSwapDay] = useState('Mon');
  const [swapStart, setSwapStart] = useState('14:00');
  const [swapEnd, setSwapEnd] = useState('16:00');
  const [swapMinPcs, setSwapMinPcs] = useState(0);

  useEffect(() => {
    if (labs.length > 0 && !labs.some((l) => l.id === targetLabId)) {
      setTargetLabId(labs[0].id);
    }
  }, [labs, targetLabId]);

  const selectedTargetLab = labs.find((l) => l.id === targetLabId) || null;

  useEffect(() => {
    setTtEntries(getLabTimetableEntries(selectedTargetLab));
  }, [selectedTargetLab?.id, selectedTargetLab?.timetableEntries, selectedTargetLab?.timetable]);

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
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`${
          isAdmin ? 'w-[96vw] max-w-7xl max-h-[94vh]' : 'w-full max-w-md max-h-[90vh]'
        } flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                {isAdmin ? 'Admin · Authorized Lab Creators' : 'Admin Login'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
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
            <div className="flex flex-wrap border-b border-slate-200 bg-[#F5F5FA] px-5 pt-2.5 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAdminTab('creators')}
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 whitespace-nowrap transition-colors ${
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
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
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
                onClick={() => setAdminTab('users')}
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  adminTab === 'users'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Registered Users ({registeredUsers.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('labs')}
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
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
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  adminTab === 'timetable'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Timetable (Sun–Sat)</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('itSupport')}
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  adminTab === 'itSupport'
                    ? 'border-[#F84464] text-[#F84464] bg-white'
                    : 'border-transparent text-slate-500 hover:text-[#1F2533]'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>IT Support ({itSupportList.length})</span>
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
            ) : adminTab === 'users' ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {['', 'Student', 'PhD / Research Scholar', 'Faculty', 'Staff'].map((r) => {
                      const count = r
                        ? registeredUsers.filter((u) => (u.role || 'Student') === r).length
                        : registeredUsers.length;
                      return (
                        <button
                          key={r || 'all'}
                          type="button"
                          onClick={() => setUserRoleFilter(r)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                            userRoleFilter === r
                              ? 'bg-[#333545] text-white border-[#333545]'
                              : 'bg-white text-slate-600 border-slate-300 hover:border-[#F84464]'
                          }`}
                        >
                          {r || 'All'} ({count})
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, roll no..."
                    className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs text-[#1F2533] w-52"
                  />
                </div>

                {(() => {
                  const q = userSearch.trim().toLowerCase();
                  const list = registeredUsers.filter((u) => {
                    if (userRoleFilter && (u.role || 'Student') !== userRoleFilter) return false;
                    if (!q) return true;
                    return (
                      (u.name || '').toLowerCase().includes(q) ||
                      (u.email || '').toLowerCase().includes(q) ||
                      (u.rollNo || '').toLowerCase().includes(q) ||
                      (u.department || '').toLowerCase().includes(q)
                    );
                  });
                  if (list.length === 0) {
                    return (
                      <p className="text-xs text-slate-400 text-center py-8">
                        No registered users found.
                      </p>
                    );
                  }
                  return (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#333545] text-white text-[10px] uppercase tracking-wider">
                            <th className="py-2 px-2.5 border-r border-white/10 text-center">#</th>
                            <th className="py-2 px-2.5 border-r border-white/10">Name &amp; Email</th>
                            <th className="py-2 px-2.5 border-r border-white/10">Role</th>
                            <th className="py-2 px-2.5 border-r border-white/10">Dept / ID</th>
                            <th className="py-2 px-2.5 border-r border-white/10">Phone</th>
                            <th className="py-2 px-2.5 text-center">Lock</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {list.map((u, idx) => {
                            const isVer =
                              u.facultyVerified ||
                              verifiedFacultyEmails.includes((u.email || '').trim().toLowerCase());
                            return (
                              <tr key={u.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5FA]/60'}>
                                <td className="py-2 px-2.5 border-r border-slate-200 text-center font-mono text-slate-400">
                                  {idx + 1}
                                </td>
                                <td className="py-2 px-2.5 border-r border-slate-200">
                                  <div className="font-bold text-[#1F2533]">{u.name || '—'}</div>
                                  <div className="text-[11px] text-slate-500">{u.email || '—'}</div>
                                </td>
                                <td className="py-2 px-2.5 border-r border-slate-200">
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-[#333545]">
                                    {u.role || 'Student'}
                                  </span>
                                  {(u.role === 'Faculty' || u.role === 'Staff') && (
                                    <span
                                      className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                        isVer
                                          ? 'bg-emerald-50 text-[#1EA83C]'
                                          : 'bg-amber-50 text-amber-700'
                                      }`}
                                    >
                                      {isVer ? 'Verified' : 'Pending'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-2.5 border-r border-slate-200 font-mono text-[11px] text-slate-600">
                                  {[u.department, u.rollNo].filter(Boolean).join(' · ') || '—'}
                                </td>
                                <td className="py-2 px-2.5 border-r border-slate-200 font-mono text-[11px] text-slate-600">
                                  {u.phone || '—'}
                                </td>
                                <td className="py-2 px-2.5 text-center">
                                  {u.roleLocked ? (
                                    <button
                                      type="button"
                                      onClick={() => onUnlockUserRole && onUnlockUserRole(u)}
                                      className="px-2 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[10px] font-semibold text-slate-700"
                                      title="Unlock role so user can change it once"
                                    >
                                      Unlock
                                    </button>
                                  ) : (
                                    <span className="text-[10px] text-slate-400">Open</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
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
            ) : adminTab === 'timetable' ? (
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
                              setTtEntries([]);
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
                              onSaveTimetable(selectedTargetLab, ttEntries);
                            }
                          }}
                          className="px-4 py-2 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Timetable
                        </button>
                      </div>
                    </div>

                    {/* Class Reschedule & Free Lab Swap Finder */}
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2.5">
                      <div className="text-xs font-bold text-[#1F2533]">
                        Class Reschedule &amp; Free Lab Finder (Check All Labs for a Slot)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <select
                          value={swapDay}
                          onChange={(e) => setSwapDay(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        >
                          {WEEK_DAYS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                        <input
                          type="time"
                          value={swapStart}
                          onChange={(e) => setSwapStart(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                        />
                        <input
                          type="time"
                          value={swapEnd}
                          onChange={(e) => setSwapEnd(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                        />
                        <input
                          type="number"
                          min={0}
                          placeholder="Min Healthy PCs"
                          value={swapMinPcs}
                          onChange={(e) => setSwapMinPcs(Number(e.target.value) || 0)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                          title="Minimum healthy stations required"
                        />
                      </div>
                      {swapStart && swapEnd && swapStart < swapEnd && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {labs.map((l) => {
                            const entries = getLabTimetableEntries(l);
                            const busy = entries.some(
                              (ex) =>
                                ex.day === swapDay &&
                                timesOverlap(swapStart, swapEnd, ex.startTime, ex.endTime)
                            );
                            const total = l.totalPcs || 90;
                            let healthy = 0;
                            for (let id = 1; id <= total; id++) {
                              if ((l.records?.[id]?.status || 'ok') === 'ok') healthy++;
                            }
                            const okCap = healthy >= swapMinPcs;
                            const free = !busy && okCap;
                            return (
                              <button
                                key={l.id}
                                type="button"
                                disabled={!free}
                                onClick={() => setTargetLabId(l.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                  free
                                    ? 'bg-white border-[#1EA83C]/50 text-[#1EA83C] hover:bg-emerald-100'
                                    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                                title={
                                  busy
                                    ? 'Busy in Timetable'
                                    : !okCap
                                    ? `Only ${healthy} healthy`
                                    : `Free (${healthy} healthy) — click to select`
                                }
                              >
                                {l.name} ({healthy} OK){free ? ' ✓' : ''}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Quick Flexible Course Session Builder */}
                    <div className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-4 space-y-3">
                      <div className="text-xs font-bold text-[#1F2533]">
                        Add Course / Lab Session (Any Duration: 1hr, 2hr, 3hr · Any Day &amp; Time)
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          maxLength={80}
                          value={ttFaculty}
                          onChange={(e) => setTtFaculty(e.target.value)}
                          placeholder="Faculty Name (Optional, e.g. Dr. R. Verma)"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#1F2533]"
                        />
                        <input
                          type="text"
                          maxLength={120}
                          value={ttTa}
                          onChange={(e) => setTtTa(e.target.value)}
                          placeholder="Assigned TA(s) (Optional, e.g. Aman, Priya)"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#1F2533]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Start Time
                            </span>
                            <input
                              type="time"
                              value={ttStartTime}
                              onChange={(e) => setTtStartTime(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-[#1F2533]"
                            />
                          </div>
                          <div className="flex-1">
                            <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              End Time
                            </span>
                            <input
                              type="time"
                              value={ttEndTime}
                              onChange={(e) => setTtEndTime(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-[#1F2533]"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase text-slate-500 mr-1">Duration:</span>
                          {[1, 2, 3].map((hrs) => (
                            <button
                              key={hrs}
                              type="button"
                              onClick={() => setTtEndTime(addHoursToTime(ttStartTime, hrs))}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:border-[#F84464] hover:text-[#F84464] text-[11px] font-semibold text-[#1F2533]"
                            >
                              {hrs} hr{hrs > 1 ? 's' : ''}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Select Day(s) for this time ({formatTime12h(ttStartTime)} – {formatTime12h(ttEndTime)}):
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

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-500">
                          Tip: Keep the course name and simply change Day &amp; Time to add another slot for the same course.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const course = ttCourse.trim();
                            if (!course) {
                              onToast('Please enter Course / Lab Name first.');
                              return;
                            }
                            if (ttDays.length === 0) {
                              onToast('Select at least 1 Day.');
                              return;
                            }
                            if (!ttStartTime || !ttEndTime || ttStartTime >= ttEndTime) {
                              onToast('End Time must be after Start Time.');
                              return;
                            }
                            const newFrom = ttValidFrom || '0000-01-01';
                            const newTo = ttValidTo || '9999-12-31';
                            for (const d of ttDays) {
                              const conflict = ttEntries.find((ex) => {
                                if (ex.day !== d) return false;
                                if (!timesOverlap(ttStartTime, ttEndTime, ex.startTime, ex.endTime)) {
                                  return false;
                                }
                                const exFrom = ex.validFrom || '0000-01-01';
                                const exTo = ex.validTo || '9999-12-31';
                                return newFrom <= exTo && exFrom <= newTo;
                              });
                              if (conflict) {
                                onToast(
                                  `Conflict on ${d}: "${conflict.course}" (${formatTime12h(conflict.startTime)}–${formatTime12h(conflict.endTime)}) already scheduled!`
                                );
                                return;
                              }
                            }
                            const added = ttDays.map((d, idx) => ({
                              id: `tt_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
                              day: d,
                              startTime: ttStartTime,
                              endTime: ttEndTime,
                              course,
                              facultyName: ttFaculty.trim(),
                              taNames: ttTa.trim(),
                              validFrom: ttValidFrom || '',
                              validTo: ttValidTo || '',
                            }));
                            setTtEntries((prev) => [...prev, ...added]);
                            setTtDays([]);
                            onToast(`Added "${course}" (${formatTime12h(ttStartTime)}–${formatTime12h(ttEndTime)}) on ${ttDays.join(', ')}. Click Save Timetable!`);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white shrink-0"
                        >
                          + Add Session(s)
                        </button>
                      </div>
                    </div>

                    {/* Sun-Sat Schedule List by Day */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {WEEK_DAYS.map((day) => {
                        const dayItems = ttEntries
                          .filter((e) => e.day === day)
                          .sort((a, b) => a.startTime.localeCompare(b.startTime));
                        return (
                          <div
                            key={day}
                            className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                          >
                            <div className="bg-[#333545] text-white px-3 py-1.5 text-xs font-bold flex items-center justify-between">
                              <span>{day}</span>
                              <span className="text-[10px] font-normal text-slate-300">
                                {dayItems.length} session(s)
                              </span>
                            </div>
                            {dayItems.length === 0 ? (
                              <div className="p-3 text-[11px] text-emerald-700 bg-emerald-50/40 font-medium">
                                All day Free
                              </div>
                            ) : (
                              <div className="divide-y divide-slate-100">
                                {dayItems.map((item) => (
                                  <div
                                    key={item.id}
                                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-bold text-[#D91B42] truncate">
                                        {item.course}
                                      </div>
                                      <div className="text-[11px] font-mono text-slate-600">
                                        {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                                      </div>
                                      {(item.facultyName || item.taNames) && (
                                        <div className="text-[10px] text-slate-600 truncate">
                                          {item.facultyName ? `Faculty: ${item.facultyName}` : ''}
                                          {item.facultyName && item.taNames ? ' · ' : ''}
                                          {item.taNames ? `TA: ${item.taNames}` : ''}
                                        </div>
                                      )}
                                      {(item.validFrom || item.validTo) && (
                                        <div className="text-[10px] text-slate-400">
                                          {item.validFrom || '…'} → {item.validTo || '…'}
                                        </div>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTtEntries((prev) => prev.filter((x) => x.id !== item.id))
                                      }
                                      className="p-1 rounded text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3] shrink-0"
                                      title="Remove session"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {adminTab === 'itSupport' && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-4 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-[#F84464]" />
                      IT Support Team Emails (PC Floor Map Escalations)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      IT Support emails added here are available in the escalation dropdown for all Lab Owners. Only IT Support members or the Lab Owner can update ticket status.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const email = newItEmail.trim().toLowerCase();
                      if (!email || !email.endsWith('@lnmiit.ac.in')) {
                        onToast?.('Only @lnmiit.ac.in email addresses can be added.');
                        return;
                      }
                      if (itSupportList.some((m) => m.email === email)) {
                        onToast?.('This IT email is already added.');
                        return;
                      }
                      const next = [
                        ...itSupportList,
                        {
                          email,
                          name: newItName.trim() || email.split('@')[0],
                          phone: newItPhone.trim(),
                        },
                      ];
                      onSaveItSupport?.(next);
                      setNewItEmail('');
                      setNewItName('');
                      setNewItPhone('');
                      onToast?.(`Added ${email} to IT Support Team!`);
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                  >
                    <input
                      type="email"
                      required
                      placeholder="it.member@lnmiit.ac.in"
                      value={newItEmail}
                      onChange={(e) => setNewItEmail(e.target.value)}
                      className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#1F2533]"
                    />
                    <input
                      type="text"
                      placeholder="Name (optional)"
                      value={newItName}
                      onChange={(e) => setNewItName(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#1F2533]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add IT Email
                    </button>
                  </form>
                </div>

                {itSupportList.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500">
                    No IT Support emails added yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                    {itSupportList.map((m) => (
                      <div
                        key={m.email}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#1F2533]">{m.name || m.email}</div>
                          <div className="text-slate-500 font-mono">{m.email}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveItSupport?.(itSupportList.filter((x) => x.email !== m.email));
                            onToast?.(`Removed ${m.email} from IT Support Team.`);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3]"
                          title="Remove IT member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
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
