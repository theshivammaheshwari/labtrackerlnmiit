import React, { useEffect, useState } from 'react';
import { X, Monitor, Save, Check, Lock, History, FileText, Cpu, AlertTriangle, ExternalLink, Send, Wrench } from 'lucide-react';
import { ECE_BENCH_EQUIPMENT, GRID_FIXTURES, LAB_TYPES, STATUS_LABELS, STATUS_STYLES, defaultBenchEquipment, isFixtureId, safeHttpUrl, stationName } from '../utils/tracker';

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open Issue', active: 'bg-[#FFF0F3] border-[#F84464] text-[#D91B42]' },
  { value: 'progress', label: 'In Progress', active: 'bg-amber-50 border-amber-500 text-amber-800' },
  { value: 'resolved', label: 'Resolved', active: 'bg-sky-50 border-sky-500 text-sky-800' },
  { value: 'reserved', label: 'Reserved (Research/Server)', active: 'bg-violet-50 border-violet-600 text-violet-800' },
  { value: 'ok', label: 'Healthy (Clear)', active: 'bg-emerald-50 border-[#1EA83C] text-[#1EA83C]' },
];

const RESERVED_PURPOSES = ['Research', 'Server / Hosting', 'Project / BTP', 'Exam Setup', 'Other'];

export default function EditorModal({
  pcId,
  labType = 'computer',
  entry,
  history = [],
  reservedHistory = [],
  asset = null,
  defaultPersonName = '',
  defaultDepartment = '',
  readOnly = false,
  canReport = false,
  itSupportList = [],
  onClose,
  onSave,
  onSaveAsset,
  onCondemnStation,
  onReportIssue,
  onAssignToIt,
}) {
  const isFixture = isFixtureId(pcId);
  const isPcFixture = isFixture && GRID_FIXTURES[pcId]?.type === 'pc';
  const isPcStation = (labType === 'computer' && !isFixture) || isPcFixture;
  const unitLabel = isFixture
    ? GRID_FIXTURES[pcId].label
    : LAB_TYPES[labType]?.unitLabel || 'PC';
  const issueCategories = isFixture
    ? GRID_FIXTURES[pcId].categories
    : LAB_TYPES[labType]?.categories || LAB_TYPES.computer.categories;
  const titleName = pcId ? stationName(pcId, labType) : '';

  const [tab, setTab] = useState('details');
  const [status, setStatus] = useState('open');
  const [issues, setIssues] = useState([]);
  const [notes, setNotes] = useState('');
  const [personName, setPersonName] = useState('');
  const [department, setDepartment] = useState('');
  const [reservedFor, setReservedFor] = useState('');
  const [reservedPurpose, setReservedPurpose] = useState('Research');
  const [reservedTill, setReservedTill] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportIssues, setReportIssues] = useState([]);
  const [reportNotes, setReportNotes] = useState('');
  const [selectedItEmail, setSelectedItEmail] = useState('');
  const [ip, setIp] = useState('');
  const [mac, setMac] = useState('');
  const [pcName, setPcName] = useState('');
  const [sheetUpdatedAt, setSheetUpdatedAt] = useState('');
  const [os, setOs] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [cpuModel, setCpuModel] = useState('');
  const [cpuSerialNo, setCpuSerialNo] = useState('');
  const [processor, setProcessor] = useState('');
  const [tftModel, setTftModel] = useState('');
  const [tftSerialNo, setTftSerialNo] = useState('');
  const [ramGb, setRamGb] = useState('');
  const [ramDetails, setRamDetails] = useState('');
  const [storage, setStorage] = useState('');
  const [graphics, setGraphics] = useState('');
  const [nextCalibrationDate, setNextCalibrationDate] = useState('');
  const [amcExpiryDate, setAmcExpiryDate] = useState('');
  const [amcVendor, setAmcVendor] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [billNo, setBillNo] = useState('');
  const [billUrl, setBillUrl] = useState('');
  const [vendor, setVendor] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [sopUrl, setSopUrl] = useState('');
  const [benchItems, setBenchItems] = useState(() => defaultBenchEquipment());

  useEffect(() => {
    if (!pcId) return;
    setTab('details');
    setStatus(entry?.status === 'ok' ? 'open' : entry?.status || 'open');
    setIssues(entry?.issues || []);
    setNotes(entry?.notes || '');
    setPersonName(defaultPersonName || '');
    setDepartment(defaultDepartment || '');
    setReservedFor(entry?.reservedFor || '');
    setReservedPurpose(entry?.reservedPurpose || 'Research');
    setReservedTill(entry?.reservedTill || '');
    setReportOpen(false);
    setReportIssues([]);
    setReportNotes('');
    setIp(asset?.ip || '');
    setMac(asset?.mac || '');
    setPcName(asset?.pcName || '');
    setSheetUpdatedAt(asset?.sheetUpdatedAt || '');
    setOs(asset?.os || '');
    setAssetCode(asset?.assetCode || '');
    setCpuModel(asset?.cpuModel || '');
    setCpuSerialNo(asset?.cpuSerialNo || asset?.serialNo || '');
    setProcessor(asset?.processor || '');
    setTftModel(asset?.tftModel || '');
    setTftSerialNo(asset?.tftSerialNo || '');
    setRamGb(asset?.ramGb || '');
    setRamDetails(asset?.ramDetails || '');
    setStorage(asset?.storage || '');
    setGraphics(asset?.graphics || '');
    setNextCalibrationDate(asset?.nextCalibrationDate || '');
    setAmcExpiryDate(asset?.amcExpiryDate || '');
    setAmcVendor(asset?.amcVendor || '');
    setPurchaseDate(asset?.purchaseDate || '');
    setBillNo(asset?.billNo || '');
    setBillUrl(asset?.billUrl || '');
    setVendor(asset?.vendor || '');
    setUnitPrice(asset?.unitPrice !== undefined && asset?.unitPrice !== '' ? String(asset.unitPrice) : '');
    setSopUrl(asset?.sopUrl || '');
    setBenchItems(asset?.benchItems || defaultBenchEquipment());
  }, [pcId, entry, asset, defaultPersonName, defaultDepartment]);

  if (!pcId) return null;

  const toggleIssue = (cat) => {
    if (readOnly) return;
    setIssues((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (readOnly) return;
    onSave(pcId, {
      status,
      issues: status === 'reserved' ? [] : issues,
      notes: notes.trim(),
      personName: personName.trim() || defaultPersonName,
      department: department.trim() || defaultDepartment,
      reservedFor: reservedFor.trim(),
      reservedPurpose,
      reservedTill,
    });
  };

  const handleAssetSubmit = (e) => {
    e.preventDefault();
    if (readOnly || !onSaveAsset) return;
    onSaveAsset(pcId, {
      ...(isPcStation
        ? {
            sheetUpdatedAt: sheetUpdatedAt.trim(),
            pcName: pcName.trim(),
            assetCode: assetCode.trim(),
            cpuModel: cpuModel.trim(),
            cpuSerialNo: cpuSerialNo.trim(),
            processor: processor.trim(),
            tftModel: tftModel.trim(),
            tftSerialNo: tftSerialNo.trim(),
            ip: ip.trim(),
            mac: mac.trim(),
            ramGb: ramGb.trim(),
            ramDetails: ramDetails.trim(),
            storage: storage.trim(),
            graphics: graphics.trim(),
            billUrl: safeHttpUrl(billUrl),
            sopUrl: sopUrl.trim(),
          }
        : {
            ip: ip.trim(),
            os: os.trim(),
            assetCode: assetCode.trim(),
            cpuModel: cpuModel.trim(),
            cpuSerialNo: cpuSerialNo.trim(),
            tftModel: tftModel.trim(),
            tftSerialNo: tftSerialNo.trim(),
            nextCalibrationDate: nextCalibrationDate || '',
            amcExpiryDate: amcExpiryDate || '',
            amcVendor: amcVendor.trim(),
            purchaseDate: purchaseDate || '',
            billNo: billNo.trim(),
            billUrl: safeHttpUrl(billUrl),
            vendor: vendor.trim(),
            unitPrice: Math.max(0, parseFloat(unitPrice) || 0),
            sopUrl: sopUrl.trim(),
            ...(labType === 'ece' && !isFixture ? { benchItems } : {}),
          }),
    });
  };

  const currentStatus = entry?.status || 'ok';
  const todayStr = new Date().toISOString().slice(0, 10);
  const isCalibDue = Boolean(asset?.nextCalibrationDate && asset.nextCalibrationDate <= todayStr);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#333545] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#F84464] text-white">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-mono">{titleName}</h2>
              <p className="text-xs text-slate-300">
                {entry?.updated
                  ? `Last updated ${new Date(entry.updated).toLocaleString()}`
                  : `Current status: ${STATUS_LABELS[currentStatus]}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Details / Maintenance Log / PC Configuration Tabs */}
        <div className="flex border-b border-slate-200 bg-[#F5F5FA] px-4 sm:px-6 pt-2 gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setTab('details')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === 'details'
                ? 'border-[#F84464] text-[#F84464] bg-white'
                : 'border-transparent text-slate-500 hover:text-[#1F2533]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Status &amp; Details
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === 'history'
                ? 'border-[#F84464] text-[#F84464] bg-white'
                : 'border-transparent text-slate-500 hover:text-[#1F2533]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Maintenance Log ({history.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reserved')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === 'reserved'
                ? 'border-violet-600 text-violet-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-[#1F2533]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Reserved Log ({reservedHistory.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('config')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tab === 'config'
                ? 'border-[#F84464] text-[#F84464] bg-white'
                : 'border-transparent text-slate-500 hover:text-[#1F2533]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            {isPcStation ? 'PC Configuration' : 'Equipment & Calibration'}
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {tab === 'config' ? (
            readOnly ? (
              <div className="p-6 space-y-4">
                {isCalibDue && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    Calibration / Preventive Service Due ({asset.nextCalibrationDate})
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(isPcStation
                    ? [
                        { label: 'Updated', value: asset?.sheetUpdatedAt, mono: true },
                        { label: 'PC Name', value: asset?.pcName, mono: true },
                        { label: 'Asset Code', value: asset?.assetCode, mono: true },
                        { label: 'Model', value: asset?.cpuModel },
                        { label: 'System Serial', value: asset?.cpuSerialNo || asset?.serialNo, mono: true },
                        { label: 'Processor', value: asset?.processor },
                        { label: 'Monitor', value: asset?.tftModel },
                        { label: 'Monitor Serial', value: asset?.tftSerialNo, mono: true },
                        { label: 'IP', value: asset?.ip, mono: true },
                        { label: 'MAC', value: asset?.mac, mono: true },
                        { label: 'Total RAM GB', value: asset?.ramGb, mono: true },
                        { label: 'RAM Details', value: asset?.ramDetails },
                        { label: 'Storage', value: asset?.storage },
                        { label: 'Graphics', value: asset?.graphics },
                      ]
                    : [
                        { label: 'Equipment / Instrument Model', value: asset?.cpuModel },
                        { label: 'Asset Code', value: asset?.assetCode, mono: true },
                        { label: 'Serial No', value: asset?.cpuSerialNo || asset?.serialNo, mono: true },
                        { label: 'Next Calibration / Service', value: asset?.nextCalibrationDate, mono: true },
                        { label: 'Warranty / AMC Expiry', value: asset?.amcExpiryDate, mono: true },
                        { label: 'AMC / Vendor Contact', value: asset?.amcVendor },
                        { label: 'Purchase Date', value: asset?.purchaseDate, mono: true },
                        { label: 'Bill / Invoice No', value: asset?.billNo, mono: true },
                        { label: 'Purchase Price (₹)', value: asset?.unitPrice > 0 ? `₹${asset.unitPrice}` : '' , mono: true },
                        { label: 'Secondary Unit / Probe', value: asset?.tftModel },
                        { label: 'Secondary Serial No', value: asset?.tftSerialNo, mono: true },
                      ]
                  ).map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {item.label}
                      </span>
                      <span
                        className={`mt-1 block text-sm font-bold text-[#1F2533] break-all ${
                          item.mono ? 'font-mono' : ''
                        }`}
                      >
                        {item.value || '—'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {safeHttpUrl(asset?.sopUrl) && (
                    <a
                      href={safeHttpUrl(asset.sopUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-200 bg-sky-50 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open SOP / Safety Manual
                    </a>
                  )}
                  {safeHttpUrl(asset?.billUrl) && (
                    <a
                      href={safeHttpUrl(asset.billUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-[#1EA83C] hover:bg-emerald-100"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Bill Copy (Drive)
                    </a>
                  )}
                </div>
                {labType === 'ece' && !isFixture && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-[#333545] text-white px-3.5 py-2 text-xs font-bold">
                      Bench Equipment (7 Instruments)
                    </div>
                    <div className="divide-y divide-slate-200 bg-white">
                      {ECE_BENCH_EQUIPMENT.map((eq) => {
                        const slot = benchItems[eq.code] || { qty: eq.defaultQty, status: 'ok' };
                        const qty = Number(slot.qty) || 0;
                        if (qty <= 0) return null;
                        return (
                          <div key={eq.code} className="px-3.5 py-2.5 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-mono font-bold text-[#1F2533] mr-2">{eq.code}</span>
                                <span className="text-slate-600">{eq.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-[#1F2533]">Qty: {slot.qty}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    slot.status === 'faulty'
                                      ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40'
                                      : 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                                  }`}
                                >
                                  {slot.status === 'faulty' ? 'Faulty' : 'OK'}
                                </span>
                              </div>
                            </div>
                            {(slot.assetNo || slot.serialNo || slot.model) && (
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono text-slate-500">
                                {slot.assetNo && <span>Asset: {slot.assetNo}</span>}
                                {slot.serialNo && <span>S/N: {slot.serialNo}</span>}
                                {slot.model && <span className="font-sans">Model: {slot.model}</span>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg bg-[#333545] text-white text-sm font-semibold hover:bg-[#1F2533]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAssetSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {isPcStation ? (
                    <>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          PC Name
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={pcName}
                          onChange={(e) => setPcName(e.target.value)}
                          placeholder="e.g. CP-LAB1-PC66"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Asset Code
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={assetCode}
                          onChange={(e) => setAssetCode(e.target.value)}
                          placeholder="e.g. LNMIIT-CSE-066"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Model
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={cpuModel}
                          onChange={(e) => setCpuModel(e.target.value)}
                          placeholder="e.g. HP ProDesk 400 G2 MT"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          System Serial
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={cpuSerialNo}
                          onChange={(e) => setCpuSerialNo(e.target.value)}
                          placeholder="e.g. INA515TBV6"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Processor
                        </label>
                        <input
                          type="text"
                          maxLength={140}
                          value={processor}
                          onChange={(e) => setProcessor(e.target.value)}
                          placeholder="e.g. Intel(R) Core(TM) i7-4790 CPU @ 3.60GHz"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Monitor
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={tftModel}
                          onChange={(e) => setTftModel(e.target.value)}
                          placeholder="e.g. HP V193"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Monitor Serial
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={tftSerialNo}
                          onChange={(e) => setTftSerialNo(e.target.value)}
                          placeholder="e.g. 3CQ5072QWG"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          IP
                        </label>
                        <input
                          type="text"
                          maxLength={45}
                          value={ip}
                          onChange={(e) => setIp(e.target.value)}
                          placeholder="e.g. 172.22.12.153"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          MAC
                        </label>
                        <input
                          type="text"
                          maxLength={45}
                          value={mac}
                          onChange={(e) => setMac(e.target.value)}
                          placeholder="e.g. 34:64:A9:1F:83:13"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Total RAM GB
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          value={ramGb}
                          onChange={(e) => setRamGb(e.target.value)}
                          placeholder="e.g. 8"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Updated
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={sheetUpdatedAt}
                          onChange={(e) => setSheetUpdatedAt(e.target.value)}
                          placeholder="e.g. 1/1/2027"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          RAM Details
                        </label>
                        <input
                          type="text"
                          maxLength={200}
                          value={ramDetails}
                          onChange={(e) => setRamDetails(e.target.value)}
                          placeholder="e.g. DIMM3: 8GB Hynix/Hyundai 1600 SN 68141494"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Storage
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={storage}
                          onChange={(e) => setStorage(e.target.value)}
                          placeholder="e.g. ST500DM002-1BD142 466GB | Samsung SSD 870 EVO 500GB"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Graphics
                        </label>
                        <input
                          type="text"
                          maxLength={200}
                          value={graphics}
                          onChange={(e) => setGraphics(e.target.value)}
                          placeholder="e.g. Intel(R) HD Graphics 4600 | NVIDIA GeForce GTX 750"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          Bill / Invoice Copy URL (Google Drive)
                        </label>
                        <input
                          type="url"
                          maxLength={400}
                          value={billUrl}
                          onChange={(e) => setBillUrl(e.target.value)}
                          placeholder="https://drive.google.com/file/d/..."
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                          SOP / Safety Manual URL
                        </label>
                        <input
                          type="url"
                          maxLength={400}
                          value={sopUrl}
                          onChange={(e) => setSopUrl(e.target.value)}
                          placeholder="https://... (Google Drive PDF or Manual link)"
                          className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Asset_Code
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={assetCode}
                      onChange={(e) => setAssetCode(e.target.value)}
                      placeholder="e.g. LNMIIT-LAB-001"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Machine / Instrument Model
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={cpuModel}
                      onChange={(e) => setCpuModel(e.target.value)}
                      placeholder="Tektronix DSO / CNC Lathe"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Serial No
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={cpuSerialNo}
                      onChange={(e) => setCpuSerialNo(e.target.value)}
                      placeholder="e.g. SN-12345"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Secondary Unit / Probe
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={tftModel}
                      onChange={(e) => setTftModel(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Secondary Serial No
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={tftSerialNo}
                      onChange={(e) => setTftSerialNo(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Next Calibration / Service Due
                    </label>
                    <input
                      type="date"
                      value={nextCalibrationDate}
                      onChange={(e) => setNextCalibrationDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Warranty / AMC Expiry
                    </label>
                    <input
                      type="date"
                      value={amcExpiryDate}
                      onChange={(e) => setAmcExpiryDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      AMC / Vendor Contact
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={amcVendor}
                      onChange={(e) => setAmcVendor(e.target.value)}
                      placeholder="e.g. HP Care / Vendor Phone"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Purchase Date
                    </label>
                    <input
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Bill / Invoice No
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={billNo}
                      onChange={(e) => setBillNo(e.target.value)}
                      placeholder="e.g. INV-2025-101"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Vendor / Supplier
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={vendor}
                      onChange={(e) => setVendor(e.target.value)}
                      placeholder="e.g. HP India"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Purchase Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      placeholder="e.g. 48500"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Bill / Invoice Copy URL (Google Drive)
                    </label>
                    <input
                      type="url"
                      maxLength={400}
                      value={billUrl}
                      onChange={(e) => setBillUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/..."
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      SOP / Safety Manual URL
                    </label>
                    <input
                      type="url"
                      maxLength={400}
                      value={sopUrl}
                      onChange={(e) => setSopUrl(e.target.value)}
                      placeholder="https://... (Google Drive PDF or Manual link)"
                      className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                    />
                  </div>
                    </>
                  )}
                </div>
                {labType === 'ece' && !isFixture && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-[#333545] text-white px-3.5 py-2 text-xs font-bold flex items-center justify-between gap-2">
                      <span>Bench Equipment (Select Instruments for this Bench)</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = {};
                            for (const eq of ECE_BENCH_EQUIPMENT) {
                              const prevSlot = benchItems[eq.code] || {};
                              next[eq.code] = {
                                ...prevSlot,
                                qty: prevSlot.qty > 0 ? prevSlot.qty : eq.defaultQty,
                                status: prevSlot.status || 'ok',
                              };
                            }
                            setBenchItems(next);
                          }}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = {};
                            for (const eq of ECE_BENCH_EQUIPMENT) {
                              const prevSlot = benchItems[eq.code] || {};
                              next[eq.code] = { ...prevSlot, qty: 0, status: 'ok' };
                            }
                            setBenchItems(next);
                          }}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-slate-200"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-200 bg-white">
                      {ECE_BENCH_EQUIPMENT.map((eq) => {
                        const slot = benchItems[eq.code] || { qty: eq.defaultQty, status: 'ok', assetNo: '', serialNo: '', model: '' };
                        const isIncluded = (Number(slot.qty) || 0) > 0;
                        return (
                          <div key={eq.code} className={`px-3 py-2.5 text-xs space-y-2 ${!isIncluded ? 'bg-slate-50/70 opacity-75' : ''}`}>
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isIncluded}
                                  onChange={(e) =>
                                    setBenchItems((prev) => ({
                                      ...prev,
                                      [eq.code]: {
                                        ...slot,
                                        qty: e.target.checked ? (slot.qty > 0 ? slot.qty : eq.defaultQty) : 0,
                                        status: e.target.checked ? slot.status || 'ok' : 'ok',
                                      },
                                    }))
                                  }
                                  className="w-4 h-4 accent-[#F84464] cursor-pointer shrink-0"
                                />
                                <div className="min-w-0">
                                  <span className="font-mono font-bold text-[#1F2533] mr-1.5">{eq.code}</span>
                                  <span className="text-slate-500 text-[11px] truncate">{eq.name}</span>
                                </div>
                              </label>
                              {isIncluded ? (
                                <div className="flex items-center gap-2 shrink-0">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setBenchItems((prev) => ({
                                          ...prev,
                                          [eq.code]: { ...slot, qty: Math.max(0, (slot.qty ?? eq.defaultQty) - 1) },
                                        }))
                                      }
                                      className="w-5 h-5 rounded border border-slate-300 bg-[#F5F5FA] hover:bg-slate-200 font-mono"
                                    >
                                      -
                                    </button>
                                    <span className="w-5 text-center font-mono font-bold">{slot.qty}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setBenchItems((prev) => ({
                                          ...prev,
                                          [eq.code]: { ...slot, qty: (slot.qty ?? eq.defaultQty) + 1 },
                                        }))
                                      }
                                      className="w-5 h-5 rounded border border-slate-300 bg-[#F5F5FA] hover:bg-slate-200 font-mono"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBenchItems((prev) => ({
                                        ...prev,
                                        [eq.code]: {
                                          ...slot,
                                          status: slot.status === 'faulty' ? 'ok' : 'faulty',
                                        },
                                      }))
                                    }
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      slot.status === 'faulty'
                                        ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]'
                                        : 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/40'
                                    }`}
                                  >
                                    {slot.status === 'faulty' ? 'Faulty' : 'OK'}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-400 italic shrink-0">
                                  Not on this bench
                                </span>
                              )}
                            </div>
                            {isIncluded && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                              <input
                                type="text"
                                maxLength={80}
                                value={slot.assetNo || ''}
                                onChange={(e) =>
                                  setBenchItems((prev) => ({
                                    ...prev,
                                    [eq.code]: { ...slot, assetNo: e.target.value },
                                  }))
                                }
                                placeholder="Asset No"
                                className="rounded border border-slate-200 bg-[#F5F5FA] px-2 py-1 text-[11px] font-mono text-[#1F2533] focus:outline-none focus:ring-1 focus:ring-[#F84464]/50 focus:bg-white"
                              />
                              <input
                                type="text"
                                maxLength={80}
                                value={slot.serialNo || ''}
                                onChange={(e) =>
                                  setBenchItems((prev) => ({
                                    ...prev,
                                    [eq.code]: { ...slot, serialNo: e.target.value },
                                  }))
                                }
                                placeholder="Serial No"
                                className="rounded border border-slate-200 bg-[#F5F5FA] px-2 py-1 text-[11px] font-mono text-[#1F2533] focus:outline-none focus:ring-1 focus:ring-[#F84464]/50 focus:bg-white"
                              />
                              <input
                                type="text"
                                maxLength={80}
                                value={slot.model || ''}
                                onChange={(e) =>
                                  setBenchItems((prev) => ({
                                    ...prev,
                                    [eq.code]: { ...slot, model: e.target.value },
                                  }))
                                }
                                placeholder="Model / Make"
                                className="rounded border border-slate-200 bg-[#F5F5FA] px-2 py-1 text-[11px] text-[#1F2533] focus:outline-none focus:ring-1 focus:ring-[#F84464]/50 focus:bg-white"
                              />
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={slot.unitPrice ?? ''}
                                onChange={(e) =>
                                  setBenchItems((prev) => ({
                                    ...prev,
                                    [eq.code]: { ...slot, unitPrice: e.target.value },
                                  }))
                                }
                                placeholder="Unit Price (₹)"
                                className="rounded border border-slate-200 bg-[#F5F5FA] px-2 py-1 text-[11px] font-mono text-[#1F2533] focus:outline-none focus:ring-1 focus:ring-[#F84464]/50 focus:bg-white"
                              />
                            </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  {onCondemnStation && !asset?.condemned ? (
                    <button
                      type="button"
                      onClick={() => {
                        const reason = window.prompt(
                          `Move "${titleName}" to Dead Stock Register?\nReason:`,
                          'Beyond Economical Repair / Obsolete'
                        );
                        if (reason === null) return;
                        onCondemnStation(pcId, {
                          name: `${titleName}${cpuModel ? ` (${cpuModel})` : ''}`,
                          billNo: billNo.trim(),
                          purchaseDate: purchaseDate || '',
                          unitPrice: Math.max(0, parseFloat(unitPrice) || 0),
                          reason: reason.trim() || 'Beyond Economical Repair / Obsolete',
                        });
                      }}
                      className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-900"
                    >
                      Move to Dead Stock
                    </button>
                  ) : asset?.condemned ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-[11px] font-bold text-[#D91B42]">
                      Marked in Dead Stock
                    </span>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white shadow-sm flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      Save Config
                    </button>
                  </div>
                </div>
              </form>
            )
          ) : tab === 'history' ? (
            <div className="p-6 space-y-3">
              {history.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-500">
                  No maintenance history recorded for {titleName} yet.
                </div>
              ) : (
                <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {history.map((log, idx) => {
                    const style = STATUS_STYLES[log.status] || STATUS_STYLES.ok;
                    return (
                      <div key={idx} className="relative rounded-xl border border-slate-200 bg-[#F5F5FA] p-3.5">
                        <span
                          className={`absolute -left-[18px] top-4 w-2.5 h-2.5 rounded-full ring-4 ring-white ${style.dot}`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${style.badge}`}
                          >
                            {STATUS_LABELS[log.status] || log.status}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                          </span>
                        </div>

                        {log.issues?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {log.issues.map((iss) => (
                              <span
                                key={iss}
                                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                              >
                                {iss}
                              </span>
                            ))}
                          </div>
                        )}

                        {log.notes && (
                          <p className="mt-2 text-xs text-[#1F2533] whitespace-pre-wrap">
                            {log.notes}
                          </p>
                        )}

                        {(log.personName || log.by || log.department) && (
                          <p className="mt-1.5 text-[10px] text-slate-500 font-medium">
                            By {log.personName || log.by}
                            {log.department ? ` · Dept: ${log.department}` : ''}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#333545] text-white text-sm font-semibold hover:bg-[#1F2533]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : tab === 'reserved' ? (
            <div className="p-6 space-y-3">
              {reservedHistory.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-500">
                  No reservation history recorded for {titleName} yet.
                </div>
              ) : (
                <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-violet-200">
                  {reservedHistory.map((log, idx) => (
                    <div key={idx} className="relative rounded-xl border border-violet-200 bg-violet-50/40 p-3.5">
                      <span
                        className={`absolute -left-[18px] top-4 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                          log.action === 'Released' ? 'bg-[#1EA83C]' : 'bg-violet-600'
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            log.action === 'Released'
                              ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/40'
                              : 'bg-violet-100 text-violet-800 border-violet-300'
                          }`}
                        >
                          {log.action || 'Reserved'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                        </span>
                      </div>
                      {(log.reservedFor || log.reservedPurpose || log.reservedTill) && (
                        <div className="mt-2 text-xs text-[#1F2533] space-y-0.5">
                          {log.reservedFor && (
                            <p>
                              <strong>Reserved For:</strong> {log.reservedFor}
                            </p>
                          )}
                          {log.reservedPurpose && (
                            <p>
                              <strong>Purpose:</strong> {log.reservedPurpose}
                            </p>
                          )}
                          {log.reservedTill && (
                            <p>
                              <strong>Till Date:</strong> {log.reservedTill}
                            </p>
                          )}
                        </div>
                      )}
                      {log.notes && (
                        <p className="mt-1.5 text-xs text-slate-600 whitespace-pre-wrap">{log.notes}</p>
                      )}
                      {(log.personName || log.by || log.department) && (
                        <p className="mt-1.5 text-[10px] text-slate-500 font-medium">
                          By {log.personName || log.by}
                          {log.department ? ` · Dept: ${log.department}` : ''}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#333545] text-white text-sm font-semibold hover:bg-[#1F2533]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : readOnly ? (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  View-Only · Only lab creator can edit
                </span>
                <span className="font-bold text-[#1F2533]">{STATUS_LABELS[currentStatus]}</span>
              </div>

              {currentStatus === 'reserved' ? (
                <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 space-y-2 text-xs text-[#1F2533]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-violet-800 uppercase tracking-wider text-[11px]">
                      Reservation Details
                    </span>
                    {entry?.reservedTill && entry.reservedTill < todayStr && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/40 font-bold text-[10px]">
                        Expired
                      </span>
                    )}
                  </div>
                  <p>
                    <strong>Reserved For:</strong> {entry?.reservedFor || '—'}
                  </p>
                  <p>
                    <strong>Purpose:</strong> {entry?.reservedPurpose || '—'}
                  </p>
                  <p>
                    <strong>Reserved Till:</strong> {entry?.reservedTill || 'Indefinite'}
                  </p>
                </div>
              ) : (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Issue Tags
                  </span>
                  {entry?.issues?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {entry.issues.map((cat) => (
                        <span
                          key={cat}
                          className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF0F3] border border-[#F84464]/40 text-[#D91B42]"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No issues reported.</p>
                  )}
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Notes
                </span>
                <p className="rounded-lg border border-slate-200 bg-[#F5F5FA] p-3 text-sm text-[#1F2533] whitespace-pre-wrap min-h-[60px]">
                  {entry?.notes || 'No notes added.'}
                </p>
              </div>

              {canReport && (
                <div className="rounded-xl border border-[#F84464]/30 bg-[#FFF0F3]/40 p-4 space-y-3">
                  {!reportOpen ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F2533]">
                        Found a problem with {titleName}?
                      </span>
                      <button
                        type="button"
                        onClick={() => setReportOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white flex items-center gap-1.5"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Report Issue
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!reportIssues.length && !reportNotes.trim()) return;
                        onReportIssue &&
                          onReportIssue(pcId, {
                            issues: reportIssues,
                            notes: reportNotes.trim(),
                          });
                      }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#D91B42] uppercase tracking-wider">
                          Report Issue to Lab In-Charge
                        </span>
                        <button
                          type="button"
                          onClick={() => setReportOpen(false)}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {issueCategories.map((cat) => {
                          const sel = reportIssues.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() =>
                                setReportIssues((prev) =>
                                  prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                                )
                              }
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                                sel
                                  ? 'bg-[#F84464] border-[#F84464] text-white'
                                  : 'bg-white border-slate-300 text-slate-600'
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        rows={2}
                        required={!reportIssues.length}
                        maxLength={1000}
                        value={reportNotes}
                        onChange={(e) => setReportNotes(e.target.value)}
                        placeholder="Describe the issue (e.g. Mouse not working, No display)..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Submit Issue Report
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#333545] text-white text-sm font-semibold hover:bg-[#1F2533]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  {unitLabel} Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`px-3 py-2.5 rounded-lg border text-sm font-semibold transition-all flex items-center justify-between ${
                        status === opt.value
                          ? opt.active
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {status === opt.value && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </div>

              {status === 'reserved' ? (
                <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-violet-800 mb-1">
                      Reserved For (Person / Team / Faculty) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={reservedFor}
                      onChange={(e) => setReservedFor(e.target.value)}
                      placeholder="e.g. Dr. Sharma / PhD Scholar / Server"
                      className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-violet-800 mb-1">
                        Purpose
                      </label>
                      <select
                        value={reservedPurpose}
                        onChange={(e) => setReservedPurpose(e.target.value)}
                        className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm text-[#1F2533]"
                      >
                        {RESERVED_PURPOSES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-violet-800 mb-1">
                        Reserved Till (Optional)
                      </label>
                      <input
                        type="date"
                        value={reservedTill}
                        onChange={(e) => setReservedTill(e.target.value)}
                        className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm text-[#1F2533]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Issue Tags
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {issueCategories.map((cat) => {
                      const selected = issues.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleIssue(cat)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            selected
                              ? 'bg-[#F84464] border-[#F84464] text-white shadow-sm'
                              : 'bg-white border-slate-300 text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Notes
                </label>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Left mouse button unresponsive; static IP assignment required."
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3.5 py-2.5 text-sm text-[#1F2533] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Updated / Resolved By
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    placeholder="Person name"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. CSE"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                  />
                </div>
              </div>

              {isPcStation && onAssignToIt && (
                <div className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-3.5 space-y-2">
                  <div className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-[#F84464]" />
                    Escalate to IT Support (If unable to repair locally)
                  </div>
                  {itSupportList.length === 0 ? (
                    <p className="text-[11px] text-slate-500">
                      No IT Support emails added yet (Admin Panel → IT Support).
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedItEmail || itSupportList[0]?.email || ''}
                        onChange={(e) => setSelectedItEmail(e.target.value)}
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
                          const email = selectedItEmail || itSupportList[0]?.email || '';
                          const member = itSupportList.find((m) => m.email === email);
                          if (email) {
                            onAssignToIt({
                              pcId,
                              issues,
                              notes,
                              itMember: member || { email },
                            });
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                      >
                        <Wrench className="w-3.5 h-3.5 text-[#F84464]" />
                        Send Ticket to IT
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white shadow-sm flex items-center gap-2 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Save to Cloud
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
