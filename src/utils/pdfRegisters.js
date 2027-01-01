import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { drawQrToPdf } from './qrCode';
import {
  DEFAULT_TOTAL_PCS,
  FIXTURE_IDS,
  LAB_TYPES,
  STATUS_LABELS,
  buildFloorMapFixedAssetRows,
  computeItemPricing,
  maskPhoneNumber,
  matchesDateFilter,
  resolveDateFilterBounds,
  stationName,
} from './tracker';

function drawLnmiitLogo(doc, x, y, width, height) {
  // Crisp white logo card
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x, y, width, height, 1.5, 1.5, 'F');

  // Top-right 6-square orange stepped grid
  const sq = Math.min(width, height) * 0.145;
  const gap = sq * 0.18;
  const gridRight = x + width - 2;
  const gridTop = y + 1.8;

  doc.setFillColor(217, 83, 0); // #D95300
  // Row 1 (3 squares)
  doc.rect(gridRight - 3 * sq - 2 * gap, gridTop, sq, sq, 'F');
  doc.rect(gridRight - 2 * sq - gap, gridTop, sq, sq, 'F');
  doc.rect(gridRight - sq, gridTop, sq, sq, 'F');
  // Row 2 (2 squares)
  doc.rect(gridRight - 2 * sq - gap, gridTop + sq + gap, sq, sq, 'F');
  doc.rect(gridRight - sq, gridTop + sq + gap, sq, sq, 'F');
  // Row 3 (1 square)
  doc.rect(gridRight - sq, gridTop + 2 * (sq + gap), sq, sq, 'F');

  // Blue wordmark & subtitle
  doc.setTextColor(0, 90, 156); // #005A9C
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('LNMIIT', x + 2.2, y + height * 0.54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.4);
  doc.text('The LNM Institute of', x + 2.3, y + height * 0.74);
  doc.text('Information Technology', x + 2.3, y + height * 0.9);
}

function addOfficialHeader(doc, registerTitle, lab, periodLabel = '') {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top charcoal bar (LNMIIT Register header)
  doc.setFillColor(51, 53, 69); // #333545
  doc.rect(14, 11, pageWidth - 28, 24, 'F');

  // Official LNMIIT Logo card on the left
  drawLnmiitLogo(doc, 16, 13, 42, 20);

  // Header titles centered in the area to the right of the logo
  const textCenterX = (60 + (pageWidth - 14)) / 2;

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('THE LNM INSTITUTE OF INFORMATION TECHNOLOGY', textCenterX, 18.5, {
    align: 'center',
  });

  doc.setFontSize(9.5);
  doc.setTextColor(248, 68, 100); // #F84464
  doc.text(registerTitle.toUpperCase(), textCenterX, 25.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    periodLabel
      ? `LNMIIT Central Lab Portal · ${periodLabel}`
      : 'LNMIIT Central Lab Portal · Official Office Register',
    textCenterX,
    31.2,
    { align: 'center' }
  );

  // Lab Metadata Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 37, pageWidth - 28, 18, 'FD');

  doc.setTextColor(31, 37, 51);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`Lab Name: `, 18, 43);
  doc.setFont('helvetica', 'normal');
  doc.text(`${lab?.name || 'N/A'} (${lab?.department || 'LNMIIT'})`, 36, 43);

  doc.setFont('helvetica', 'bold');
  doc.text(`Location: `, 115, 43);
  doc.setFont('helvetica', 'normal');
  doc.text(`${lab?.location || 'N/A'}`, 132, 43);

  doc.setFont('helvetica', 'bold');
  doc.text(`Lab In-Charge: `, 18, 50);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${lab?.ownerName || 'N/A'}${lab?.ownerPhone ? ` (${lab.ownerPhone})` : ''}`,
    43,
    50
  );

  doc.setFont('helvetica', 'bold');
  doc.text(`Generated: `, 115, 50);
  doc.setFont('helvetica', 'normal');
  doc.text(`${new Date().toLocaleString()}`, 134, 50);

  return 59;
}

function addIndexSection(doc, startY, indexTitle, indexRows) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(31, 37, 51);
  doc.text(indexTitle, 14, startY);

  autoTable(doc, {
    startY: startY + 3,
    head: [['S.No.', 'Section / Category', 'Entries / Count', 'S.No. Range']],
    body: indexRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [31, 37, 51] },
    headStyles: { fillColor: [248, 68, 100], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  return doc.lastAutoTable.finalY + 8;
}

function finalizeRegisterPdf(doc, lab, filename) {
  const pageCount = doc.internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Add Signature Block on last page
  doc.setPage(pageCount);
  const lastY = Math.min(pageHeight - 28, (doc.lastAutoTable?.finalY || 60) + 16);
  doc.setDrawColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 53, 69);

  doc.line(18, lastY + 8, 75, lastY + 8);
  doc.text(`Prepared By: ${lab?.ownerName || 'Lab In-Charge'}`, 18, lastY + 13);

  doc.line(pageWidth - 78, lastY + 8, pageWidth - 18, lastY + 8);
  doc.text('Verified By: HOD / Authority', pageWidth - 78, lastY + 13);

  // Page numbers on all pages
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LNMIIT Central Lab Portal · Official Office Register · Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  doc.save(filename);
}

export function downloadStockRegisterPdf(lab, inventory = [], issuedMap = {}, filterType = 'all', dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const byType =
    filterType === 'all'
      ? inventory
      : inventory.filter((item) => (item.itemType || 'Non-Consumable') === filterType);
  const filtered = bounds
    ? byType.filter((item) => matchesDateFilter(item.purchaseDate || item.updatedAt, bounds))
    : byType;
  const floorRows =
    filterType === 'Non-Consumable' || filterType === 'all'
      ? buildFloorMapFixedAssetRows(lab, dateFilter)
      : [];
  if (!filtered.length && !floorRows.length) return false;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const titleMap = {
    Consumable: 'Consumable Stock Register',
    'Non-Consumable': 'Non-Consumable Stock & Fixed Asset Register',
    all: 'Complete Stock Register (Consumable & Non-Consumable)',
  };
  let y = addOfficialHeader(doc, titleMap[filterType] || titleMap.all, lab, bounds?.label || '');

  // Combine Inventory items + Floor Map Fixed Assets into unified register rows
  const sortedInv = [...filtered].sort((a, b) =>
    (a.category || '').localeCompare(b.category || '') || (a.name || '').localeCompare(b.name || '')
  );

  const combinedEntries = [
    ...floorRows.map((fr) => ({
      category: fr.category,
      purchaseDate: fr.purchaseDate || '—',
      billNo: fr.billNo || '—',
      name: `${fr.name} (${fr.stations.length <= 3 ? fr.stations.join(', ') : `${fr.stations[0]} – ${fr.stations[fr.stations.length - 1]}`})`,
      itemType: 'Fixed Asset',
      location: fr.location || '—',
      vendor: fr.vendor || '—',
      total: fr.qty,
      avail: fr.workingQty,
      unitPrice: fr.unitPrice,
      grandTotal: fr.totalValue,
    })),
    ...sortedInv.map((item) => {
      const total = Number(item.totalQty) || 0;
      const damaged = Number(item.damagedQty) || 0;
      const issued = issuedMap[item.id] || 0;
      const avail = Math.max(0, total - damaged - issued);
      const { unitPrice, grandTotal } = computeItemPricing(item);
      return {
        category: item.category || 'Other',
        purchaseDate: item.purchaseDate || (item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '—'),
        billNo: item.billNo || '—',
        name: item.name || '',
        itemType: item.itemType || 'Non-Consumable',
        location: item.location || '—',
        vendor: item.vendor || '—',
        total,
        avail,
        unitPrice,
        grandTotal,
      };
    }),
  ];

  const catSummary = {};
  let grandTotalAll = 0;
  combinedEntries.forEach((entry, idx) => {
    const cat = entry.category || 'Other';
    grandTotalAll += entry.grandTotal;
    if (!catSummary[cat]) {
      catSummary[cat] = { count: 0, start: idx + 1, end: idx + 1, value: 0 };
    }
    catSummary[cat].count += 1;
    catSummary[cat].value += entry.grandTotal;
    catSummary[cat].end = idx + 1;
  });

  const indexRows = Object.entries(catSummary).map(([cat, info], i) => [
    i + 1,
    cat,
    `${info.count} item(s) · Rs. ${info.value.toFixed(2)}`,
    `S.No. ${info.start} – ${info.end}`,
  ]);

  y = addIndexSection(doc, y, 'INDEX (Category-Wise Summary & Valuation)', indexRows);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(31, 37, 51);
  doc.text(`STOCK REGISTER ENTRIES (Grand Total Value: Rs. ${grandTotalAll.toFixed(2)})`, 14, y);

  const rows = combinedEntries.map((entry, idx) => [
    idx + 1,
    entry.purchaseDate,
    entry.billNo,
    entry.name,
    entry.itemType,
    entry.location,
    entry.vendor,
    entry.total,
    entry.avail,
    entry.unitPrice > 0 ? `Rs.${entry.unitPrice.toFixed(2)}` : '—',
    entry.grandTotal > 0 ? `Rs.${entry.grandTotal.toFixed(2)}` : '—',
    '',
  ]);

  autoTable(doc, {
    startY: y + 3,
    head: [
      ['S.No.', 'Purchase Date', 'Bill No', 'Description of Article', 'Type', 'Location / Room', 'Vendor', 'Qty', 'Bal.', 'Unit Price', 'Total Cost', 'Sign'],
    ],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 7.0, cellPadding: 1.7, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      7: { halign: 'right', cellWidth: 10 },
      8: { halign: 'right', cellWidth: 10, fontStyle: 'bold' },
      9: { halign: 'right', cellWidth: 19 },
      10: { halign: 'right', cellWidth: 22, fontStyle: 'bold' },
      11: { cellWidth: 16 },
    },
    margin: { left: 14, right: 14, bottom: 22 },
  });

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  const suffix =
    filterType === 'Consumable'
      ? 'consumable-register.pdf'
      : filterType === 'Non-Consumable'
      ? 'non-consumable-register.pdf'
      : 'stock-register.pdf';
  finalizeRegisterPdf(doc, lab, `${safeName}-${suffix}`);
  return true;
}

export function downloadMaintenanceRegisterPdf(
  lab,
  historyMap = {},
  totalPcs = DEFAULT_TOTAL_PCS,
  labType = 'computer',
  dateFilter = null
) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const allEntries = [];
  for (let id = 1; id <= totalPcs; id++) {
    for (const log of Array.isArray(historyMap[id]) ? historyMap[id] : []) {
      if (matchesDateFilter(log.timestamp, bounds)) allEntries.push({ pcId: id, ...log });
    }
  }
  for (const fxId of FIXTURE_IDS) {
    for (const log of Array.isArray(historyMap[fxId]) ? historyMap[fxId] : []) {
      if (matchesDateFilter(log.timestamp, bounds)) allEntries.push({ pcId: fxId, ...log });
    }
  }
  if (!allEntries.length) return false;

  allEntries.sort((a, b) => Date.parse(a.timestamp || 0) - Date.parse(b.timestamp || 0));

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Maintenance & Repair Register', lab, bounds?.label || '');

  const statusCounts = {};
  for (const item of allEntries) {
    const lbl = STATUS_LABELS[item.status] || item.status || 'Other';
    statusCounts[lbl] = (statusCounts[lbl] || 0) + 1;
  }
  const indexRows = Object.entries(statusCounts).map(([lbl, count], i) => [
    i + 1,
    `Status: ${lbl}`,
    `${count} record(s)`,
    `Within S.No. 1 – ${allEntries.length}`,
  ]);

  y = addIndexSection(doc, y, 'INDEX (Maintenance Register Summary)', indexRows);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(31, 37, 51);
  doc.text('MAINTENANCE LOG ENTRIES (CHRONOLOGICAL)', 14, y);

  const unitLabel = LAB_TYPES[labType]?.unitLabel || 'PC';
  const rows = allEntries.map((item, idx) => [
    idx + 1,
    item.timestamp ? new Date(item.timestamp).toLocaleString() : '',
    stationName(item.pcId, labType),
    STATUS_LABELS[item.status] || item.status || '',
    Array.isArray(item.issues) ? item.issues.join(', ') : '',
    item.notes || '—',
    `${item.personName || item.by || ''}${item.department ? ` (${item.department})` : ''}`,
    '',
  ]);

  autoTable(doc, {
    startY: y + 3,
    head: [
      ['S.No.', 'Date & Time', `${unitLabel} / Fixture`, 'Status', 'Issue Reported', 'Action / Notes', 'Updated By & Dept', 'Sign'],
    ],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      7: { cellWidth: 22 },
    },
    margin: { left: 14, right: 14, bottom: 22 },
  });

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  finalizeRegisterPdf(doc, lab, `${safeName}-maintenance-register.pdf`);
  return true;
}

export function downloadIssueRegisterPdf(lab, loans = [], showFullPhone = false, dateFilter = null) {
  const bounds = resolveDateFilterBounds(dateFilter);
  const filteredLoans = bounds
    ? loans.filter((loan) => matchesDateFilter(loan.issuedAt, bounds))
    : loans;
  if (!filteredLoans.length) return false;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Lab Component Issue / Return Register', lab, bounds?.label || '');

  const counts = { issued: 0, returned: 0, damaged: 0 };
  for (const l of filteredLoans) {
    counts[l.status] = (counts[l.status] || 0) + 1;
  }
  const indexRows = [
    [1, 'Currently Issued (Pending Return)', `${counts.issued} entry(s)`, `S.No. 1 – ${filteredLoans.length}`],
    [2, 'Returned', `${counts.returned} entry(s)`, `S.No. 1 – ${filteredLoans.length}`],
    [3, 'Damaged', `${counts.damaged} entry(s)`, `S.No. 1 – ${filteredLoans.length}`],
  ];

  y = addIndexSection(doc, y, 'INDEX (Issue / Return Register Summary)', indexRows);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(31, 37, 51);
  doc.text('ISSUE / RETURN LEDGER', 14, y);

  const rows = filteredLoans.map((loan, idx) => [
    idx + 1,
    loan.issuedAt ? new Date(loan.issuedAt).toLocaleDateString() : '—',
    `${loan.qty ?? 1} × ${loan.itemName || ''}`,
    `${loan.borrowerName || ''}${loan.rollNo ? ` (${loan.rollNo})` : ''}`,
    [maskPhoneNumber(loan.phone, showFullPhone), loan.email].filter(Boolean).join(' / ') || '—',
    loan.purpose || '—',
    loan.dueDate || '—',
    loan.returnedAt
      ? `${loan.status?.toUpperCase()} (${new Date(loan.returnedAt).toLocaleDateString()})`
      : (loan.status || 'ISSUED').toUpperCase(),
    '',
  ]);

  autoTable(doc, {
    startY: y + 3,
    head: [
      ['S.No.', 'Issue Date', 'Component & Qty', 'Borrower & Roll No', 'Phone / Email', 'Purpose', 'Due Date', 'Return Status', 'Sign'],
    ],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 11 },
      8: { cellWidth: 20 },
    },
    margin: { left: 14, right: 14, bottom: 22 },
  });

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  finalizeRegisterPdf(doc, lab, `${safeName}-issue-return-register.pdf`);
  return true;
}

export function downloadQrStickersPdf(
  lab,
  totalPcs = DEFAULT_TOTAL_PCS,
  labType = 'computer',
  assetsMap = {},
  baseUrl = ''
) {
  if (!lab?.id) return false;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const origin = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');

  const cols = 3;
  const rows = 5;
  const perPage = cols * rows;
  const marginX = 10;
  const marginY = 12;
  const gapX = 5;
  const gapY = 4;
  const cardW = (pageWidth - marginX * 2 - gapX * (cols - 1)) / cols; // 60mm
  const cardH = 51;

  for (let id = 1; id <= totalPcs; id++) {
    const idxOnPage = (id - 1) % perPage;
    if (id > 1 && idxOnPage === 0) {
      doc.addPage();
    }
    const col = idxOnPage % cols;
    const row = Math.floor(idxOnPage / cols);
    const x = marginX + col * (cardW + gapX);
    const y = marginY + row * (cardH + gapY);

    // Card border
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, cardW, cardH, 2, 2, 'FD');

    // Top dark strip
    doc.setFillColor(51, 53, 69); // #333545
    doc.rect(x, y, cardW, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    const labLabel = (lab.name || 'LNMIIT LAB').slice(0, 24);
    doc.text(`LNMIIT · ${labLabel}`, x + cardW / 2, y + 4.7, { align: 'center' });

    // Vector QR Code
    const scanUrl = `${origin}/?lab=${encodeURIComponent(lab.id)}&pc=${id}`;
    const qrSize = 29;
    drawQrToPdf(doc, scanUrl, x + (cardW - qrSize) / 2, y + 8.5, qrSize);

    // Station Name
    doc.setTextColor(31, 37, 51);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(stationName(id, labType), x + cardW / 2, y + 42, { align: 'center' });

    // Asset Code / Subtext
    const asset = assetsMap[id] || {};
    const sub = asset.assetCode
      ? `Asset: ${String(asset.assetCode).slice(0, 22)}`
      : asset.ip
      ? `IP: ${asset.ip}`
      : 'Scan for SOP / Report Issue';
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(sub, x + cardW / 2, y + 46.5, { align: 'center' });
  }

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LNMIIT Central Lab Portal · Printable QR Sticker Sheet (${lab.name}) · Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' }
    );
  }

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  doc.save(`${safeName}-qr-stickers.pdf`);
  return true;
}

export function downloadRackQrStickersPdf(
  lab,
  inventory = [],
  issuedMap = {},
  baseUrl = ''
) {
  if (!lab?.id || !Array.isArray(inventory) || inventory.length === 0) return false;

  const rackGroupsMap = new Map();
  for (const item of inventory) {
    const rack = (item.location || '').trim() || 'General Store';
    if (!rackGroupsMap.has(rack)) rackGroupsMap.set(rack, []);
    rackGroupsMap.get(rack).push(item);
  }
  const racks = [...rackGroupsMap.entries()];
  if (racks.length === 0) return false;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const origin = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');

  const cols = 3;
  const rows = 5;
  const perPage = cols * rows;
  const marginX = 10;
  const marginY = 12;
  const gapX = 5;
  const gapY = 4;
  const cardW = (pageWidth - marginX * 2 - gapX * (cols - 1)) / cols;
  const cardH = 51;

  racks.forEach(([rackName, items], idx) => {
    const idxOnPage = idx % perPage;
    if (idx > 0 && idxOnPage === 0) doc.addPage();

    const col = idxOnPage % cols;
    const row = Math.floor(idxOnPage / cols);
    const x = marginX + col * (cardW + gapX);
    const y = marginY + row * (cardH + gapY);

    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, cardW, cardH, 2, 2, 'FD');

    doc.setFillColor(51, 53, 69);
    doc.rect(x, y, cardW, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    const labLabel = (lab.name || 'LNMIIT LAB').slice(0, 24);
    doc.text(`RACK QR · ${labLabel}`, x + cardW / 2, y + 4.7, { align: 'center' });

    const scanUrl = `${origin}/?lab=${encodeURIComponent(lab.id)}&rack=${encodeURIComponent(
      rackName === 'General Store' ? '' : rackName
    )}`;
    const qrSize = 29;
    drawQrToPdf(doc, scanUrl, x + (cardW - qrSize) / 2, y + 8.5, qrSize);

    doc.setTextColor(31, 37, 51);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(rackName.slice(0, 22), x + cardW / 2, y + 41.8, { align: 'center' });

    let totalAvail = 0;
    for (const it of items) {
      totalAvail += Math.max(
        0,
        (Number(it.totalQty) || 0) - (Number(it.damagedQty) || 0) - (issuedMap[it.id] || 0)
      );
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${items.length} Component(s) · ${totalAvail} Avail`,
      x + cardW / 2,
      y + 46.5,
      { align: 'center' }
    );
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LNMIIT Central Lab Portal · Storage Rack QR Stickers (${lab.name}) · Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' }
    );
  }

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  doc.save(`${safeName}-rack-qr-stickers.pdf`);
  return true;
}

export function downloadQuizSeatingPdf(lab, booking) {
  if (!booking) return false;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Quiz / Lab Booking Seating & Attendance Sheet', lab);

  const allotted = Array.isArray(booking.allottedPcs) ? booking.allottedPcs : [];
  const backup = Array.isArray(booking.backupPcs) ? booking.backupPcs : [];
  const students = Array.isArray(booking.students) ? booking.students : [];

  // Booking Info Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(245, 245, 250);
  doc.rect(14, y, doc.internal.pageSize.getWidth() - 28, 22, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(31, 37, 51);
  doc.setFont('helvetica', 'bold');
  doc.text('Course / Quiz:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.quizTitle || 'Lab Quiz / Exam'}`, 45, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Date & Slot:', 120, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.date || '—'} · ${booking.timeSlot || '—'}`, 143, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Faculty:', 18, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.facultyName || '—'} (${booking.facultyDept || 'LNMIIT'})`, 45, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.text('Allotted PCs:', 120, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(`${allotted.length} PC(s)`, 143, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.text('5 Backup PCs:', 18, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.text(
    backup.length ? backup.map((id) => stationName(id, 'computer')).join(', ') : 'None',
    45,
    y + 18
  );

  y += 27;

  const totalRows = Math.max(students.length, allotted.length);
  const rows = [];
  for (let i = 0; i < totalRows; i++) {
    const st = students[i];
    const pcId = st?.pcId || allotted[i];
    rows.push([
      i + 1,
      st?.rollNo || '—',
      st?.name || '—',
      pcId ? stationName(pcId, 'computer') : '—',
      '',
    ]);
  }

  autoTable(doc, {
    startY: y,
    head: [['S.No.', 'Roll No', 'Student Name', 'Allotted PC', 'Student Signature']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { fontStyle: 'bold', cellWidth: 32 },
      3: { halign: 'center', fontStyle: 'bold', cellWidth: 28 },
      4: { cellWidth: 42 },
    },
    margin: { left: 14, right: 14, bottom: 24 },
  });

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  const safeQuiz = (booking.quizTitle || 'quiz').replace(/\s+/g, '-').toLowerCase();
  finalizeRegisterPdf(doc, lab, `${safeName}-${safeQuiz}-seating.pdf`);
  return true;
}

export function downloadAuditReportPdf(lab, auditItems = [], auditMeta = {}) {
  if (!auditItems.length) return false;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const label = auditMeta.year ? `Audit Cycle: ${auditMeta.year}` : '';
  let y = addOfficialHeader(doc, 'Annual Physical Stock Verification (Audit Report)', lab, label);

  const counts = { verified: 0, missing: 0, damaged: 0, pending: 0 };
  for (const it of auditItems) {
    counts[it.status || 'pending'] = (counts[it.status || 'pending'] || 0) + 1;
  }
  const indexRows = [
    [1, 'Physically Verified (OK)', `${counts.verified} item(s)`, `Out of ${auditItems.length}`],
    [2, 'Missing / Not Found', `${counts.missing} item(s)`, `Out of ${auditItems.length}`],
    [3, 'Damaged / Faulty', `${counts.damaged} item(s)`, `Out of ${auditItems.length}`],
    [4, 'Pending Verification', `${counts.pending} item(s)`, `Out of ${auditItems.length}`],
  ];

  y = addIndexSection(doc, y, 'AUDIT VERIFICATION SUMMARY', indexRows);

  const rows = auditItems.map((it, idx) => [
    idx + 1,
    it.kind,
    it.name,
    it.meta || '—',
    (it.status || 'pending').toUpperCase(),
    it.remarks || '—',
    it.checkedAt ? new Date(it.checkedAt).toLocaleDateString() : '—',
  ]);

  autoTable(doc, {
    startY: y,
    head: [['S.No.', 'Category', 'Asset / Component', 'Details / Qty', 'Audit Status', 'Remarks', 'Checked Date']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 11 },
      4: { halign: 'center', fontStyle: 'bold', cellWidth: 26 },
    },
    margin: { left: 14, right: 14, bottom: 22 },
  });

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  finalizeRegisterPdf(doc, lab, `${safeName}-physical-audit-report.pdf`);
  return true;
}

export function downloadDeadStockRegisterPdf(lab, condemnedItems = []) {
  if (!condemnedItems.length) return false;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Dead Stock / Condemned Write-Off Register', lab);

  let totalValue = 0;
  let totalRealized = 0;
  let totalQty = 0;
  for (const it of condemnedItems) {
    totalQty += Number(it.qty) || 0;
    totalValue += Number(it.totalValue) || 0;
    totalRealized += Number(it.realizedAmount) || 0;
  }

  y = addIndexSection(doc, y, 'CONDEMNATION & WRITE-OFF SUMMARY', [
    [1, 'Total Condemned Entries', `${condemnedItems.length} entry(s)`, `Total Units: ${totalQty}`],
    [2, 'Original Book Value', `Rs. ${totalValue.toFixed(2)}`, 'Gross Asset Value'],
    [3, 'Scrap / E-Waste Realized', `Rs. ${totalRealized.toFixed(2)}`, `Net Write-Off: Rs. ${Math.max(0, totalValue - totalRealized).toFixed(2)}`],
  ]);

  const rows = condemnedItems.map((it, idx) => [
    idx + 1,
    it.condemnedAt ? new Date(it.condemnedAt).toLocaleDateString() : '—',
    `${it.name || ''} (${it.itemType || 'Non-Consumable'})`,
    [it.billNo, it.purchaseDate].filter(Boolean).join(' / ') || '—',
    it.qty || 0,
    it.totalValue ? `Rs.${Number(it.totalValue).toFixed(2)}` : '—',
    it.reason || 'Beyond Economical Repair',
    it.disposalMode || 'Pending Disposal',
    it.sanctionOrder || '—',
    it.realizedAmount ? `Rs.${Number(it.realizedAmount).toFixed(2)}` : 'Rs.0.00',
    '',
  ]);

  autoTable(doc, {
    startY: y,
    head: [['S.No.', 'Date', 'Item Description', 'Bill / Purchase', 'Qty', 'Book Value', 'Condition / Reason', 'Disposal Mode', 'Sanction Order', 'Realized', 'Sign']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 6.9, cellPadding: 1.7, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      4: { halign: 'right', cellWidth: 10 },
      5: { halign: 'right', cellWidth: 20, fontStyle: 'bold' },
      9: { halign: 'right', cellWidth: 18 },
      10: { cellWidth: 16 },
    },
    margin: { left: 14, right: 14, bottom: 26 },
  });

  // Add 3-way Condemnation Committee signature labels on last page
  const pageCount = doc.internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setPage(pageCount);
  const lastY = Math.min(pageHeight - 28, (doc.lastAutoTable?.finalY || 60) + 16);
  doc.setDrawColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 53, 69);

  doc.line(18, lastY + 8, 72, lastY + 8);
  doc.text(`Prepared By: ${lab?.ownerName || 'Lab In-Charge'}`, 18, lastY + 13);

  doc.line(pageWidth / 2 - 32, lastY + 8, pageWidth / 2 + 32, lastY + 8);
  doc.text('Condemnation Committee / HOD', pageWidth / 2, lastY + 13, { align: 'center' });

  doc.line(pageWidth - 78, lastY + 8, pageWidth - 18, lastY + 8);
  doc.text('Approved By: Registrar / Store Officer', pageWidth - 78, lastY + 13);

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LNMIIT Central Lab Portal · Official Dead Stock Write-Off Register · Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  doc.save(`${safeName}-dead-stock-writeoff-register.pdf`);
  return true;
}

export function downloadNoDuesPdf(studentInfo = {}, labResults = []) {
  if (!studentInfo?.rollNo) return false;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Student Lab No-Dues Clearance Certificate', {
    name: 'All LNMIIT Laboratories',
    department: studentInfo.department || 'LNMIIT',
    location: 'LNMIIT Campus, Jaipur',
    ownerName: 'Central Lab Portal',
  });

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(245, 245, 250);
  doc.rect(14, y, doc.internal.pageSize.getWidth() - 28, 18, 'FD');
  doc.setFontSize(9);
  doc.setTextColor(31, 37, 51);
  doc.setFont('helvetica', 'bold');
  doc.text('Roll No:', 18, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(String(studentInfo.rollNo || '').toUpperCase(), 38, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.text('Student Name:', 95, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(studentInfo.name || 'LNMIIT Student', 123, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.text('Status:', 18, y + 14);
  doc.setTextColor(30, 168, 60);
  doc.text('CLEARED — NO PENDING LAB DUES', 38, y + 14);

  y += 24;

  const rows = labResults.map((r, idx) => [
    idx + 1,
    r.labName,
    r.department || 'LNMIIT',
    r.pendingCount,
    r.damagedCount,
    r.pendingCount === 0 && r.damagedCount === 0 ? 'NO DUES (CLEAR)' : 'PENDING',
  ]);

  autoTable(doc, {
    startY: y,
    head: [['S.No.', 'Laboratory Name', 'Department', 'Pending Items', 'Damaged Items', 'Clearance Status']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'center', cellWidth: 24 },
      5: { halign: 'center', fontStyle: 'bold', cellWidth: 34 },
    },
    margin: { left: 14, right: 14, bottom: 26 },
  });

  finalizeRegisterPdf(
    doc,
    { ownerName: 'Lab In-Charge / Central Portal' },
    `${String(studentInfo.rollNo).toLowerCase()}-lab-no-dues.pdf`
  );
  return true;
}

export function downloadDamageRecoverySlipPdf(lab, damageInfo = {}) {
  if (!damageInfo?.itemName) return false;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Student Lab Damage Recovery / Fine Slip', lab);

  const pageWidth = doc.internal.pageSize.getWidth();
  const amount = Number(damageInfo.recoveryAmount) || 0;

  doc.setDrawColor(248, 68, 100);
  doc.setFillColor(255, 240, 243);
  doc.rect(14, y, pageWidth - 28, 16, 'FD');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(217, 27, 66);
  doc.text('DAMAGE / LOSS RECOVERY NOTICE', 18, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(31, 37, 51);
  doc.text(
    `Slip Ref: DMG-${Date.now().toString().slice(-6)}   |   Date: ${
      damageInfo.date || new Date().toLocaleDateString('en-IN')
    }   |   Category: ${damageInfo.kind || 'Component Loan'}`,
    18,
    y + 12.5
  );

  y += 22;

  autoTable(doc, {
    startY: y,
    head: [['Field', 'Details']],
    body: [
      ['Student / Borrower Name', damageInfo.borrowerName || '—'],
      ['Roll No / ID', String(damageInfo.rollNo || '—').toUpperCase()],
      ['Damaged / Lost Item(s)', damageInfo.itemName || '—'],
      ['Quantity', String(damageInfo.qty || 1)],
      ['Damage Remarks / Condition', damageInfo.reason || 'Damaged during lab / project usage'],
      ['Recovery / Fine Amount', `Rs. ${amount.toFixed(2)}`],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 58, fillColor: [248, 250, 252] },
    },
    margin: { left: 14, right: 14, bottom: 35 },
  });

  const finalY = (doc.lastAutoTable?.finalY || y + 60) + 12;
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Note: Student No-Dues clearance for this lab will be granted only after settlement/replacement of the above recovery amount.',
    14,
    finalY,
    { maxWidth: pageWidth - 28 }
  );

  const sigY = finalY + 24;
  doc.setDrawColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 53, 69);

  doc.line(16, sigY, 64, sigY);
  doc.text('Student Signature', 40, sigY + 5, { align: 'center' });

  doc.line(pageWidth / 2 - 26, sigY, pageWidth / 2 + 26, sigY);
  doc.text(`Lab In-Charge (${lab?.ownerName || 'Staff'})`, pageWidth / 2, sigY + 5, {
    align: 'center',
  });

  doc.line(pageWidth - 68, sigY, pageWidth - 16, sigY);
  doc.text('HOD / Accounts Office', pageWidth - 42, sigY + 5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'LNMIIT Central Lab Portal · Official Student Damage Recovery Slip',
    pageWidth / 2,
    doc.internal.pageSize.getHeight() - 8,
    { align: 'center' }
  );

  const safeRoll = String(damageInfo.rollNo || 'student').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
  doc.save(`${safeRoll}-damage-recovery-slip.pdf`);
  return true;
}
