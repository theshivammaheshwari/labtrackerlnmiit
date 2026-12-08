import React, { useEffect, useState } from 'react';
import { X, User, Save, BadgeCheck, Clock, Lock } from 'lucide-react';

const ROLES = ['Student', 'Faculty', 'PhD / Research Scholar', 'Staff'];
const DEPTS = ['CSE', 'ECE', 'CCE', 'MME', 'Physics', 'Mathematics', 'HSS', 'Other'];

export default function UserProfileModal({
  open,
  user,
  profile,
  isVerifiedFaculty = false,
  facultyRequestStatus = null,
  onClose,
  onSave,
}) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Student');
  const [rollNo, setRollNo] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(profile?.name || user?.displayName || '');
    setRole(profile?.role || 'Student');
    setRollNo(profile?.rollNo || '');
    setDepartment(profile?.department || 'CSE');
    setPhone(profile?.phone || '');
  }, [open, profile, user]);

  if (!open || !user) return null;

  const roleLocked = Boolean(profile?.roleLocked);
  const idLocked = Boolean(profile?.roleLocked && profile?.rollNo);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const finalRole = roleLocked && profile?.role ? profile.role : role;
    const finalRollNo = idLocked ? profile.rollNo : rollNo.trim().toUpperCase();
    onSave({
      name: name.trim(),
      role: finalRole,
      roleLocked: true,
      rollNo: finalRollNo,
      department,
      phone: phone.trim(),
      email: user.email || '',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">My Profile (Auto-Fill)</h2>
                {isVerifiedFaculty && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold text-emerald-200 inline-flex items-center gap-1">
                    <BadgeCheck className="w-3 h-3" />
                    Verified {profile?.role === 'Staff' ? 'Staff' : 'Faculty'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close profile modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                <span>Role</span>
                {roleLocked && <Lock className="w-3 h-3 text-[#F84464]" />}
              </label>
              <select
                value={role}
                disabled={roleLocked}
                onChange={(e) => setRole(e.target.value)}
                className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm ${
                  roleLocked
                    ? 'bg-slate-200 text-slate-600 cursor-not-allowed'
                    : 'bg-[#F5F5FA] text-[#1F2533]'
                }`}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {roleLocked ? (
                <p className="mt-1 text-[10px] font-semibold text-slate-500">
                  Role locked (ek baar choose karne ke baad change nahi ho sakta).
                </p>
              ) : (
                <p className="mt-1 text-[10px] text-amber-700 font-medium">
                  Dhyan se choose karein: Save ke baad Role fix ho jaayega.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
              >
                {DEPTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
                <span>Roll No / Employee ID *</span>
                {idLocked && <Lock className="w-3 h-3 text-[#F84464]" />}
              </label>
              <input
                type="text"
                required
                disabled={idLocked}
                maxLength={30}
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="e.g. 22UCS001"
                className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono ${
                  idLocked
                    ? 'bg-slate-200 text-slate-600 cursor-not-allowed'
                    : 'bg-[#F5F5FA] text-[#1F2533]'
                }`}
              />
              {idLocked && (
                <p className="mt-1 text-[10px] font-semibold text-slate-500">
                  ID locked (ek baar save hone ke baad change nahi ho sakti).
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Phone (WhatsApp) *
              </label>
              <input
                type="tel"
                required
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
              />
            </div>
          </div>

          {(role === 'Faculty' || role === 'Staff') && !isVerifiedFaculty && (
            <div
              className={`rounded-lg border px-3 py-2 text-[11px] flex items-start gap-2 ${
                facultyRequestStatus === 'pending'
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-sky-200 bg-sky-50 text-sky-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {facultyRequestStatus === 'pending'
                  ? `Aapki ${role} verification request Admin ke paas pending hai. Approve hote hi Verified badge mil jayega.`
                  : `${role} select karke Save karne par Admin ke paas one-time verification request jayegi. Approve hone par PC Lab booking unlock ho jayegi.`}
              </span>
            </div>
          )}

          <p className="text-[11px] text-slate-500">
            Ye details save karne par har component request mein automatically fill ho jayengi.
          </p>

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
              className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
