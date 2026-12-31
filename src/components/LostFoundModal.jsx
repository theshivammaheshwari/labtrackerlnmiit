import React, { useMemo, useState } from 'react';
import {
  X,
  PackageSearch,
  Plus,
  CheckCircle2,
  Trash2,
  Search,
} from 'lucide-react';

export default function LostFoundModal({
  open,
  labs = [],
  items = [],
  user,
  userProfile,
  isAdmin = false,
  onSaveItems,
  onClose,
  onToast,
}) {
  const [kind, setKind] = useState('found'); // 'found' | 'lost'
  const [labName, setLabName] = useState('');
  const [itemName, setItemName] = useState('');
  const [details, setDetails] = useState('');
  const [filter, setFilter] = useState('open'); // 'open' | 'claimed' | 'all'
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === 'open' && it.claimed) return false;
      if (filter === 'claimed' && !it.claimed) return false;
      if (q) {
        const hay = `${it.itemName || ''} ${it.labName || ''} ${it.details || ''} ${
          it.postedByName || ''
        } ${it.claimedBy || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, search]);

  if (!open) return null;

  const handlePost = async (e) => {
    e.preventDefault();
    if (!user || !itemName.trim()) return;
    const entry = {
      id: `lf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      labName: labName || labs[0]?.name || 'LNMIIT Lab',
      itemName: itemName.trim(),
      details: details.trim(),
      postedByUid: user.uid,
      postedByEmail: user.email || '',
      postedByName: userProfile?.name || user.displayName || 'LNMIIT User',
      claimed: false,
      claimedBy: '',
      claimedAt: '',
      createdAt: new Date().toISOString(),
    };
    await onSaveItems([entry, ...items]);
    setItemName('');
    setDetails('');
    onToast?.('Posted to Lab Lost & Found Board!');
  };

  const handleMarkClaimed = async (it) => {
    const claimant = window.prompt(
      `Enter Roll No / Name of person claiming "${it.itemName}":`,
      ''
    );
    if (!claimant || !claimant.trim()) return;
    const next = items.map((x) =>
      x.id === it.id
        ? {
            ...x,
            claimed: true,
            claimedBy: claimant.trim(),
            claimedAt: new Date().toISOString(),
          }
        : x
    );
    await onSaveItems(next);
    onToast?.(`Marked "${it.itemName}" as claimed by ${claimant.trim()}.`);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this Lost & Found entry?')) return;
    await onSaveItems(items.filter((x) => x.id !== id));
  };

  const openCount = items.filter((i) => !i.claimed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[96vw] max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-[#F84464] text-white">
              <PackageSearch className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Campus Lab Lost &amp; Found Board</h2>
              <p className="text-xs text-slate-300">
                {openCount} unclaimed item(s) across LNMIIT Labs (USB drives, calculators, ID cards, chargers)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {user && (
            <form
              onSubmit={handlePost}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
            >
              <h3 className="text-sm font-bold text-[#1F2533] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#F84464]" />
                Post Lost or Found Item
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs sm:text-sm font-semibold"
                >
                  <option value="found">Found Item (Left in Lab)</option>
                  <option value="lost">Lost Item (Looking For)</option>
                </select>
                <select
                  value={labName || labs[0]?.name || ''}
                  onChange={(e) => setLabName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs sm:text-sm font-semibold"
                >
                  {labs.map((l) => (
                    <option key={l.id} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                  <option value="Other Campus Lab">Other Campus Lab</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Item Name (e.g. SanDisk 32GB USB / Casio Calculator)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs sm:text-sm focus:bg-white"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Details (e.g. Found near PC 14, collect from Lab In-Charge desk)"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-xs sm:text-sm focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-white text-xs sm:text-sm font-bold shrink-0"
                >
                  Post Entry
                </button>
              </div>
            </form>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'open', label: `Unclaimed (${openCount})` },
                { id: 'claimed', label: `Claimed (${items.length - openCount})` },
                { id: 'all', label: `All (${items.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    filter === f.id
                      ? 'bg-[#333545] text-white border-[#333545]'
                      : 'bg-[#F5F5FA] text-slate-600 border-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search item, lab, person..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] pl-9 pr-3 py-1.5 text-xs focus:bg-white"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              No Lost &amp; Found items match the current filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((it) => {
                const canDelete = isAdmin || (user && it.postedByUid === user.uid);
                return (
                  <div
                    key={it.id}
                    className={`rounded-xl border p-3.5 bg-white shadow-sm flex flex-wrap items-center justify-between gap-3 ${
                      it.claimed ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            it.kind === 'lost'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {it.kind}
                        </span>
                        <span className="text-sm font-bold text-[#1F2533]">{it.itemName}</span>
                        <span className="px-2 py-0.5 rounded bg-[#F5F5FA] border border-slate-200 text-[11px] font-semibold text-slate-600">
                          {it.labName}
                        </span>
                        {it.claimed && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#1EA83C] text-[10px] font-bold">
                            Claimed by {it.claimedBy}
                          </span>
                        )}
                      </div>
                      {it.details && <p className="text-xs text-slate-600">{it.details}</p>}
                      <div className="text-[11px] text-slate-400">
                        Posted by {it.postedByName} ({it.postedByEmail}) ·{' '}
                        {it.createdAt ? new Date(it.createdAt).toLocaleDateString('en-IN') : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!it.claimed && user && (
                        <button
                          type="button"
                          onClick={() => handleMarkClaimed(it)}
                          className="px-3 py-1.5 rounded-lg bg-[#1EA83C] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Claimed
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(it.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#D91B42] hover:bg-[#FFF0F3]"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
