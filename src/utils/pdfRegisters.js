import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DEFAULT_TOTAL_PCS,
  FIXTURE_IDS,
  LAB_TYPES,
  STATUS_LABELS,
  stationName,
} from './tracker';

function addOfficialHeader(doc, registerTitle, lab) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top charcoal bar (BookMyShow / LNMIIT Register header)
  doc.setFillColor(51, 53, 69); // #333545
  doc.rect(14, 12, pageWidth - 28, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('THE LNM INSTITUTE OF INFORMATION TECHNOLOGY (LNMIIT)', pageWidth / 2, 20, {
    align: 'center',
  });
  doc.setFontSize(10);
  doc.setTextColor(248, 68, 100); // #F84464
  doc.text(registerTitle.toUpperCase(), pageWidth / 2, 28, { align: 'center' });

  // Lab Metadata Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 36, pageWidth - 28, 18, 'FD');

  doc.setTextColor(31, 37, 51);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`Lab Name: `, 18, 42);
  doc.setFont('helvetica', 'normal');
  doc.text(`${lab?.name || 'N/A'} (${lab?.department || 'LNMIIT'})`, 36, 42);

  doc.setFont('helvetica', 'bold');
  doc.text(`Location: `, 115, 42);
  doc.setFont('helvetica', 'normal');
  doc.text(`${lab?.location || 'N/A'}`, 132, 42);

  doc.setFont('helvetica', 'bold');
  doc.text(`Lab In-Charge: `, 18, 49);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${lab?.ownerName || 'N/A'}${lab?.ownerPhone ? ` (${lab.ownerPhone})` : ''}`,
    43,
    49
  );

  doc.setFont('helvetica', 'bold');
  doc.text(`Generated: `, 115, 49);
  doc.setFont('helvetica', 'normal');
  doc.text(`${new Date().toLocaleString()}`, 134, 49);

  return 58;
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
      `LNMIIT LABS TRACKER · Official Office Register · Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  doc.save(filename);
}

export function downloadStockRegisterPdf(lab, inventory = [], issuedMap = {}) {
  if (!inventory.length) return false;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Stock Register (IoT & Lab Inventory)', lab);

  // Group by category for proper Index
  const sorted = [...inventory].sort((a, b) =>
    (a.category || '').localeCompare(b.category || '') || (a.name || '').localeCompare(b.name || '')
  );

  const catSummary = {};
  sorted.forEach((item, idx) => {
    const cat = item.category || 'Other';
    if (!catSummary[cat]) {
      catSummary[cat] = { count: 0, start: idx + 1, end: idx + 1 };
    }
    catSummary[cat].count += 1;
    catSummary[cat].end = idx + 1;
  });

  const indexRows = Object.entries(catSummary).map(([cat, info], i) => [
    i + 1,
    cat,
    `${info.count} item(s)`,
    `S.No. ${info.start} – ${info.end}`,
  ]);

  y = addIndexSection(doc, y, 'INDEX (Category-Wise Stock Summary)', indexRows);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(31, 37, 51);
  doc.text('STOCK REGISTER ENTRIES', 14, y);

  const rows = sorted.map((item, idx) => {
    const total = Number(item.totalQty) || 0;
    const damaged = Number(item.damagedQty) || 0;
    const issued = issuedMap[item.id] || 0;
    const avail = Math.max(0, total - damaged - issued);
    return [
      idx + 1,
      item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '—',
      item.name || '',
      item.category || '',
      item.location || '—',
      total,
      issued,
      damaged,
      avail,
      '',
    ];
  });

  autoTable(doc, {
    startY: y + 3,
    head: [
      ['S.No.', 'Date', 'Component / Item Name', 'Category', 'Rack / Location', 'Total', 'Issued', 'Damaged', 'Balance', 'Sign / Remarks'],
    ],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [31, 37, 51] },
    headStyles: { fillColor: [51, 53, 69], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 250] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      5: { halign: 'right', cellWidth: 14 },
      6: { halign: 'right', cellWidth: 14 },
      7: { halign: 'right', cellWidth: 16 },
      8: { halign: 'right', cellWidth: 16, fontStyle: 'bold' },
      9: { cellWidth: 32 },
    },
    margin: { left: 14, right: 14, bottom: 22 },
  });

  const safeName = (lab?.name || 'lab').replace(/\s+/g, '-').toLowerCase();
  finalizeRegisterPdf(doc, lab, `${safeName}-stock-register.pdf`);
  return true;
}

export function downloadMaintenanceRegisterPdf(
  lab,
  historyMap = {},
  totalPcs = DEFAULT_TOTAL_PCS,
  labType = 'computer'
) {
  const allEntries = [];
  for (let id = 1; id <= totalPcs; id++) {
    for (const log of Array.isArray(historyMap[id]) ? historyMap[id] : []) {
      allEntries.push({ pcId: id, ...log });
    }
  }
  for (const fxId of FIXTURE_IDS) {
    for (const log of Array.isArray(historyMap[fxId]) ? historyMap[fxId] : []) {
      allEntries.push({ pcId: fxId, ...log });
    }
  }
  if (!allEntries.length) return false;

  allEntries.sort((a, b) => Date.parse(a.timestamp || 0) - Date.parse(b.timestamp || 0));

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'Maintenance & Repair Register', lab);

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

export function downloadIssueRegisterPdf(lab, loans = []) {
  if (!loans.length) return false;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let y = addOfficialHeader(doc, 'IoT & Lab Component Issue / Return Register', lab);

  const counts = { issued: 0, returned: 0, damaged: 0 };
  for (const l of loans) {
    counts[l.status] = (counts[l.status] || 0) + 1;
  }
  const indexRows = [
    [1, 'Currently Issued (Pending Return)', `${counts.issued} entry(s)`, `S.No. 1 – ${loans.length}`],
    [2, 'Returned', `${counts.returned} entry(s)`, `S.No. 1 – ${loans.length}`],
    [3, 'Damaged', `${counts.damaged} entry(s)`, `S.No. 1 – ${loans.length}`],
  ];

  y = addIndexSection(doc, y, 'INDEX (Issue / Return Register Summary)', indexRows);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(31, 37, 51);
  doc.text('ISSUE / RETURN LEDGER', 14, y);

  const rows = loans.map((loan, idx) => [
    idx + 1,
    loan.issuedAt ? new Date(loan.issuedAt).toLocaleDateString() : '—',
    `${loan.qty ?? 1} × ${loan.itemName || ''}`,
    `${loan.borrowerName || ''}${loan.rollNo ? ` (${loan.rollNo})` : ''}`,
    [loan.phone, loan.email].filter(Boolean).join(' / ') || '—',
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
