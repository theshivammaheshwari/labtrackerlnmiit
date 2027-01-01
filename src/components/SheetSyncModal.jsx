import React, { useEffect, useState } from 'react';
import { X, RefreshCw, Link2, CheckCircle2, Save } from 'lucide-react';

export default function SheetSyncModal({
  open,
  lab,
  onClose,
  onSaveConfig,
  onSyncNow,
}) {
  const [sheetUrl, setSheetUrl] = useState('');
  const [autoSync, setAutoSync] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!open || !lab) return;
    setSheetUrl(lab.pcSheetUrl || '');
    setAutoSync(Boolean(lab.pcSheetAutoSync));
  }, [open, lab]);

  if (!open || !lab) return null;

  const handleSaveAndSync = async (e) => {
    e.preventDefault();
    const cleaned = sheetUrl.trim();
    await onSaveConfig({ pcSheetUrl: cleaned, pcSheetAutoSync: autoSync });
    if (cleaned) {
      setSyncing(true);
      try {
        await onSyncNow(cleaned);
      } finally {
        setSyncing(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Google Sheet Auto-Sync (PC Floor Map)
              </h2>
              <p className="text-xs text-slate-300">
                {lab.name} · Sync hardware specs, Asset Code &amp; Bill Drive links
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

        <form onSubmit={handleSaveAndSync} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Google Apps Script (/exec) or Google Sheet URL *
            </label>
            <input
              type="url"
              required
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec  or  https://docs.google.com/spreadsheets/d/..."
              className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-xs sm:text-sm font-mono text-[#1F2533] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Supports Google Apps Script Web App (<strong>Anyone</strong> access) or a Google Sheet shared as <strong>Anyone with link → Viewer</strong>.
            </p>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#1F2533] cursor-pointer">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="w-4 h-4 accent-[#F84464]"
            />
            Auto-Sync PC Floor Map automatically whenever I open this lab
          </label>

          {lab.pcSheetLastSync && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1EA83C] shrink-0" />
              <span>
                Last Synced: <strong>{new Date(lab.pcSheetLastSync).toLocaleString()}</strong>
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium text-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              onClick={async () => {
                await onSaveConfig({ pcSheetUrl: sheetUrl.trim(), pcSheetAutoSync: autoSync });
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              Save Link Only
            </button>
            <button
              type="submit"
              disabled={syncing || !sheetUrl.trim()}
              className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] disabled:opacity-40 text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Save & Sync Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
