import * as XLSX from 'xlsx';

export const STORAGE_KEY = 'lab-pc-tracker-v1';
export const DEFAULT_TOTAL_PCS = 90;

export const LAB_TYPES = {
  computer: {
    label: 'Computer / CSE Lab',
    unitLabel: 'PC',
    pluralLabel: 'PCs',
    categories: [
      'Mouse',
      'Keyboard',
      'IP missing',
      'Network',
      'Monitor',
      'Power',
      'Software',
      'Other',
    ],
  },
  ece: {
    label: 'Electronics / ECE Lab',
    unitLabel: 'Bench',
    pluralLabel: 'Benches',
    categories: [
      'CRO / DSO',
      'Function Generator',
      'DC Power Supply',
      'Multimeter',
      'Soldering',
      'Probes',
      'Breadboard',
      'Power',
      'Other',
    ],
  },
  mechanical: {
    label: 'Mechanical / Workshop',
    unitLabel: 'Machine',
    pluralLabel: 'Machines',
    categories: [
      'Calibration',
      'Motor / Belt',
      'Lubrication / Oil',
      'Alignment',
      'Safety Guard',
      'Electrical Fault',
      'Tooling',
      'Other',
    ],
  },
};

export const CATEGORIES = LAB_TYPES.computer.categories;

const buildFixtureGroup = (baseId, count, label, shortPrefix, type, categories) => {
  const entries = {};
  for (let i = 1; i <= count; i++) {
    const id = i === 1 ? baseId : `${baseId}_${i}`;
    entries[id] = {
      id,
      type,
      label: `${label} ${i}`,
      shortLabel: `${shortPrefix}${i}`,
      categories,
    };
  }
  return entries;
};

const PROJECTOR_CATS = ['Lamp / Dim', 'HDMI / VGA Cable', 'No Signal', 'Remote / Power', 'Focus / Alignment', 'Other'];
const SCREEN_CATS = ['Motor / Pull-down Jam', 'Torn / Dirty', 'Mounting', 'Remote / Switch', 'Other'];
const BOARD_CATS = ['Markers / Duster Missing', 'Surface Stain', 'Mounting', 'Other'];
const ALMIRAH_CATS = ['Lock / Key', 'Door / Hinge', 'Shelf Damage', 'Cleaning / Organization', 'Other'];
const GATE_CATS = ['Door / Lock', 'Biometric / Access', 'Blocked Path', 'Other'];

export const GRID_FIXTURES = {
  ...buildFixtureGroup('fx_projector', 4, 'Projector', 'PRJ', 'projector', PROJECTOR_CATS),
  ...buildFixtureGroup('fx_screen', 4, 'Projector Screen', 'SCN', 'screen', SCREEN_CATS),
  ...buildFixtureGroup('fx_whiteboard', 4, 'Whiteboard', 'BRD', 'whiteboard', BOARD_CATS),
  ...buildFixtureGroup('fx_almirah', 6, 'Almirah', 'ALM', 'almirah', ALMIRAH_CATS),
  ...buildFixtureGroup('fx_gate', 2, 'Entry Gate', 'GT', 'gate', GATE_CATS),
  ...buildFixtureGroup('fx_pc', 30, 'Computer / PC', 'PC', 'pc', LAB_TYPES.computer.categories),
};

export const FIXTURE_IDS = Object.keys(GRID_FIXTURES);

export const ECE_BENCH_EQUIPMENT = [
  { code: 'KPS', name: 'Klystron Power Supply', defaultQty: 1 },
  { code: 'GPS', name: 'Gunn Power Supply', defaultQty: 1 },
  { code: 'SS', name: 'Slotted Section', defaultQty: 1 },
  { code: 'VSWR', name: 'Voltage Standing Wave Ratio', defaultQty: 1 },
  { code: 'DFM', name: 'Digital Frequency Meter', defaultQty: 1 },
  { code: 'CRO', name: 'Cathode Ray Oscilloscope', defaultQty: 1 },
  { code: 'VNA', name: 'Vector Network Analyzer', defaultQty: 2 },
];

export function defaultBenchEquipment() {
  const map = {};
  for (const eq of ECE_BENCH_EQUIPMENT) {
    map[eq.code] = { qty: eq.defaultQty, status: 'ok', assetNo: '', serialNo: '', model: '' };
  }
  return map;
}

export const isFixtureId = (id) =>
  typeof id === 'string' && Object.hasOwn(GRID_FIXTURES, id);

export const stationName = (id, labType = 'computer') => {
  if (isFixtureId(id)) return GRID_FIXTURES[id].label;
  const prefix = LAB_TYPES[labType]?.unitLabel || 'PC';
  return `${prefix} ${String(id).padStart(2, '0')}`;
};

export const STATUS_LABELS = {
  ok: 'Healthy',
  open: 'Open',
  progress: 'In Progress',
  resolved: 'Resolved',
  reserved: 'Reserved',
};

export const STATUS_STYLES = {
  ok: {
    card: 'bg-white border-[#1EA83C] text-[#1EA83C] hover:bg-[#1EA83C] hover:text-white shadow-sm',
    badge: 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/40',
    dot: 'bg-[#1EA83C]',
    glow: '',
  },
  open: {
    card: 'bg-[#FFF0F3] border-[#F84464] text-[#D91B42] hover:bg-[#F84464] hover:text-white shadow-sm',
    badge: 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40',
    dot: 'bg-[#F84464] animate-pulse',
    glow: 'ring-1 ring-[#F84464]/25',
  },
  progress: {
    card: 'bg-amber-50 border-amber-500 text-amber-700 hover:bg-amber-500 hover:text-white shadow-sm',
    badge: 'bg-amber-50 text-amber-700 border-amber-400',
    dot: 'bg-amber-500',
    glow: 'ring-1 ring-amber-400/30',
  },
  resolved: {
    card: 'bg-sky-50 border-sky-500 text-sky-700 hover:bg-sky-500 hover:text-white shadow-sm',
    badge: 'bg-sky-50 text-sky-700 border-sky-400',
    dot: 'bg-sky-500',
    glow: 'ring-1 ring-sky-400/25',
  },
  reserved: {
    card: 'bg-violet-50 border-violet-600 text-violet-700 hover:bg-violet-600 hover:text-white shadow-sm',
    badge: 'bg-violet-50 text-violet-700 border-violet-400',
    dot: 'bg-violet-600',
    glow: 'ring-1 ring-violet-400/30',
  },
};

export const defaultLayout = (totalPcs = DEFAULT_TOTAL_PCS) => {
  const cols = totalPcs <= 20 ? Math.min(totalPcs, 5) : 10;
  const rows = Math.max(1, Math.ceil(totalPcs / cols));
  const seats = Array.from({ length: rows * cols }, (_, index) =>
    index < totalPcs ? index + 1 : null
  );
  return { rows, cols, seats };
};

export function validDimensions(rows, cols) {
  return (
    Number.isInteger(rows) &&
    rows >= 1 &&
    rows <= 30 &&
    Number.isInteger(cols) &&
    cols >= 1 &&
    cols <= 60
  );
}

export function validateRecords(data, totalPcs = DEFAULT_TOTAL_PCS) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid backup records');
  }
  for (const [id, entry] of Object.entries(data)) {
    const isValidPc = /^[1-9]\d*$/.test(id) && Number(id) <= totalPcs;
    if (
      (!isValidPc && !isFixtureId(id)) ||
      !entry ||
      !Object.hasOwn(STATUS_LABELS, entry.status) ||
      !Array.isArray(entry.issues) ||
      !entry.issues.every((issue) => typeof issue === 'string') ||
      typeof entry.notes !== 'string' ||
      entry.notes.length > 3000 ||
      typeof entry.updated !== 'string' ||
      Number.isNaN(Date.parse(entry.updated))
    ) {
      throw new Error('Invalid backup entry');
    }
  }
  return data;
}

export function decodeTrackerData(data, totalPcs = DEFAULT_TOTAL_PCS) {
  if (![2, 3].includes(data?.version)) {
    return {
      records: validateRecords(data || {}, totalPcs),
      layout: defaultLayout(totalPcs),
      legacy: true,
    };
  }
  const { rows, cols, seats } = data.layout || {};
  const nonNullSeats = Array.isArray(seats) ? seats.filter((n) => n !== null) : [];
  if (
    !validDimensions(rows, cols) ||
    !Array.isArray(seats) ||
    seats.length !== rows * cols ||
    seats.some(
      (n) =>
        n !== null &&
        !isFixtureId(n) &&
        (!Number.isInteger(n) || n < 1 || n > totalPcs)
    ) ||
    new Set(nonNullSeats).size !== nonNullSeats.length
  ) {
    throw new Error('Invalid layout');
  }
  return {
    records: validateRecords(data.records || {}, totalPcs),
    layout: { rows, cols, seats },
    legacy: false,
  };
}

export const pcName = (id) => `PC ${String(id).padStart(2, '0')}`;

export function downloadFile(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildCsv(records, totalPcs = DEFAULT_TOTAL_PCS) {
  const csvCell = (value) => {
    const text = String(value);
    return `"${/^\s*[=+@-]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };
  const lines = [['PC', 'Status', 'Issues', 'Notes', 'Updated']];
  for (let id = 1; id <= totalPcs; id++) {
    const entry = records[id];
    lines.push([
      pcName(id),
      STATUS_LABELS[entry?.status || 'ok'],
      entry?.issues.join(', ') || '',
      entry?.notes || '',
      entry?.updated || '',
    ]);
  }
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function getDefaultAcademicSession() {
  const now = new Date();
  const y = now.getFullYear();
  const startY = now.getMonth() >= 7 ? y : y - 1; // Aug (7) to Jul (6)
  return `${startY}-${String((startY + 1) % 100).padStart(2, '0')}`;
}

export function getAcademicSessionOptions() {
  const cur = new Date().getFullYear();
  const list = [];
  for (let y = cur - 3; y <= cur + 2; y++) {
    list.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  return list;
}

export function getYearOptions() {
  const cur = new Date().getFullYear();
  const list = [];
  for (let y = cur - 3; y <= cur + 2; y++) {
    list.push(String(y));
  }
  return list;
}

export function resolveDateFilterBounds(filter) {
  if (!filter || filter.mode === 'all') return null;
  if (filter.mode === 'session' && filter.session) {
    const startYear = Number(String(filter.session).split('-')[0]);
    if (Number.isInteger(startYear)) {
      const endYear = startYear + 1;
      return {
        startDate: `${startYear}-08-01`,
        endDate: `${endYear}-07-31`,
        label: `Session ${filter.session} (01 Aug ${startYear} – 31 Jul ${endYear})`,
      };
    }
  }
  if (filter.mode === 'year' && filter.year) {
    const y = Number(filter.year);
    if (Number.isInteger(y)) {
      return {
        startDate: `${y}-01-01`,
        endDate: `${y}-12-31`,
        label: `Year ${y} (01 Jan – 31 Dec)`,
      };
    }
  }
  if (filter.mode === 'range' && (filter.fromDate || filter.toDate)) {
    return {
      startDate: filter.fromDate || '',
      endDate: filter.toDate || '',
      label: `Date: ${filter.fromDate || 'Start'} to ${filter.toDate || 'End'}`,
    };
  }
  return null;
}

export function matchesDateFilter(dateVal, bounds) {
  if (!bounds) return true;
  if (!dateVal) return false;
  const raw = String(dateVal).trim();
  let isoDate = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    isoDate = raw;
  } else {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return false;
    isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  if (bounds.startDate && isoDate < bounds.startDate) return false;
  if (bounds.endDate && isoDate > bounds.endDate) return false;
  return true;
}

export function buildMaintenanceLogCsv(historyMap = {}, totalPcs = DEFAULT_TOTAL_PCS, dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const csvCell = (value) => {
    const text = String(value ?? '');
    return `"${/^\s*[=+@-]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };

  const allEntries = [];
  for (let id = 1; id <= totalPcs; id++) {
    const logs = Array.isArray(historyMap[id]) ? historyMap[id] : [];
    for (const log of logs) {
      if (matchesDateFilter(log.timestamp, bounds)) {
        allEntries.push({ pcId: id, ...log });
      }
    }
  }
  for (const fxId of FIXTURE_IDS) {
    const logs = Array.isArray(historyMap[fxId]) ? historyMap[fxId] : [];
    for (const log of logs) {
      if (matchesDateFilter(log.timestamp, bounds)) {
        allEntries.push({ pcId: fxId, ...log });
      }
    }
  }

  // Sort chronologically from start (oldest) to end (latest)
  allEntries.sort((a, b) => Date.parse(a.timestamp || 0) - Date.parse(b.timestamp || 0));

  if (allEntries.length === 0) return null;

  const lines = [['Date & Time', 'PC / Fixture', 'Status', 'Issues', 'Notes', 'Person Name', 'Department']];
  for (const item of allEntries) {
    lines.push([
      item.timestamp ? new Date(item.timestamp).toLocaleString() : '',
      isFixtureId(item.pcId) ? GRID_FIXTURES[item.pcId].label : pcName(item.pcId),
      STATUS_LABELS[item.status] || item.status || '',
      Array.isArray(item.issues) ? item.issues.join(', ') : '',
      item.notes || '',
      item.personName || item.by || '',
      item.department || '',
    ]);
  }
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function buildReservedLogCsv(reservedHistoryMap = {}, totalPcs = DEFAULT_TOTAL_PCS, labType = 'computer', dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const csvCell = (value) => {
    const text = String(value ?? '');
    return `"${/^\s*[=+@-]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };

  const allEntries = [];
  for (let id = 1; id <= totalPcs; id++) {
    const logs = Array.isArray(reservedHistoryMap[id]) ? reservedHistoryMap[id] : [];
    for (const log of logs) {
      if (matchesDateFilter(log.timestamp, bounds)) {
        allEntries.push({ pcId: id, ...log });
      }
    }
  }

  allEntries.sort((a, b) => Date.parse(a.timestamp || 0) - Date.parse(b.timestamp || 0));
  if (allEntries.length === 0) return null;

  const lines = [
    ['Date & Time', LAB_TYPES[labType]?.unitLabel || 'PC', 'Action', 'Reserved For', 'Purpose', 'Reserved Till', 'Notes', 'Person Name', 'Department'],
  ];
  for (const item of allEntries) {
    lines.push([
      item.timestamp ? new Date(item.timestamp).toLocaleString() : '',
      stationName(item.pcId, labType),
      item.action || 'Reserved',
      item.reservedFor || '',
      item.reservedPurpose || '',
      item.reservedTill || '',
      item.notes || '',
      item.personName || item.by || '',
      item.department || '',
    ]);
  }
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function buildAssetTemplateCsv(totalPcs = DEFAULT_TOTAL_PCS, labType = 'computer') {
  if (labType === 'ece') {
    const lines = [
      [
        'Bench',
        'Instrument_Code',
        'Instrument_Name',
        'Qty',
        'Status',
        'Asset_No',
        'Serial_No',
        'Model_Make',
        'Unit_Price',
        'Bench_Asset_Code',
        'Purchase_Date',
        'Bill_No',
        'Bill_URL',
        'Vendor',
        'AMC_Expiry',
        'AMC_Vendor',
        'Next_Calibration_Due',
        'SOP_URL',
      ],
      ['Bench 01', 'KPS', 'Klystron Power Supply', '1', 'OK', 'LNMIIT-ECE-B01-KPS', 'SN-KPS-001', 'Scientech ST4261', '12000', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Scientech', '2027-07-15', 'Scientech Care', '2027-06-30', ''],
      ['Bench 01', 'GPS', 'Gunn Power Supply', '1', 'OK', 'LNMIIT-ECE-B01-GPS', 'SN-GPS-001', 'Scientech ST4262', '11500', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Scientech', '2027-07-15', 'Scientech Care', '2027-06-30', ''],
      ['Bench 01', 'SS', 'Slotted Section', '1', 'OK', 'LNMIIT-ECE-B01-SS', 'SN-SS-001', 'X-Band Waveguide', '8500', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Scientech', '2027-07-15', 'Scientech Care', '2027-06-30', ''],
      ['Bench 01', 'VSWR', 'Voltage Standing Wave Ratio', '1', 'OK', 'LNMIIT-ECE-B01-VSWR', 'SN-VSWR-001', 'Scientech VSWR-10', '9000', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Scientech', '2027-07-15', 'Scientech Care', '2027-06-30', ''],
      ['Bench 01', 'DFM', 'Digital Frequency Meter', '1', 'OK', 'LNMIIT-ECE-B01-DFM', 'SN-DFM-001', 'X-Band DFM', '14000', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Scientech', '2027-07-15', 'Scientech Care', '2027-06-30', ''],
      ['Bench 01', 'CRO', 'Cathode Ray Oscilloscope', '1', 'OK', 'LNMIIT-ECE-B01-CRO', 'SN-CRO-001', 'Tektronix TBS1052B', '28000', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Tektronix', '2027-07-15', 'Tektronix Support', '2027-06-30', ''],
      ['Bench 01', 'VNA', 'Vector Network Analyzer', '2', 'OK', 'LNMIIT-ECE-B01-VNA1, VNA2', 'SN-VNA-001, 002', 'Keysight E5061B', '185000', 'LNMIIT-ECE-B01', '2025-07-15', 'INV-ECE-01', '', 'Keysight', '2027-07-15', 'Keysight Care', '2027-06-30', ''],
    ];
    return '\uFEFF' + lines.map((l) => l.map((v) => `"${v}"`).join(',')).join('\r\n');
  }
  const lines = [
    [
      'Updated',
      'PC Name',
      'Asset Code',
      'Model',
      'System Serial',
      'Processor',
      'Monitor',
      'Monitor Serial',
      'IP',
      'MAC',
      'Total RAM GB',
      'RAM Details',
      'Storage',
      'Graphics',
      'Bill / Invoice Copy URL (Google Drive)',
    ],
    [
      '1/1/2027',
      'CP-LAB1-PC01',
      'LNMIIT-CSE-001',
      'HP ProDesk 400 G2 MT',
      'INA515TBV6',
      'Intel(R) Core(TM) i7-4790 CPU @ 3.60GHz',
      'HP V193',
      '3CQ5072QWG',
      '172.22.12.101',
      '34:64:A9:1F:83:01',
      '8',
      'DIMM3: 8GB Hynix/Hyundai 1600 SN 68141494',
      'ST500DM002-1BD142 466GB | Samsung SSD 870 EVO 500GB',
      'Intel(R) HD Graphics 4600 | NVIDIA GeForce GTX 750',
      '',
    ],
    [
      '1/1/2027',
      'CP-LAB1-PC02',
      'LNMIIT-CSE-002',
      'HP ProDesk 400 G2 MT',
      'INA515TBV7',
      'Intel(R) Core(TM) i7-4790 CPU @ 3.60GHz',
      'HP V193',
      '3CQ5072QWH',
      '172.22.12.102',
      '34:64:A9:1F:83:02',
      '8',
      'DIMM3: 8GB Hynix/Hyundai 1600',
      'Samsung SSD 870 EVO 500GB',
      'Intel(R) HD Graphics 4600',
      '',
    ],
  ];
  return '\uFEFF' + lines.map((l) => l.map((v) => `"${v}"`).join(',')).join('\r\n');
}

export function buildAssetsExportCsv(assetsMap = {}, totalPcs = DEFAULT_TOTAL_PCS, labType = 'computer') {
  const csvCell = (value) => {
    const text = String(value ?? '');
    return `"${/^\s*[=+@-]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };
  if (labType === 'ece') {
    const lines = [
      [
        'Bench',
        'Instrument_Code',
        'Instrument_Name',
        'Qty',
        'Status',
        'Asset_No',
        'Serial_No',
        'Model_Make',
        'Unit_Price',
        'Bench_Asset_Code',
        'Purchase_Date',
        'Bill_No',
        'Vendor',
        'Next_Calibration_Due',
        'SOP_URL',
      ],
    ];
    for (let id = 1; id <= totalPcs; id++) {
      const a = assetsMap[id] || {};
      const benchItems = a.benchItems || defaultBenchEquipment();
      for (const eq of ECE_BENCH_EQUIPMENT) {
        const slot = benchItems[eq.code] || { qty: eq.defaultQty, status: 'ok' };
        lines.push([
          stationName(id, labType),
          eq.code,
          eq.name,
          slot.qty ?? eq.defaultQty,
          slot.status === 'faulty' ? 'Faulty' : 'OK',
          slot.assetNo || '',
          slot.serialNo || '',
          slot.model || '',
          slot.unitPrice ?? '',
          a.assetCode || '',
          a.purchaseDate || '',
          a.billNo || '',
          a.vendor || '',
          a.nextCalibrationDate || '',
          a.sopUrl || '',
        ]);
      }
    }
    return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
  }
  const lines = [
    [
      'Updated',
      'PC Name',
      'Asset Code',
      'Model',
      'System Serial',
      'Processor',
      'Monitor',
      'Monitor Serial',
      'IP',
      'MAC',
      'Total RAM GB',
      'RAM Details',
      'Storage',
      'Graphics',
      'Bill / Invoice Copy URL (Google Drive)',
    ],
  ];
  for (let id = 1; id <= totalPcs; id++) {
    const a = assetsMap[id] || {};
    lines.push([
      a.sheetUpdatedAt || '',
      a.pcName || stationName(id, labType),
      a.assetCode || '',
      a.cpuModel || '',
      a.cpuSerialNo || a.serialNo || '',
      a.processor || '',
      a.tftModel || '',
      a.tftSerialNo || '',
      a.ip || '',
      a.mac || '',
      a.ramGb || '',
      a.ramDetails || '',
      a.storage || '',
      a.graphics || '',
      a.billUrl || '',
    ]);
  }
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function parseAssetExcel(
  arrayBuffer,
  totalPcs = DEFAULT_TOTAL_PCS,
  labType = 'computer',
  existingAssets = {}
) {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  if (!firstSheet) throw new Error('Empty workbook');
  const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('No rows found in Excel');
  }

  const normalizeKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const nextAssets = {};
  let matchedCount = 0;

  if (labType === 'ece') {
    const matchedBenches = new Set();
    for (const row of rows) {
      const mapped = {};
      for (const [k, v] of Object.entries(row)) {
        mapped[normalizeKey(k)] = String(v ?? '').trim();
      }
      const rawBench = mapped.bench || mapped.benchno || mapped.pc || mapped.id || '';
      const benchMatch = rawBench.match(/\d+/);
      if (!benchMatch) continue;
      const benchId = Number(benchMatch[0]);
      if (!Number.isInteger(benchId) || benchId < 1 || benchId > totalPcs) continue;

      const rawCode = (mapped.instrumentcode || mapped.code || '').toUpperCase();
      const rawName = (mapped.instrumentname || mapped.instrument || '').toLowerCase();
      const eq =
        ECE_BENCH_EQUIPMENT.find((e) => e.code === rawCode) ||
        ECE_BENCH_EQUIPMENT.find((e) => e.name.toLowerCase() === rawName);
      if (!eq) continue;

      if (!nextAssets[benchId]) {
        const prev = existingAssets[benchId] || {};
        nextAssets[benchId] = {
          ...prev,
          benchItems: {
            ...defaultBenchEquipment(),
            ...(prev.benchItems || {}),
          },
        };
      }

      const qtyVal = mapped.qty !== '' ? Math.max(0, Number(mapped.qty) || 0) : eq.defaultQty;
      const statusVal = (mapped.status || '').toLowerCase() === 'faulty' ? 'faulty' : 'ok';
      const rawUnitPrice = Math.max(
        0,
        parseFloat(mapped.unitprice || mapped.price || mapped.cost || '0') || 0
      );
      nextAssets[benchId].benchItems[eq.code] = {
        qty: qtyVal,
        status: statusVal,
        assetNo: mapped.assetno || mapped.assetcode || mapped.asset || '',
        serialNo: mapped.serialno || mapped.serialnumber || mapped.sn || '',
        model: mapped.modelmake || mapped.model || mapped.make || '',
        unitPrice: rawUnitPrice,
      };

      if (mapped.benchassetcode) nextAssets[benchId].assetCode = mapped.benchassetcode;
      if (mapped.purchasedate || mapped.date) {
        nextAssets[benchId].purchaseDate = mapped.purchasedate || mapped.date;
      }
      if (mapped.billno || mapped.bill || mapped.invoiceno) {
        nextAssets[benchId].billNo = mapped.billno || mapped.bill || mapped.invoiceno;
      }
      if (mapped.billurl || mapped.billlink || mapped.invoicelink || mapped.drivelink) {
        nextAssets[benchId].billUrl = safeHttpUrl(
          mapped.billurl || mapped.billlink || mapped.invoicelink || mapped.drivelink
        );
      }
      if (mapped.vendor || mapped.supplier) {
        nextAssets[benchId].vendor = mapped.vendor || mapped.supplier;
      }
      if (mapped.amcexpiry || mapped.amcexpirydate || mapped.warrantyexpiry) {
        nextAssets[benchId].amcExpiryDate =
          mapped.amcexpiry || mapped.amcexpirydate || mapped.warrantyexpiry;
      }
      if (mapped.amcvendor || mapped.amccontact) {
        nextAssets[benchId].amcVendor = mapped.amcvendor || mapped.amccontact;
      }
      if (mapped.nextcalibrationdue) nextAssets[benchId].nextCalibrationDate = mapped.nextcalibrationdue;
      if (mapped.sopurl) nextAssets[benchId].sopUrl = mapped.sopurl;
      matchedBenches.add(benchId);
    }

    if (matchedBenches.size === 0) {
      throw new Error('No valid ECE Bench rows found (need Bench & Instrument_Code columns)');
    }
    return { assets: nextAssets, count: matchedBenches.size };
  }

  return parsePcRowsToAssets(rows, totalPcs, existingAssets);
}

export function extractPcNumber(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  const pcMatch = s.match(/pc\s*[-_#]?\s*(\d+)/i);
  if (pcMatch) return Number(pcMatch[1]);
  const endMatch = s.match(/(\d+)\s*$/);
  if (endMatch) return Number(endMatch[1]);
  const anyMatch = s.match(/(\d+)/);
  return anyMatch ? Number(anyMatch[1]) : null;
}

export function parsePcRowsToAssets(
  rows = [],
  totalPcs = DEFAULT_TOTAL_PCS,
  existingAssets = {}
) {
  const normalizeKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const nextAssets = {};
  let matchedCount = 0;

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const mapped = {};
    for (const [k, v] of Object.entries(row)) {
      mapped[normalizeKey(k)] = String(v ?? '').trim();
    }

    const rawPc =
      mapped.pcname ||
      mapped.pc ||
      mapped.pcno ||
      mapped.pcnumber ||
      mapped.computer ||
      mapped.hostname ||
      mapped.id ||
      '';
    const pcId = extractPcNumber(rawPc);
    if (!Number.isInteger(pcId) || pcId < 1 || pcId > totalPcs) continue;

    const prev = existingAssets[pcId] || {};
    const pcNameVal = mapped.pcname || rawPc || prev.pcName || '';
    const sheetUpdatedAt = mapped.updated || mapped.lastupdated || prev.sheetUpdatedAt || '';
    const ip = mapped.ipaddress || mapped.ip || prev.ip || '';
    const mac = mapped.mac || mapped.macaddress || prev.mac || '';
    const os = mapped.os || mapped.operatingsystem || prev.os || '';
    const assetCode =
      mapped.assetcode || mapped.asset || mapped.assetid || prev.assetCode || '';
    const cpuModel =
      mapped.model || mapped.cpumodel || mapped.systemmodel || prev.cpuModel || '';
    const cpuSerialNo =
      mapped.systemserial ||
      mapped.cpuserialno ||
      mapped.cpuserial ||
      mapped.serialno ||
      mapped.serialnumber ||
      mapped.serial ||
      mapped.sn ||
      prev.cpuSerialNo ||
      '';
    const processor = mapped.processor || mapped.cpu || prev.processor || '';
    const tftModel =
      mapped.monitor || mapped.tftmodel || mapped.monitormodel || mapped.tft || prev.tftModel || '';
    const tftSerialNo =
      mapped.monitorserial ||
      mapped.tftserialno ||
      mapped.tftserial ||
      mapped.monitorserialno ||
      prev.tftSerialNo ||
      '';
    const ramGb = mapped.totalramgb || mapped.ramgb || mapped.ram || prev.ramGb || '';
    const ramDetails = mapped.ramdetails || prev.ramDetails || '';
    const storage = mapped.storage || mapped.disk || mapped.hdd || mapped.ssd || prev.storage || '';
    const graphics = mapped.graphics || mapped.gpu || prev.graphics || '';
    const rawBillUrl =
      mapped.billinvoicecopyurlgoogledrive ||
      mapped.billurl ||
      mapped.billlink ||
      mapped.invoicelink ||
      mapped.drivelink ||
      '';
    const billUrl = safeHttpUrl(rawBillUrl) || prev.billUrl || '';
    const sopUrl = safeHttpUrl(mapped.sopurl || mapped.sop || '') || prev.sopUrl || '';

    nextAssets[pcId] = {
      ...prev,
      sheetUpdatedAt,
      pcName: pcNameVal,
      ip,
      mac,
      os,
      assetCode,
      cpuModel,
      cpuSerialNo,
      processor,
      tftModel,
      tftSerialNo,
      ramGb,
      ramDetails,
      storage,
      graphics,
      billUrl,
      sopUrl,
    };
    matchedCount++;
  }

  if (matchedCount === 0) {
    throw new Error('No valid PC rows found (need a PC Name or PC column like CP-LAB1-PC66 or PC 01)');
  }
  return { assets: nextAssets, count: matchedCount };
}

export function parseGoogleSheetPayload(
  rawText,
  totalPcs = DEFAULT_TOTAL_PCS,
  existingAssets = {}
) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('Empty response from Google Sheet');

  // 1. Try JSON (from Google Apps Script doGet returning JSON array or { data: [...] } / { rows: [...] })
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.data)
        ? parsed.data
        : Array.isArray(parsed?.rows)
        ? parsed.rows
        : Array.isArray(parsed?.items)
        ? parsed.items
        : null;
      if (arr) {
        if (arr.length > 0 && Array.isArray(arr[0])) {
          // 2D array with header row
          const headers = arr[0].map((h) => String(h ?? '').trim());
          const objects = arr.slice(1).map((r) => {
            const obj = {};
            headers.forEach((h, i) => {
              obj[h] = r[i] ?? '';
            });
            return obj;
          });
          return parsePcRowsToAssets(objects, totalPcs, existingAssets);
        }
        return parsePcRowsToAssets(arr, totalPcs, existingAssets);
      }
    } catch {
      // Fall through to CSV parsing
    }
  }

  // 2. Reject HTML error/login pages with a clear, actionable message
  if (trimmed.startsWith('<') || /<!doctype\s+html|<html/i.test(trimmed.slice(0, 300))) {
    if (/accounts\.google\.com|ServiceLogin|Sign in/i.test(trimmed)) {
      throw new Error(
        'Google returned a Sign-In page. Set Web App "Who has access" to "Anyone" (or use a Google Sheet shared as "Anyone with link -> Viewer").'
      );
    }
    throw new Error(
      'Your Apps Script URL returned an HTML page instead of JSON/CSV. Either add a doGet() function returning JSON/CSV in Apps Script, or paste your direct Google Sheet URL (docs.google.com/spreadsheets/d/...).'
    );
  }

  // 3. Parse as CSV
  const wb = XLSX.read(trimmed, { type: 'string' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw new Error('Could not parse Sheet CSV');
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return parsePcRowsToAssets(rows, totalPcs, existingAssets);
}

export const INVENTORY_CATEGORIES = [
  'Microcontrollers',
  'Sensors',
  'Actuators',
  'ECE Components & ICs',
  'Mechanical Tools & Consumables',
  'Networking',
  'Cables & Tools',
  'Other',
];

export const ITEM_TYPES = ['Non-Consumable', 'Consumable'];

export function computeItemPricing(item) {
  const qty = Number(item?.totalQty) || 0;
  const hasTotalPrice = item?.totalPrice !== undefined && item?.totalPrice !== '' && Number(item.totalPrice) > 0;
  const grandTotal = hasTotalPrice
    ? Math.max(0, Number(item.totalPrice) || 0)
    : Math.max(0, qty * (Number(item?.unitPrice) || 0));
  const unitPrice = qty > 0 ? grandTotal / qty : Math.max(0, Number(item?.unitPrice) || 0);
  return { unitPrice, gstPercent: 0, baseTotal: grandTotal, gstAmount: 0, grandTotal };
}

export function safeHttpUrl(url) {
  const str = String(url || '').trim();
  if (!str) return '';
  if (/^https?:\/\//i.test(str)) return str;
  return '';
}

export function buildInventoryTemplateCsv() {
  const lines = [
    ['Name', 'Item_Type', 'Category', 'Total_Qty', 'Damaged_Qty', 'Location', 'Purchase_Date', 'Bill_No', 'Bill_URL', 'Vendor', 'Total_Price', 'AMC_Expiry', 'Allow_Issue'],
    ['ESP32 DevKit V1', 'Non-Consumable', 'Microcontrollers', '25', '1', 'Rack A · Box 1', '2026-10-15', 'INV-2026-101', '', 'Robu.in', '10500', '2028-10-15', 'Yes'],
    ['Jumper Wires (M-M 40pcs)', 'Consumable', 'Cables & Tools', '50', '0', 'Rack B · Drawer 2', '2026-11-02', 'INV-2026-145', '', 'ElectronicsComp', '4250', '', 'Yes'],
    ['HC-SR04 Ultrasonic Sensor', 'Non-Consumable', 'Sensors', '40', '2', 'Rack B · Box 4', '2026-11-10', 'INV-2026-160', '', 'Robu.in', '3800', '', 'No'],
  ];
  return '\uFEFF' + lines.map((l) => l.map((v) => `"${v}"`).join(',')).join('\r\n');
}

export function parseInventoryExcel(arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  if (!firstSheet) throw new Error('Empty workbook');
  const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('No rows found in Excel');
  }

  const normalizeKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const items = [];
  const now = new Date().toISOString();

  for (const row of rows) {
    const mapped = {};
    for (const [k, v] of Object.entries(row)) {
      mapped[normalizeKey(k)] = String(v ?? '').trim();
    }
    const name = mapped.name || mapped.component || mapped.item || mapped.itemname || '';
    if (!name) continue;
    const rawType = (mapped.itemtype || mapped.type || '').toLowerCase();
    const itemType = rawType.includes('consumable') && !rawType.includes('non')
      ? 'Consumable'
      : 'Non-Consumable';
    const rawCategory = mapped.category || 'Other';
    const category =
      INVENTORY_CATEGORIES.find((c) => c.toLowerCase() === rawCategory.toLowerCase()) || 'Other';
    const totalQty = Math.max(0, parseInt(mapped.totalqty || mapped.qty || mapped.quantity || '0', 10) || 0);
    const damagedQty = Math.max(0, parseInt(mapped.damagedqty || mapped.damaged || '0', 10) || 0);
    const location = mapped.location || mapped.rack || mapped.box || '';
    const purchaseDate = mapped.purchasedate || mapped.date || '';
    const billNo = mapped.billno || mapped.invoiceno || mapped.bill || mapped.invoice || '';
    const billUrl = safeHttpUrl(mapped.billurl || mapped.billlink || mapped.invoicelink || mapped.drivelink || '');
    const vendor = mapped.vendor || mapped.supplier || '';
    const rawTotalPrice = Math.max(
      0,
      parseFloat(mapped.totalprice || mapped.total || mapped.amount || mapped.cost || '0') || 0
    );
    const fallbackUnit = Math.max(0, parseFloat(mapped.unitprice || mapped.price || mapped.rate || '0') || 0);
    const totalPrice = rawTotalPrice > 0 ? rawTotalPrice : totalQty * fallbackUnit;
    const unitPrice = totalQty > 0 ? totalPrice / totalQty : fallbackUnit;
    const rawAllow = (mapped.allowissue || mapped.issuable || mapped.allowrequest || '').toLowerCase();
    const allowIssue = rawAllow === 'yes' || rawAllow === 'true' || rawAllow === '1';
    const amcExpiryDate = mapped.amcexpiry || mapped.amcexpirydate || mapped.warrantyexpiry || '';

    items.push({
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      itemType,
      category,
      totalQty,
      damagedQty: Math.min(damagedQty, totalQty),
      location,
      purchaseDate,
      billNo,
      billUrl,
      vendor,
      totalPrice,
      unitPrice,
      amcExpiryDate,
      allowIssue,
      updatedAt: now,
    });
  }

  if (items.length === 0) {
    throw new Error('No valid component rows found (need a Name column)');
  }
  return items;
}

export function buildInventoryStockCsv(inventory = [], issuedMap = {}, dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const filtered = bounds
    ? inventory.filter((item) => matchesDateFilter(item.purchaseDate || item.updatedAt, bounds))
    : inventory;
  if (!filtered.length) return null;
  const csvCell = (value) => {
    const text = String(value ?? '');
    return `"${/^\s*[=+@-]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };
  const lines = [
    [
      'Component Name',
      'Item Type',
      'Category',
      'Rack / Location',
      'Purchase Date',
      'Bill / Invoice No',
      'Vendor',
      'Total Qty',
      'Available Qty',
      'Issued Qty',
      'Damaged Qty',
      'Unit Price (INR)',
      'Total Price (INR)',
      'Last Updated',
    ],
  ];
  for (const item of filtered) {
    const total = Number(item.totalQty) || 0;
    const damaged = Number(item.damagedQty) || 0;
    const issued = issuedMap[item.id] || 0;
    const avail = Math.max(0, total - damaged - issued);
    const { unitPrice, grandTotal } = computeItemPricing(item);
    lines.push([
      item.name || '',
      item.itemType || 'Non-Consumable',
      item.category || '',
      item.location || '',
      item.purchaseDate || '',
      item.billNo || '',
      item.vendor || '',
      total,
      avail,
      issued,
      damaged,
      unitPrice.toFixed(2),
      grandTotal.toFixed(2),
      item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '',
    ]);
  }
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function maskPhoneNumber(phone, showFull = false) {
  const str = String(phone || '').trim();
  if (!str) return '';
  if (showFull) return str;
  let digitsToMask = 5;
  const chars = str.split('');
  for (let i = chars.length - 1; i >= 0 && digitsToMask > 0; i--) {
    if (/\d/.test(chars[i])) {
      chars[i] = 'x';
      digitsToMask--;
    }
  }
  return chars.join('');
}

export function buildInventoryLoansCsv(loans = [], showFullPhone = false, dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const filtered = bounds
    ? loans.filter((loan) => matchesDateFilter(loan.issuedAt, bounds))
    : loans;
  if (!filtered.length) return null;
  const csvCell = (value) => {
    const text = String(value ?? '');
    return `"${/^\s*[=+@-]/.test(text) ? "'" : ''}${text.replaceAll('"', '""')}"`;
  };
  const lines = [
    ['Component', 'Qty', 'Borrower Name', 'Roll No', 'Phone', 'Email', 'Purpose', 'Status', 'Issued At', 'Due Date', 'Returned At', 'Issued By'],
  ];
  for (const loan of filtered) {
    lines.push([
      loan.itemName || '',
      loan.qty ?? 1,
      loan.borrowerName || '',
      loan.rollNo || '',
      maskPhoneNumber(loan.phone, showFullPhone),
      loan.email || '',
      loan.purpose || '',
      loan.status || '',
      loan.issuedAt ? new Date(loan.issuedAt).toLocaleString() : '',
      loan.dueDate || '',
      loan.returnedAt ? new Date(loan.returnedAt).toLocaleString() : '',
      loan.issuedBy || '',
    ]);
  }
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function downloadCompleteLabWorkbook(lab, records = {}, totalPcs = DEFAULT_TOTAL_PCS, labType = 'computer', showFullPhone = false, dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const wb = XLSX.utils.book_new();
  const unitLabel = LAB_TYPES[labType]?.unitLabel || 'PC';
  const historyMap = lab?.history || {};
  const reservedHistoryMap = lab?.reservedHistory || {};
  const assetsMap = lab?.assets || {};
  const inventory = Array.isArray(lab?.inventory) ? lab.inventory : [];
  const loans = Array.isArray(lab?.inventoryLoans) ? lab.inventoryLoans : [];

  // 1. Lab Summary Sheet
  const counts = { ok: 0, open: 0, progress: 0, resolved: 0, reserved: 0 };
  for (let id = 1; id <= totalPcs; id++) {
    const st = records[id]?.status || 'ok';
    counts[st] = (counts[st] || 0) + 1;
  }
  const summaryRows = [
    ['LNMIIT Central Lab Portal - COMPLETE REPORT'],
    ['Generated On', new Date().toLocaleString()],
    ['Lab Name', lab?.name || ''],
    ['Department', lab?.department || ''],
    ['Lab Type', LAB_TYPES[labType]?.label || labType],
    ['Location', lab?.location || ''],
    ['In-Charge Name', lab?.ownerName || ''],
    ['In-Charge Phone', lab?.ownerPhone || ''],
    ['In-Charge Email', lab?.ownerEmail || ''],
    [],
    ['Metric', 'Count'],
    [`Total ${LAB_TYPES[labType]?.pluralLabel || 'Units'}`, totalPcs],
    ['Healthy', counts.ok],
    ['Open Issues', counts.open],
    ['In Progress', counts.progress],
    ['Resolved', counts.resolved],
    ['Reserved', counts.reserved],
    ['IoT Component Types', inventory.length],
    ['Active IoT Loans', loans.filter((l) => l.status === 'issued').length],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Lab Summary');

  // 2. Current Status Sheet
  const statusRows = [
    [unitLabel, 'Status', 'Issues', 'Notes', 'Reserved For', 'Reserved Purpose', 'Reserved Till', 'Last Updated'],
  ];
  for (let id = 1; id <= totalPcs; id++) {
    const e = records[id];
    statusRows.push([
      stationName(id, labType),
      STATUS_LABELS[e?.status || 'ok'],
      Array.isArray(e?.issues) ? e.issues.join(', ') : '',
      e?.notes || '',
      e?.reservedFor || '',
      e?.reservedPurpose || '',
      e?.reservedTill || '',
      e?.updated ? new Date(e.updated).toLocaleString() : '',
    ]);
  }
  for (const fxId of FIXTURE_IDS) {
    const e = records[fxId];
    statusRows.push([
      GRID_FIXTURES[fxId].label,
      STATUS_LABELS[e?.status || 'ok'],
      Array.isArray(e?.issues) ? e.issues.join(', ') : '',
      e?.notes || '',
      e?.reservedFor || '',
      e?.reservedPurpose || '',
      e?.reservedTill || '',
      e?.updated ? new Date(e.updated).toLocaleString() : '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(statusRows), 'Current Status');

  // 3. Maintenance Log Sheet
  const maintEntries = [];
  for (let id = 1; id <= totalPcs; id++) {
    for (const log of Array.isArray(historyMap[id]) ? historyMap[id] : []) {
      if (matchesDateFilter(log.timestamp, bounds)) maintEntries.push({ pcId: id, ...log });
    }
  }
  for (const fxId of FIXTURE_IDS) {
    for (const log of Array.isArray(historyMap[fxId]) ? historyMap[fxId] : []) {
      if (matchesDateFilter(log.timestamp, bounds)) maintEntries.push({ pcId: fxId, ...log });
    }
  }
  maintEntries.sort((a, b) => Date.parse(a.timestamp || 0) - Date.parse(b.timestamp || 0));
  const maintRows = [['Date & Time', `${unitLabel} / Fixture`, 'Status', 'Issues', 'Notes', 'Person Name', 'Department']];
  for (const item of maintEntries) {
    maintRows.push([
      item.timestamp ? new Date(item.timestamp).toLocaleString() : '',
      stationName(item.pcId, labType),
      STATUS_LABELS[item.status] || item.status || '',
      Array.isArray(item.issues) ? item.issues.join(', ') : '',
      item.notes || '',
      item.personName || item.by || '',
      item.department || '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(maintRows), 'Maintenance Log');

  // 4. Reserved Log Sheet
  const resEntries = [];
  for (let id = 1; id <= totalPcs; id++) {
    for (const log of Array.isArray(reservedHistoryMap[id]) ? reservedHistoryMap[id] : []) {
      if (matchesDateFilter(log.timestamp, bounds)) resEntries.push({ pcId: id, ...log });
    }
  }
  resEntries.sort((a, b) => Date.parse(a.timestamp || 0) - Date.parse(b.timestamp || 0));
  const resRows = [['Date & Time', unitLabel, 'Action', 'Reserved For', 'Purpose', 'Reserved Till', 'Notes', 'Person Name', 'Department']];
  for (const item of resEntries) {
    resRows.push([
      item.timestamp ? new Date(item.timestamp).toLocaleString() : '',
      stationName(item.pcId, labType),
      item.action || 'Reserved',
      item.reservedFor || '',
      item.reservedPurpose || '',
      item.reservedTill || '',
      item.notes || '',
      item.personName || item.by || '',
      item.department || '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resRows), 'Reserved Log');

  // 5. Configuration Sheet
  const configRows = [
    [unitLabel, 'IP_Address', 'OS', 'Asset_Code', 'CPU_Model', 'CPU_Serial_No', 'TFT_Model', 'TFT_Serial_No', 'Next_Calibration_Due', 'SOP_URL'],
  ];
  for (let id = 1; id <= totalPcs; id++) {
    const a = assetsMap[id] || {};
    configRows.push([
      stationName(id, labType),
      a.ip || '',
      a.os || '',
      a.assetCode || '',
      a.cpuModel || '',
      a.cpuSerialNo || a.serialNo || '',
      a.tftModel || '',
      a.tftSerialNo || '',
      a.nextCalibrationDate || '',
      a.sopUrl || '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(configRows), 'Configuration');

  if (labType === 'ece') {
    const benchRows = [
      ['Bench', 'Code', 'Instrument', 'Qty', 'Status', 'Asset_No', 'Serial_No', 'Model_Make'],
    ];
    for (let id = 1; id <= totalPcs; id++) {
      const benchItems = assetsMap[id]?.benchItems || defaultBenchEquipment();
      for (const eq of ECE_BENCH_EQUIPMENT) {
        const slot = benchItems[eq.code] || { qty: eq.defaultQty, status: 'ok' };
        benchRows.push([
          stationName(id, labType),
          eq.code,
          eq.name,
          slot.qty ?? eq.defaultQty,
          slot.status === 'faulty' ? 'Faulty' : 'OK',
          slot.assetNo || '',
          slot.serialNo || '',
          slot.model || '',
        ]);
      }
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(benchRows), 'ECE Bench Equipment');
  }

  // 6. IoT Stock Sheet
  const issuedMap = {};
  for (const loan of loans) {
    if (loan.status === 'issued') {
      issuedMap[loan.itemId] = (issuedMap[loan.itemId] || 0) + (Number(loan.qty) || 1);
    }
  }
  const stockRows = [
    [
      'Component Name',
      'Item Type',
      'Category',
      'Rack / Location',
      'Purchase Date',
      'Bill / Invoice No',
      'Vendor',
      'Total Qty',
      'Available Qty',
      'Issued Qty',
      'Damaged Qty',
      'Unit Price (INR)',
      'Total Price (INR)',
      'Last Updated',
    ],
  ];
  const filteredInv = bounds
    ? inventory.filter((item) => matchesDateFilter(item.purchaseDate || item.updatedAt, bounds))
    : inventory;
  for (const item of filteredInv) {
    const total = Number(item.totalQty) || 0;
    const damaged = Number(item.damagedQty) || 0;
    const issued = issuedMap[item.id] || 0;
    const avail = Math.max(0, total - damaged - issued);
    const { unitPrice, grandTotal } = computeItemPricing(item);
    stockRows.push([
      item.name || '',
      item.itemType || 'Non-Consumable',
      item.category || '',
      item.location || '',
      item.purchaseDate || '',
      item.billNo || '',
      item.vendor || '',
      total,
      avail,
      issued,
      damaged,
      unitPrice.toFixed(2),
      grandTotal.toFixed(2),
      item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(stockRows), 'IoT Stock');

  // 7. IoT Issue Register Sheet
  const loanRows = [['Component', 'Qty', 'Borrower Name', 'Roll No', 'Phone', 'Email', 'Purpose', 'Status', 'Issued At', 'Due Date', 'Returned At', 'Issued By']];
  const filteredLoans = bounds
    ? loans.filter((loan) => matchesDateFilter(loan.issuedAt, bounds))
    : loans;
  for (const loan of filteredLoans) {
    loanRows.push([
      loan.itemName || '',
      loan.qty ?? 1,
      loan.borrowerName || '',
      loan.rollNo || '',
      maskPhoneNumber(loan.phone, showFullPhone),
      loan.email || '',
      loan.purpose || '',
      loan.status || '',
      loan.issuedAt ? new Date(loan.issuedAt).toLocaleString() : '',
      loan.dueDate || '',
      loan.returnedAt ? new Date(loan.returnedAt).toLocaleString() : '',
      loan.issuedBy || '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(loanRows), 'IoT Register');

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  XLSX.writeFile(wb, `${safeName}-complete-report.xlsx`);
}

export function buildQuizStudentsTemplateCsv() {
  const lines = [
    ['Roll_No', 'Student_Name'],
    ['24UCS001', 'Aarav Sharma'],
    ['24UCS002', 'Diya Patel'],
    ['24UCS003', 'Rohan Verma'],
  ];
  return '\uFEFF' + lines.map((l) => l.map((v) => `"${v}"`).join(',')).join('\r\n');
}

export function parseQuizStudentsExcel(arrayBuffer, maxCount) {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  if (!firstSheet) throw new Error('Empty workbook');
  const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('No rows found in Excel');
  }

  const normalizeKey = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const students = [];

  for (const row of rows) {
    const mapped = {};
    for (const [k, v] of Object.entries(row)) {
      mapped[normalizeKey(k)] = String(v ?? '').trim();
    }
    const rollNo = (
      mapped.rollno ||
      mapped.rollnumber ||
      mapped.roll ||
      mapped.id ||
      mapped.studentid ||
      ''
    ).toUpperCase();
    const name =
      mapped.studentname ||
      mapped.name ||
      mapped.student ||
      mapped.fullname ||
      '';
    if (!rollNo) continue;
    students.push({ rollNo, name });
  }

  if (students.length === 0) {
    throw new Error('No valid Roll_No rows found (need a Roll_No column)');
  }
  if (maxCount && students.length > maxCount) {
    throw new Error(
      `Excel has ${students.length} students, but this booking only allotted ${maxCount} PC(s).`
    );
  }
  return students;
}

export function formatTime12h(hhmm) {
  const str = String(hhmm || '').trim();
  const m = str.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return str;
  let h = Number(m[1]);
  const min = m[2];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

export function parseSlotTo24h(slotLabel) {
  const m = String(slotLabel || '').match(
    /(\d{1,2}):(\d{2})\s*(AM|PM)\s*[-–]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i
  );
  if (!m) return null;
  const to24 = (hh, mm, ap) => {
    let h = Number(hh) % 12;
    if (ap.toUpperCase() === 'PM') h += 12;
    return `${String(h).padStart(2, '0')}:${mm}`;
  };
  return {
    startTime: to24(m[1], m[2], m[3]),
    endTime: to24(m[4], m[5], m[6]),
  };
}

export function toMinutes(hhmm) {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function timesOverlap(startA, endA, startB, endB) {
  const a1 = toMinutes(startA);
  const a2 = toMinutes(endA);
  const b1 = toMinutes(startB);
  const b2 = toMinutes(endB);
  if (a1 === null || a2 === null || b1 === null || b2 === null) return false;
  return a1 < b2 && b1 < a2;
}

export function getLabTimetableEntries(lab) {
  if (Array.isArray(lab?.timetableEntries)) {
    return lab.timetableEntries;
  }
  const legacy = lab?.timetable || {};
  const list = [];
  for (const [day, slots] of Object.entries(legacy)) {
    for (const [slotLabel, val] of Object.entries(slots || {})) {
      const parsed = parseSlotTo24h(slotLabel);
      if (!parsed) continue;
      const course = typeof val === 'string' ? val : val?.course || '';
      if (!course) continue;
      list.push({
        id: `legacy_${day}_${slotLabel}`,
        day,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        course,
        validFrom: typeof val === 'object' ? val?.validFrom || '' : '',
        validTo: typeof val === 'object' ? val?.validTo || '' : '',
      });
    }
  }
  return list;
}

export function buildFloorMapFixedAssetRows(lab, dateFilter = null) {
  if (!lab) return [];
  const bounds = resolveDateFilterBounds(dateFilter);
  const labType = lab.labType || 'computer';
  const totalPcs = lab.totalPcs || DEFAULT_TOTAL_PCS;
  const assets = lab.assets || {};
  const records = lab.records || {};
  const unitLabel = LAB_TYPES[labType]?.unitLabel || 'PC';
  const groups = new Map();

  if (labType === 'ece') {
    for (let id = 1; id <= totalPcs; id++) {
      const a = assets[id] || {};
      if (a.condemned) continue;
      if (bounds && !matchesDateFilter(a.purchaseDate, bounds)) continue;
      const benchItems = a.benchItems || defaultBenchEquipment();
      for (const eq of ECE_BENCH_EQUIPMENT) {
        const slot = benchItems[eq.code] || { qty: eq.defaultQty, status: 'ok' };
        const qty = Number(slot.qty) || 0;
        if (qty <= 0) continue;
        const unitPrice = Math.max(0, Number(slot.unitPrice) || 0);
        const model = slot.model || '';
        const billNo = a.billNo || '';
        const purchaseDate = a.purchaseDate || '';
        const vendor = a.vendor || '';
        const key = `${eq.code}||${model}||${billNo}||${purchaseDate}||${unitPrice}`;
        if (!groups.has(key)) {
          groups.set(key, {
            name: `${eq.name} (${eq.code})${model ? ` · ${model}` : ''}`,
            category: 'Floor Map (ECE Bench)',
            purchaseDate,
            billNo,
            vendor,
            location: lab.location || '',
            qty: 0,
            workingQty: 0,
            unitPrice,
            totalValue: 0,
            stations: [],
          });
        }
        const g = groups.get(key);
        g.qty += qty;
        if (slot.status !== 'faulty') g.workingQty += qty;
        g.totalValue += qty * unitPrice;
        g.stations.push(stationName(id, labType));
      }
    }
  } else {
    for (let id = 1; id <= totalPcs; id++) {
      const a = assets[id] || {};
      if (a.condemned) continue;
      if (bounds && !matchesDateFilter(a.purchaseDate, bounds)) continue;
      const unitPrice = Math.max(0, Number(a.unitPrice) || 0);
      const model = a.cpuModel || a.tftModel || `${unitLabel} System`;
      const billNo = a.billNo || '';
      const purchaseDate = a.purchaseDate || '';
      const vendor = a.vendor || '';
      const key = `${model}||${billNo}||${purchaseDate}||${unitPrice}`;
      if (!groups.has(key)) {
        groups.set(key, {
          name: model,
          category: `Floor Map (${unitLabel}s)`,
          purchaseDate,
          billNo,
          vendor,
          location: lab.location || '',
          qty: 0,
          workingQty: 0,
          unitPrice,
          totalValue: 0,
          stations: [],
        });
      }
      const g = groups.get(key);
      g.qty += 1;
      const st = records[id]?.status || 'ok';
      if (st !== 'open' && st !== 'progress') g.workingQty += 1;
      g.totalValue += unitPrice;
      g.stations.push(stationName(id, labType));
    }
  }

  for (const fxId of FIXTURE_IDS) {
    const a = assets[fxId];
    if (!a || a.condemned) continue;
    const unitPrice = Math.max(0, Number(a.unitPrice) || 0);
    if (!unitPrice && !a.assetCode && !a.cpuModel) continue;
    if (bounds && !matchesDateFilter(a.purchaseDate, bounds)) continue;
    const fxLabel = GRID_FIXTURES[fxId]?.label || fxId;
    groups.set(`fx_${fxId}`, {
      name: `${fxLabel}${a.cpuModel ? ` · ${a.cpuModel}` : ''}`,
      category: 'Floor Map (Fixtures)',
      purchaseDate: a.purchaseDate || '',
      billNo: a.billNo || '',
      vendor: a.vendor || '',
      location: lab.location || '',
      qty: 1,
      workingQty: (records[fxId]?.status || 'ok') === 'ok' ? 1 : 0,
      unitPrice,
      totalValue: unitPrice,
      stations: [fxLabel],
    });
  }

  return Array.from(groups.values());
}

export function computeLabTotalAssetValue(lab) {
  const floorRows = buildFloorMapFixedAssetRows(lab);
  const floorMapValue = floorRows.reduce((sum, r) => sum + (Number(r.totalValue) || 0), 0);
  const inventory = Array.isArray(lab?.inventory) ? lab.inventory : [];
  const inventoryValue = inventory.reduce((sum, item) => sum + computeItemPricing(item).grandTotal, 0);
  return {
    floorMapValue,
    inventoryValue,
    totalValue: floorMapValue + inventoryValue,
  };
}
