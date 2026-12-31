import React, { useMemo, useState } from 'react';
import { X, ScanSearch, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import { DEFAULT_TOTAL_PCS, stationName } from '../utils/tracker';

export default function DataAuditScannerModal({
  open,
  labs = [],
  onSelectStation,
  onClose,
}) {
  const [scope, setScope] = useState('all'); // 'all' | labId

  const scanResult = useMemo(() => {
    const targetLabs = scope === 'all' ? labs : labs.filter((l) => l.id === scope);
    const ipMap = {};
    const assetMap = {};
    const serialMap = {};
    const missingPricing = [];

    for (const lab of targetLabs) {
      const total = lab.totalPcs || DEFAULT_TOTAL_PCS;
      const assets = lab.assets || {};
      const labType = lab.labType || 'computer';

      for (let id = 1; id <= total; id++) {
        const a = assets[id];
        if (!a) continue;
        const loc = {
          labId: lab.id,
          labName: lab.name,
          pcId: id,
          station: stationName(id, labType),
        };

        const ip = String(a.ip || '').trim();
        if (ip) {
          ipMap[ip] = ipMap[ip] || [];
          ipMap[ip].push(loc);
        }

        const assetCode = String(a.assetCode || '').trim().toUpperCase();
        if (assetCode) {
          assetMap[assetCode] = assetMap[assetCode] || [];
          assetMap[assetCode].push(loc);
        }

        const serial = String(a.cpuSerialNo || a.serialNo || '').trim().toUpperCase();
        if (serial) {
          serialMap[serial] = serialMap[serial] || [];
          serialMap[serial].push(loc);
        }

        if (assetCode && (!a.billNo || !a.unitPrice || Number(a.unitPrice) <= 0)) {
          missingPricing.push({
            ...loc,
            assetCode,
            missing: [!a.billNo ? 'Bill No' : null, !a.unitPrice || Number(a.unitPrice) <= 0 ? 'Price' : null]
              .filter(Boolean)
              .join(' & '),
          });
        }
      }
    }

    const dupIps = Object.entries(ipMap)
      .filter(([, list]) => list.length > 1)
      .map(([value, list]) => ({ value, list }));
    const dupAssets = Object.entries(assetMap)
      .filter(([, list]) => list.length > 1)
      .map(([value, list]) => ({ value, list }));
    const dupSerials = Object.entries(serialMap)
      .filter(([, list]) => list.length > 1)
      .map(([value, list]) => ({ value, list }));

    return {
      dupIps,
      dupAssets,
      dupSerials,
      missingPricing,
      totalIssues: dupIps.length + dupAssets.length + dupSerials.length + missingPricing.length,
    };
  }, [labs, scope]);

  if (!open) return null;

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
              <ScanSearch className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Duplicate IP, Asset Code &amp; Serial No. Scanner
              </h2>
              <p className="text-xs text-slate-300">
                Data integrity check across lab floor maps ({scanResult.totalIssues} anomaly/anomalies found)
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

        <div className="px-5 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#1F2533]"
          >
            <option value="all">Scan All Labs ({labs.length})</option>
            {labs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded bg-[#FFF0F3] text-[#D91B42]">
              Dup IPs: {scanResult.dupIps.length}
            </span>
            <span className="px-2.5 py-1 rounded bg-[#FFF0F3] text-[#D91B42]">
              Dup Assets: {scanResult.dupAssets.length}
            </span>
            <span className="px-2.5 py-1 rounded bg-[#FFF0F3] text-[#D91B42]">
              Dup Serials: {scanResult.dupSerials.length}
            </span>
            <span className="px-2.5 py-1 rounded bg-amber-100 text-amber-800">
              Missing Bill/Price: {scanResult.missingPricing.length}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {scanResult.totalIssues === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#1EA83C] mx-auto" />
              <p className="text-base font-bold text-[#1F2533]">100% Clean Asset Data!</p>
              <p className="text-xs text-slate-500">
                No duplicate IP addresses, Asset Codes, Serial Numbers, or missing bill fields found.
              </p>
            </div>
          ) : (
            <>
              {[
                { title: 'Duplicate IP Addresses', list: scanResult.dupIps },
                { title: 'Duplicate Asset Codes', list: scanResult.dupAssets },
                { title: 'Duplicate Serial Numbers', list: scanResult.dupSerials },
              ].map(
                (group) =>
                  group.list.length > 0 && (
                    <section key={group.title} className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#D91B42] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        {group.title} ({group.list.length})
                      </h3>
                      <div className="space-y-2">
                        {group.list.map((dup) => (
                          <div
                            key={dup.value}
                            className="rounded-xl border border-[#F84464]/40 bg-white p-3.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="font-mono text-sm font-bold text-[#1F2533]">
                              {dup.value}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {dup.list.map((loc, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectStation?.(loc.labId, loc.pcId);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#F5F5FA] hover:bg-[#FFF0F3] border border-slate-200 text-xs font-semibold text-[#1F2533] inline-flex items-center gap-1"
                                >
                                  <span>
                                    {loc.labName} · {loc.station}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-[#F84464]" />
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )
              )}

              {scanResult.missingPricing.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Stations with Asset Code Missing Bill No / Price ({scanResult.missingPricing.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {scanResult.missingPricing.slice(0, 60).map((m, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectStation?.(m.labId, m.pcId);
                        }}
                        className="rounded-xl border border-amber-300 bg-white p-3 text-left hover:border-[#F84464] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1F2533] truncate">
                            {m.labName} · {m.station}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 truncate">
                            {m.assetCode} · Missing: {m.missing}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      </button>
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
