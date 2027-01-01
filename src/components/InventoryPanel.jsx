import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Upload,
  Download,
  FileSpreadsheet,
  Pencil,
  Trash2,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  X,
  Save,
  MapPin,
  Clock,
  ShoppingCart,
  MessageCircle,
  Mail,
  Send,
  XCircle,
  ExternalLink,
  ArrowLeftRight,
  QrCode,
} from 'lucide-react';
import {
  INVENTORY_CATEGORIES,
  ITEM_TYPES,
  buildInventoryLoansCsv,
  buildInventoryStockCsv,
  buildInventoryTemplateCsv,
  computeItemPricing,
  downloadFile,
  maskPhoneNumber,
  parseInventoryExcel,
  safeHttpUrl,
} from '../utils/tracker';
import {
  downloadStockRegisterPdf,
  downloadIssueRegisterPdf,
  downloadDeadStockRegisterPdf,
  downloadDamageRecoverySlipPdf,
  downloadRackQrStickersPdf,
} from '../utils/pdfRegisters';
import ActionMenu from './ActionMenu';
import ExportFilterBar from './ExportFilterBar';

export default function InventoryPanel({
  lab,
  labName,
  allLabs = [],
  inventory = [],
  loans = [],
  condemnedItems = [],
  requests = [],
  user = null,
  userProfile = null,
  exportFilter = null,
  onExportFilterChange = null,
  initialSearch = '',
  canEdit,
  ownerName,
  ownerEmail,
  onSaveInventory,
  onSaveCondemned,
  onTransferItem,
  onSubmitRequest,
  onApproveRequest,
  onRejectRequest,
  onToast,
}) {
  const [subTab, setSubTab] = useState('stock'); // 'stock' | 'loans'
  const [search, setSearch] = useState(initialSearch || '');

  useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch]);
  const [typeFilter, setTypeFilter] = useState(''); // '' | 'Consumable' | 'Non-Consumable'
  const [categoryFilter, setCategoryFilter] = useState('');
  const [itemModal, setItemModal] = useState({ open: false, item: null });
  const [issueModal, setIssueModal] = useState({ open: false, item: null });
  const [kitCart, setKitCart] = useState([]);
  const [kitModalOpen, setKitModalOpen] = useState(false);
  const [editingLocId, setEditingLocId] = useState(null);
  const [editingLocVal, setEditingLocVal] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [condemnModal, setCondemnModal] = useState({ open: false, item: null });
  const [condemnQty, setCondemnQty] = useState(1);
  const [condemnReason, setCondemnReason] = useState('Beyond Economical Repair');
  const [condemnDisposalMode, setCondemnDisposalMode] = useState('E-Waste');
  const [condemnSanctionOrder, setCondemnSanctionOrder] = useState('');
  const [condemnRealized, setCondemnRealized] = useState('0');
  const [transferModal, setTransferModal] = useState({ open: false, item: null });
  const [transferTargetLabId, setTransferTargetLabId] = useState('');
  const [transferQty, setTransferQty] = useState(1);
  const [transferNote, setTransferNote] = useState('');
  const [batchModal, setBatchModal] = useState({ open: false, item: null });
  const [batchQty, setBatchQty] = useState(1);
  const [batchDate, setBatchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [batchBillNo, setBatchBillNo] = useState('');
  const [batchBillUrl, setBatchBillUrl] = useState('');
  const [batchVendor, setBatchVendor] = useState('');
  const [batchPrice, setBatchPrice] = useState('');
  const excelInputRef = useRef(null);

  // Item form state
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState('Non-Consumable');
  const [formCat, setFormCat] = useState(INVENTORY_CATEGORIES[0]);
  const [formTotal, setFormTotal] = useState(1);
  const [formDamaged, setFormDamaged] = useState(0);
  const [formLocation, setFormLocation] = useState('');
  const [formPurchaseDate, setFormPurchaseDate] = useState('');
  const [formBillNo, setFormBillNo] = useState('');
  const [formBillUrl, setFormBillUrl] = useState('');
  const [formVendor, setFormVendor] = useState('');
  const [formTotalPrice, setFormTotalPrice] = useState('');
  const [formAmcExpiry, setFormAmcExpiry] = useState('');
  const [formAllowIssue, setFormAllowIssue] = useState(false);

  // Issue form state
  const [borrowerName, setBorrowerName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [phone, setPhone] = useState('');
  const [borrowerEmail, setBorrowerEmail] = useState('');
  const [purpose, setPurpose] = useState('');
  const [issueQty, setIssueQty] = useState(1);
  const [dueDate, setDueDate] = useState('');

  const issuedMap = useMemo(() => {
    const map = {};
    for (const loan of loans) {
      if (loan.status === 'issued') {
        map[loan.itemId] = (map[loan.itemId] || 0) + (Number(loan.qty) || 1);
      }
    }
    for (const kit of Array.isArray(lab?.btpKits) ? lab.btpKits : []) {
      if (kit.status === 'issued' && Array.isArray(kit.items)) {
        for (const it of kit.items) {
          map[it.itemId] = (map[it.itemId] || 0) + (Number(it.qty) || 1);
        }
      }
    }
    return map;
  }, [loans, lab?.btpKits]);

  const stats = useMemo(() => {
    let totalUnits = 0;
    let damagedUnits = 0;
    let issuedUnits = 0;
    for (const item of inventory) {
      totalUnits += Number(item.totalQty) || 0;
      damagedUnits += Number(item.damagedQty) || 0;
      issuedUnits += issuedMap[item.id] || 0;
    }
    const availableUnits = Math.max(0, totalUnits - damagedUnits - issuedUnits);
    return {
      types: inventory.length,
      totalUnits,
      availableUnits,
      issuedUnits,
      damagedUnits,
    };
  }, [inventory, issuedMap]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      if (typeFilter && (item.itemType || 'Non-Consumable') !== typeFilter) return false;
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.location || '').toLowerCase().includes(q) ||
        (item.billNo || '').toLowerCase().includes(q) ||
        (item.vendor || '').toLowerCase().includes(q)
      );
    });
  }, [inventory, search, typeFilter, categoryFilter]);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((loan) => {
      if (!q) return true;
      return (
        (loan.itemName || '').toLowerCase().includes(q) ||
        (loan.borrowerName || '').toLowerCase().includes(q) ||
        (loan.rollNo || '').toLowerCase().includes(q) ||
        (loan.purpose || '').toLowerCase().includes(q)
      );
    });
  }, [loans, search]);

  const openAddItem = () => {
    setFormName('');
    setFormType('Non-Consumable');
    setFormCat(INVENTORY_CATEGORIES[0]);
    setFormTotal(10);
    setFormDamaged(0);
    setFormLocation('');
    setFormPurchaseDate(new Date().toISOString().slice(0, 10));
    setFormBillNo('');
    setFormBillUrl('');
    setFormVendor('');
    setFormTotalPrice('');
    setFormAmcExpiry('');
    setFormAllowIssue(false);
    setItemModal({ open: true, item: null });
  };

  const openEditItem = (item) => {
    setFormName(item.name || '');
    setFormType(item.itemType || 'Non-Consumable');
    setFormCat(item.category || INVENTORY_CATEGORIES[0]);
    setFormTotal(item.totalQty ?? 0);
    setFormDamaged(item.damagedQty ?? 0);
    setFormLocation(item.location || '');
    setFormPurchaseDate(item.purchaseDate || '');
    setFormBillNo(item.billNo || '');
    setFormBillUrl(item.billUrl || '');
    setFormVendor(item.vendor || '');
    const { grandTotal } = computeItemPricing(item);
    setFormTotalPrice(grandTotal > 0 ? String(grandTotal) : '');
    setFormAmcExpiry(item.amcExpiryDate || '');
    setFormAllowIssue(Boolean(item.allowIssue));
    setItemModal({ open: true, item });
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!canEdit || !formName.trim()) return;
    const total = Math.max(0, Number(formTotal) || 0);
    const damaged = Math.min(total, Math.max(0, Number(formDamaged) || 0));
    const totalPrice = Math.max(0, parseFloat(formTotalPrice) || 0);
    const unitPrice = total > 0 ? totalPrice / total : 0;
    const now = new Date().toISOString();

    const payload = {
      name: formName.trim(),
      itemType: formType,
      category: formCat,
      totalQty: total,
      damagedQty: damaged,
      location: formLocation.trim(),
      purchaseDate: formPurchaseDate || '',
      billNo: formBillNo.trim(),
      billUrl: safeHttpUrl(formBillUrl),
      vendor: formVendor.trim(),
      totalPrice,
      unitPrice,
      amcExpiryDate: formAmcExpiry || '',
      allowIssue: Boolean(formAllowIssue),
      updatedAt: now,
    };

    const getBatches = (it) => {
      if (Array.isArray(it.purchaseHistory) && it.purchaseHistory.length > 0) {
        return it.purchaseHistory;
      }
      return [
        {
          id: `bat_init_${it.id || Date.now()}`,
          purchaseDate: it.purchaseDate || '',
          billNo: it.billNo || '',
          billUrl: it.billUrl || '',
          vendor: it.vendor || '',
          qty: Number(it.totalQty) || 0,
          totalPrice: computeItemPricing(it).grandTotal,
          addedAt: it.updatedAt || now,
        },
      ];
    };

    let nextInventory;
    let toastMsg = itemModal.item ? 'Component updated.' : 'Component added to stock.';
    if (itemModal.item) {
      nextInventory = inventory.map((it) =>
        it.id === itemModal.item.id ? { ...it, ...payload } : it
      );
    } else {
      const existingIdx = inventory.findIndex(
        (it) =>
          (it.name || '').trim().toLowerCase() === payload.name.toLowerCase() &&
          (it.itemType || 'Non-Consumable') === payload.itemType
      );
      if (existingIdx >= 0) {
        const ex = inventory[existingIdx];
        const nextQty = (Number(ex.totalQty) || 0) + total;
        const nextDamaged = Math.min(nextQty, (Number(ex.damagedQty) || 0) + damaged);
        const nextTotalPrice = computeItemPricing(ex).grandTotal + totalPrice;
        const nextUnitPrice = nextQty > 0 ? nextTotalPrice / nextQty : 0;
        const newBatch = {
          id: `bat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          purchaseDate: payload.purchaseDate,
          billNo: payload.billNo,
          billUrl: payload.billUrl,
          vendor: payload.vendor,
          qty: total,
          totalPrice,
          addedAt: now,
        };
        nextInventory = inventory.map((it, idx) =>
          idx === existingIdx
            ? {
                ...it,
                totalQty: nextQty,
                damagedQty: nextDamaged,
                totalPrice: nextTotalPrice,
                unitPrice: nextUnitPrice,
                purchaseDate: payload.purchaseDate || it.purchaseDate,
                billNo: payload.billNo || it.billNo,
                billUrl: payload.billUrl || it.billUrl,
                vendor: payload.vendor || it.vendor,
                purchaseHistory: [newBatch, ...getBatches(ex)],
                updatedAt: now,
              }
            : it
        );
        toastMsg = `Merged new purchase (+${total}) into "${ex.name}" (Total: ${nextQty})!`;
      } else {
        nextInventory = [
          {
            id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...payload,
            purchaseHistory: [
              {
                id: `bat_${Date.now()}`,
                purchaseDate: payload.purchaseDate,
                billNo: payload.billNo,
                billUrl: payload.billUrl,
                vendor: payload.vendor,
                qty: total,
                totalPrice,
                addedAt: now,
              },
            ],
          },
          ...inventory,
        ];
      }
    }
    onSaveInventory(nextInventory, loans);
    setItemModal({ open: false, item: null });
    onToast(toastMsg);
  };

  const openBatchModal = (item) => {
    setBatchQty(1);
    setBatchDate(new Date().toISOString().slice(0, 10));
    setBatchBillNo('');
    setBatchBillUrl('');
    setBatchVendor('');
    setBatchPrice('');
    setBatchModal({ open: true, item });
  };

  const handleAddPurchaseBatch = (e) => {
    e.preventDefault();
    const item = batchModal.item;
    if (!canEdit || !item) return;
    const addQty = Math.max(1, Number(batchQty) || 1);
    const addPrice = Math.max(0, parseFloat(batchPrice) || 0);
    const now = new Date().toISOString();

    const prevBatches =
      Array.isArray(item.purchaseHistory) && item.purchaseHistory.length > 0
        ? item.purchaseHistory
        : [
            {
              id: `bat_init_${item.id}`,
              purchaseDate: item.purchaseDate || '',
              billNo: item.billNo || '',
              billUrl: item.billUrl || '',
              vendor: item.vendor || '',
              qty: Number(item.totalQty) || 0,
              totalPrice: computeItemPricing(item).grandTotal,
              addedAt: item.updatedAt || now,
            },
          ];

    const newBatch = {
      id: `bat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      purchaseDate: batchDate || '',
      billNo: batchBillNo.trim(),
      billUrl: safeHttpUrl(batchBillUrl),
      vendor: batchVendor.trim(),
      qty: addQty,
      totalPrice: addPrice,
      addedAt: now,
    };

    const nextQty = (Number(item.totalQty) || 0) + addQty;
    const nextTotalPrice = computeItemPricing(item).grandTotal + addPrice;
    const nextUnitPrice = nextQty > 0 ? nextTotalPrice / nextQty : 0;

    const updatedItem = {
      ...item,
      totalQty: nextQty,
      totalPrice: nextTotalPrice,
      unitPrice: nextUnitPrice,
      purchaseDate: newBatch.purchaseDate || item.purchaseDate,
      billNo: newBatch.billNo || item.billNo,
      billUrl: newBatch.billUrl || item.billUrl,
      vendor: newBatch.vendor || item.vendor,
      purchaseHistory: [newBatch, ...prevBatches],
      updatedAt: now,
    };

    const nextInventory = inventory.map((it) => (it.id === item.id ? updatedItem : it));
    onSaveInventory(nextInventory, loans);
    setBatchModal({ open: true, item: updatedItem });
    setBatchQty(1);
    setBatchBillNo('');
    setBatchBillUrl('');
    setBatchVendor('');
    setBatchPrice('');
    onToast(`Added +${addQty} × "${item.name}" purchase batch (Total: ${nextQty})!`);
  };

  const handleDeleteItem = (item) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete "${item.name}" from inventory?`)) return;
    const nextInventory = inventory.filter((it) => it.id !== item.id);
    setSelectedIds((prev) => prev.filter((id) => id !== item.id));
    onSaveInventory(nextInventory, loans);
    onToast(`Removed "${item.name}".`);
  };

  const handleDeleteSelected = () => {
    if (!canEdit || selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected component(s) from inventory?`)) {
      return;
    }
    const delSet = new Set(selectedIds);
    const nextInventory = inventory.filter((it) => !delSet.has(it.id));
    setSelectedIds([]);
    onSaveInventory(nextInventory, loans);
    onToast(`Deleted ${delSet.size} component(s).`);
  };

  const handleCondemnItem = (item) => {
    if (!canEdit || !onSaveCondemned) return;
    const maxQty = Number(item.totalQty) || 0;
    if (maxQty <= 0) {
      onToast('No units available to condemn.');
      return;
    }
    setCondemnQty(maxQty);
    setCondemnReason('Beyond Economical Repair');
    setCondemnDisposalMode('E-Waste');
    setCondemnSanctionOrder('');
    setCondemnRealized('0');
    setCondemnModal({ open: true, item });
  };

  const handleCondemnSubmit = (e) => {
    e.preventDefault();
    const item = condemnModal.item;
    if (!canEdit || !onSaveCondemned || !item) return;
    const maxQty = Number(item.totalQty) || 0;
    const qty = Math.min(maxQty, Math.max(1, Number(condemnQty) || 1));
    const realizedAmount = Math.max(0, parseFloat(condemnRealized) || 0);

    const { unitPrice } = computeItemPricing(item);
    const entry = {
      id: `dead_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: item.name,
      itemType: item.itemType || 'Non-Consumable',
      category: item.category || 'Other',
      billNo: item.billNo || '',
      purchaseDate: item.purchaseDate || '',
      qty,
      unitPrice,
      totalValue: qty * unitPrice,
      reason: condemnReason.trim() || 'Beyond Economical Repair',
      disposalMode: condemnDisposalMode,
      sanctionOrder: condemnSanctionOrder.trim(),
      realizedAmount,
      condemnedAt: new Date().toISOString(),
      condemnedBy: ownerName || 'Lab In-Charge',
    };

    const remainingQty = maxQty - qty;
    const nextInventory =
      remainingQty > 0
        ? inventory.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  totalQty: remainingQty,
                  damagedQty: Math.min(remainingQty, Number(it.damagedQty) || 0),
                  totalPrice: remainingQty * unitPrice,
                }
              : it
          )
        : inventory.filter((it) => it.id !== item.id);

    onSaveInventory(nextInventory, loans);
    onSaveCondemned([entry, ...condemnedItems]);
    setCondemnModal({ open: false, item: null });
    onToast(`Moved ${qty} × "${item.name}" to Condemned / Dead Stock Register!`);
  };

  const handleQuickAdjust = (item, field, delta) => {
    if (!canEdit) return;
    const currentTotal = Number(item.totalQty) || 0;
    const currentDamaged = Number(item.damagedQty) || 0;
    let nextTotal = currentTotal;
    let nextDamaged = currentDamaged;

    if (field === 'totalQty') {
      nextTotal = Math.max(0, currentTotal + delta);
      if (nextDamaged > nextTotal) nextDamaged = nextTotal;
    } else if (field === 'damagedQty') {
      nextDamaged = Math.min(currentTotal, Math.max(0, currentDamaged + delta));
    }

    if (nextTotal === currentTotal && nextDamaged === currentDamaged) return;
    const now = new Date().toISOString();
    const nextInventory = inventory.map((it) =>
      it.id === item.id
        ? { ...it, totalQty: nextTotal, damagedQty: nextDamaged, updatedAt: now }
        : it
    );
    onSaveInventory(nextInventory, loans);
  };

  const handleQuickLocationSave = (item) => {
    if (!canEdit) return;
    const trimmed = editingLocVal.trim();
    setEditingLocId(null);
    if (trimmed === (item.location || '')) return;
    const nextInventory = inventory.map((it) =>
      it.id === item.id
        ? { ...it, location: trimmed, updatedAt: new Date().toISOString() }
        : it
    );
    onSaveInventory(nextInventory, loans);
    onToast(`Location updated for ${item.name}.`);
  };

  const handleToggleAllowIssue = (item) => {
    if (!canEdit) return;
    const nextVal = !item.allowIssue;
    const nextInventory = inventory.map((it) =>
      it.id === item.id
        ? { ...it, allowIssue: nextVal, updatedAt: new Date().toISOString() }
        : it
    );
    onSaveInventory(nextInventory, loans);
    onToast(
      nextVal
        ? `"${item.name}" is now Issuable to students/faculty.`
        : `"${item.name}" is now Restricted.`
    );
  };

  const openIssueModal = (item) => {
    if (!item.allowIssue) {
      onToast('This item is restricted by Lab Owner and cannot be issued.');
      return;
    }
    const issued = issuedMap[item.id] || 0;
    const avail = Math.max(0, (item.totalQty || 0) - (item.damagedQty || 0) - issued);
    if (avail <= 0) {
      onToast('No available units left.');
      return;
    }
    setBorrowerName(!canEdit ? userProfile?.name || user?.displayName || '' : '');
    setRollNo(!canEdit ? userProfile?.rollNo || '' : '');
    setPhone(!canEdit ? userProfile?.phone || '' : '');
    setBorrowerEmail(!canEdit ? userProfile?.email || user?.email || '' : '');
    setPurpose('');
    setIssueQty(1);
    setDueDate('');
    setIssueModal({ open: true, item });
  };

  const handleIssueSubmit = (e) => {
    e.preventDefault();
    if (!issueModal.item) return;
    const item = issueModal.item;
    const issued = issuedMap[item.id] || 0;
    const avail = Math.max(0, (item.totalQty || 0) - (item.damagedQty || 0) - issued);
    const qty = Math.max(1, Math.min(avail, Number(issueQty) || 1));

    if (!canEdit) {
      if (!user || !onSubmitRequest) return;
      onSubmitRequest(
        [{ itemId: item.id, itemName: item.name, qty }],
        {
          borrowerName: borrowerName.trim(),
          rollNo: rollNo.trim().toUpperCase(),
          phone: phone.trim(),
          email: borrowerEmail.trim() || user.email || '',
          dueDate: dueDate || '',
          purpose: purpose.trim(),
        }
      );
      setIssueModal({ open: false, item: null });
      return;
    }

    const newLoan = {
      id: `loan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      itemId: item.id,
      itemName: item.name,
      qty,
      borrowerName: borrowerName.trim(),
      rollNo: rollNo.trim().toUpperCase(),
      phone: phone.trim(),
      email: borrowerEmail.trim(),
      purpose: purpose.trim(),
      issuedAt: new Date().toISOString(),
      dueDate: dueDate || '',
      status: 'issued',
      returnedAt: null,
      issuedBy: ownerName || 'Lab In-Charge',
    };

    onSaveInventory(inventory, [newLoan, ...loans]);
    setIssueModal({ open: false, item: null });
    onToast(`Issued ${qty} × ${item.name} to ${newLoan.borrowerName}.`);
  };

  const toggleKitItem = (item, avail) => {
    if (!canEdit && !user) return;
    if (!item.allowIssue) {
      onToast('This item is restricted by Lab Owner and cannot be issued.');
      return;
    }
    setKitCart((prev) => {
      const exists = prev.some((c) => c.itemId === item.id);
      if (exists) return prev.filter((c) => c.itemId !== item.id);
      if (avail <= 0) {
        onToast('No available units left.');
        return prev;
      }
      return [...prev, { itemId: item.id, itemName: item.name, qty: 1, maxAvail: avail }];
    });
  };

  const updateKitQty = (itemId, nextQty) => {
    setKitCart((prev) =>
      prev.map((c) =>
        c.itemId === itemId
          ? { ...c, qty: Math.max(1, Math.min(c.maxAvail, Number(nextQty) || 1)) }
          : c
      )
    );
  };

  const openKitCheckout = () => {
    setBorrowerName(!canEdit ? userProfile?.name || user?.displayName || '' : '');
    setRollNo(!canEdit ? userProfile?.rollNo || '' : '');
    setPhone(!canEdit ? userProfile?.phone || '' : '');
    setBorrowerEmail(!canEdit ? userProfile?.email || user?.email || '' : '');
    setPurpose('');
    setDueDate('');
    setKitModalOpen(true);
  };

  const handleKitIssueSubmit = (e) => {
    e.preventDefault();
    if (kitCart.length === 0) return;

    if (!canEdit) {
      if (!user || !onSubmitRequest) return;
      onSubmitRequest(
        kitCart.map((c) => ({ itemId: c.itemId, itemName: c.itemName, qty: c.qty })),
        {
          borrowerName: borrowerName.trim(),
          rollNo: rollNo.trim().toUpperCase(),
          phone: phone.trim(),
          email: borrowerEmail.trim() || user.email || '',
          dueDate: dueDate || '',
          purpose: purpose.trim() ? `[Kit] ${purpose.trim()}` : '[Project Kit]',
        }
      );
      setKitCart([]);
      setKitModalOpen(false);
      return;
    }

    const now = new Date().toISOString();
    const kitTag = purpose.trim() ? `[Kit] ${purpose.trim()}` : '[Project Kit]';
    const newLoans = kitCart.map((c, idx) => ({
      id: `loan_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      itemId: c.itemId,
      itemName: c.itemName,
      qty: c.qty,
      borrowerName: borrowerName.trim(),
      rollNo: rollNo.trim().toUpperCase(),
      phone: phone.trim(),
      email: borrowerEmail.trim(),
      purpose: kitTag,
      issuedAt: now,
      dueDate: dueDate || '',
      status: 'issued',
      returnedAt: null,
      issuedBy: ownerName || 'Lab In-Charge',
    }));
    onSaveInventory(inventory, [...newLoans, ...loans]);
    setKitCart([]);
    setKitModalOpen(false);
    onToast(`Issued Project Kit (${newLoans.length} items) to ${borrowerName.trim()}!`);
  };

  const buildWhatsAppUrl = (loan) => {
    const digits = String(loan.phone || '').replace(/\D/g, '');
    const intl = digits.length >= 10 ? (digits.length === 10 ? `91${digits}` : digits) : '';
    const text = `Hi ${loan.borrowerName || 'Student'}, reminder from ${
      labName || 'LNMIIT Lab'
    }: Please return ${loan.qty} x ${loan.itemName}${
      loan.dueDate ? ` (Due: ${loan.dueDate})` : ''
    }. Thank you!`;
    return intl
      ? `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const buildEmailUrl = (loan) => {
    const subject = `Return Reminder: ${loan.qty} x ${loan.itemName} (${labName || 'LNMIIT Lab'})`;
    const body = `Hi ${loan.borrowerName || 'Student'},\n\nThis is a reminder from ${
      labName || 'LNMIIT Lab'
    } to return ${loan.qty} x ${loan.itemName}${
      loan.dueDate ? ` (Due Date: ${loan.dueDate})` : ''
    }.\n\nThank you,\n${ownerName || 'Lab In-Charge'}`;
    const to = encodeURIComponent(loan.email || '');
    const authParam = ownerEmail ? `authuser=${encodeURIComponent(ownerEmail)}&` : '';
    return `https://mail.google.com/mail/?${authParam}view=cm&fs=1&to=${to}&su=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleReturnLoan = (loan, markDamaged = false) => {
    if (!canEdit) return;
    const now = new Date().toISOString();
    const nextLoans = loans.map((l) =>
      l.id === loan.id
        ? { ...l, status: markDamaged ? 'damaged' : 'returned', returnedAt: now }
        : l
    );
    let nextInventory = inventory;
    if (markDamaged) {
      nextInventory = inventory.map((it) =>
        it.id === loan.itemId
          ? {
              ...it,
              damagedQty: Math.min(it.totalQty || 0, (it.damagedQty || 0) + (loan.qty || 1)),
              updatedAt: now,
            }
          : it
      );
    }
    onSaveInventory(nextInventory, nextLoans);
    onToast(
      markDamaged
        ? `Marked ${loan.itemName} (${loan.qty}) as damaged.`
        : `Returned ${loan.qty} × ${loan.itemName}.`
    );
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canEdit) return;
    try {
      const items = parseInventoryExcel(await file.arrayBuffer());
      const nextInventory = [...inventory];
      let updatedCount = 0;
      let addedCount = 0;

      let mergedBatchCount = 0;
      const now = new Date().toISOString();

      for (const incoming of items) {
        const keyName = incoming.name.trim().toLowerCase();
        const keyType = incoming.itemType || 'Non-Consumable';
        const idx = nextInventory.findIndex(
          (ex) =>
            (ex.name || '').trim().toLowerCase() === keyName &&
            (ex.itemType || 'Non-Consumable') === keyType
        );
        if (idx >= 0) {
          const ex = nextInventory[idx];
          const isNewPurchase =
            (incoming.purchaseDate && incoming.purchaseDate !== (ex.purchaseDate || '')) ||
            (incoming.billNo && incoming.billNo !== (ex.billNo || ''));

          if (isNewPurchase && (Number(incoming.totalQty) || 0) > 0) {
            const prevBatches =
              Array.isArray(ex.purchaseHistory) && ex.purchaseHistory.length > 0
                ? ex.purchaseHistory
                : [
                    {
                      id: `bat_init_${ex.id}`,
                      purchaseDate: ex.purchaseDate || '',
                      billNo: ex.billNo || '',
                      billUrl: ex.billUrl || '',
                      vendor: ex.vendor || '',
                      qty: Number(ex.totalQty) || 0,
                      totalPrice: computeItemPricing(ex).grandTotal,
                      addedAt: ex.updatedAt || now,
                    },
                  ];
            const addQty = Number(incoming.totalQty) || 0;
            const addPrice = computeItemPricing(incoming).grandTotal;
            const nextQty = (Number(ex.totalQty) || 0) + addQty;
            const nextDamaged = Math.min(
              nextQty,
              (Number(ex.damagedQty) || 0) + (Number(incoming.damagedQty) || 0)
            );
            const nextTotalPrice = computeItemPricing(ex).grandTotal + addPrice;
            const nextUnitPrice = nextQty > 0 ? nextTotalPrice / nextQty : 0;
            const newBatch = {
              id: `bat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              purchaseDate: incoming.purchaseDate || '',
              billNo: incoming.billNo || '',
              billUrl: incoming.billUrl || '',
              vendor: incoming.vendor || '',
              qty: addQty,
              totalPrice: addPrice,
              addedAt: now,
            };
            nextInventory[idx] = {
              ...ex,
              totalQty: nextQty,
              damagedQty: nextDamaged,
              totalPrice: nextTotalPrice,
              unitPrice: nextUnitPrice,
              purchaseDate: incoming.purchaseDate || ex.purchaseDate,
              billNo: incoming.billNo || ex.billNo,
              billUrl: incoming.billUrl || ex.billUrl,
              vendor: incoming.vendor || ex.vendor,
              purchaseHistory: [newBatch, ...prevBatches],
              updatedAt: now,
            };
            mergedBatchCount++;
          } else {
            nextInventory[idx] = {
              ...incoming,
              id: ex.id,
              purchaseHistory: ex.purchaseHistory || undefined,
            };
            updatedCount++;
          }
        } else {
          const initPrice = computeItemPricing(incoming).grandTotal;
          nextInventory.unshift({
            ...incoming,
            purchaseHistory: [
              {
                id: `bat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                purchaseDate: incoming.purchaseDate || '',
                billNo: incoming.billNo || '',
                billUrl: incoming.billUrl || '',
                vendor: incoming.vendor || '',
                qty: Number(incoming.totalQty) || 0,
                totalPrice: initPrice,
                addedAt: now,
              },
            ],
          });
          addedCount++;
        }
      }

      onSaveInventory(nextInventory, loans);
      onToast(
        `Imported ${items.length} item(s): ${addedCount} added, ${mergedBatchCount} new batch(es) merged, ${updatedCount} updated!`
      );
    } catch (err) {
      console.error('Inventory Excel error:', err);
      onToast(err?.message || 'Could not parse Excel file.');
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Component Types', value: stats.types, color: 'text-[#333545]' },
          { label: 'Total Units', value: stats.totalUnits, color: 'text-[#1F2533]' },
          { label: 'Available Now', value: stats.availableUnits, color: 'text-[#1EA83C]' },
          { label: 'Currently Issued', value: stats.issuedUnits, color: 'text-amber-600' },
          { label: 'Damaged', value: stats.damagedUnits, color: 'text-[#F84464]' },
        ].map((card, idx) => (
          <div
            key={card.label}
            className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
              idx === 0 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {card.label}
            </span>
            <div className={`mt-1.5 text-2xl font-bold font-mono ${card.color}`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Log & PDF Export Period Filter (Right before Registers & PDFs) */}
      {canEdit && exportFilter && onExportFilterChange && (
        <ExportFilterBar value={exportFilter} onChange={onExportFilterChange} />
      )}

      {/* Controls Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F5F5FA] border border-slate-200">
              <button
                type="button"
                onClick={() => setSubTab('stock')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  subTab === 'stock'
                    ? 'bg-white text-[#F84464] shadow-sm'
                    : 'text-slate-600 hover:text-[#1F2533]'
                }`}
              >
                Stock Catalog ({inventory.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('loans')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  subTab === 'loans'
                    ? 'bg-white text-[#F84464] shadow-sm'
                    : 'text-slate-600 hover:text-[#1F2533]'
                }`}
              >
                Issue / Return ({loans.filter((l) => l.status === 'issued').length} active)
              </button>
              <button
                type="button"
                onClick={() => setSubTab('deadstock')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  subTab === 'deadstock'
                    ? 'bg-white text-[#F84464] shadow-sm'
                    : 'text-slate-600 hover:text-[#1F2533]'
                }`}
              >
                Dead Stock ({condemnedItems.length})
              </button>
              {user && (
                <button
                  type="button"
                  onClick={() => setSubTab('requests')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    subTab === 'requests'
                      ? 'bg-white text-[#F84464] shadow-sm'
                      : 'text-slate-600 hover:text-[#1F2533]'
                  }`}
                >
                  <span>{canEdit ? 'Requests' : 'My Requests'}</span>
                  {requests.filter((r) => r.status === 'pending').length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] font-mono leading-none">
                      {requests.filter((r) => r.status === 'pending').length}
                    </span>
                  )}
                </button>
              )}
            </div>

            {!canEdit && user && kitCart.length > 0 && (
              <button
                type="button"
                onClick={openKitCheckout}
                className="px-3.5 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm ring-2 ring-[#F84464]/50"
              >
                <ShoppingCart className="w-3.5 h-3.5 text-[#F84464]" />
                Request Kit ({kitCart.length})
              </button>
            )}

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={openAddItem}
                  className="px-3.5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Component
                </button>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="px-3 py-2 rounded-lg border border-rose-300 bg-[#FFF0F3] hover:bg-rose-100 text-xs font-semibold text-[#D91B42] flex items-center gap-1.5 shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Selected ({selectedIds.length})
                  </button>
                )}
                {kitCart.length > 0 && (
                  <button
                    type="button"
                    onClick={openKitCheckout}
                    className="px-3.5 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm ring-2 ring-[#F84464]/50"
                  >
                    <ShoppingCart className="w-3.5 h-3.5 text-[#F84464]" />
                    Issue Kit ({kitCart.length})
                  </button>
                )}
                <ActionMenu
                  label="Registers & PDFs"
                  icon={Download}
                  variant="dark"
                  align="left"
                  title="Download Excel & Official PDF Registers"
                  items={[
                    { heading: 'Excel Exports' },
                    {
                      label: 'Stock Catalog (Excel)',
                      icon: FileSpreadsheet,
                      onClick: () => {
                        const csv = buildInventoryStockCsv(inventory, issuedMap, exportFilter);
                        if (!csv) {
                          onToast('No components match the selected export period.');
                          return;
                        }
                        downloadFile(
                          `${(labName || 'lab').replace(/\s+/g, '-').toLowerCase()}-iot-stock.csv`,
                          'text/csv;charset=utf-8',
                          csv
                        );
                        onToast('Stock catalog downloaded for Excel.');
                      },
                    },
                    {
                      label: 'Issue / Return Register (Excel)',
                      icon: FileSpreadsheet,
                      onClick: () => {
                        const csv = buildInventoryLoansCsv(loans, canEdit, exportFilter);
                        if (!csv) {
                          onToast('No issue/return records match the selected export period.');
                          return;
                        }
                        downloadFile(
                          `${(labName || 'lab').replace(/\s+/g, '-').toLowerCase()}-iot-register.csv`,
                          'text/csv;charset=utf-8',
                          csv
                        );
                        onToast('Issue/Return register downloaded for Excel.');
                      },
                    },
                    { heading: 'Official PDF Registers' },
                    {
                      label: 'Consumable Register (PDF)',
                      icon: Download,
                      onClick: () => {
                        const ok = downloadStockRegisterPdf(lab || { name: labName }, inventory, issuedMap, 'Consumable', exportFilter);
                        if (!ok) onToast('No Consumable items match the selected period.');
                        else onToast('Consumable Stock Register (PDF) downloaded!');
                      },
                    },
                    {
                      label: 'Non-Consumable Register (PDF)',
                      icon: Download,
                      onClick: () => {
                        const ok = downloadStockRegisterPdf(lab || { name: labName }, inventory, issuedMap, 'Non-Consumable', exportFilter);
                        if (!ok) onToast('No Non-Consumable items match the selected period.');
                        else onToast('Non-Consumable Stock Register (PDF) downloaded!');
                      },
                    },
                    {
                      label: 'Combined Stock Register (PDF)',
                      icon: Download,
                      onClick: () => {
                        const ok = downloadStockRegisterPdf(lab || { name: labName }, inventory, issuedMap, 'all', exportFilter);
                        if (!ok) onToast('No stock items match the selected period.');
                        else onToast('Complete Combined Stock Register (PDF) downloaded!');
                      },
                    },
                    {
                      label: 'Issue / Return Register (PDF)',
                      icon: Download,
                      onClick: () => {
                        const ok = downloadIssueRegisterPdf(lab || { name: labName }, loans, canEdit, exportFilter);
                        if (!ok) onToast('No issue/return records match the selected period.');
                        else onToast('Official Issue/Return Register (PDF) downloaded!');
                      },
                    },
                    {
                      label: 'Dead Stock Register (PDF)',
                      icon: Download,
                      onClick: () => {
                        const ok = downloadDeadStockRegisterPdf(lab || { name: labName }, condemnedItems);
                        if (!ok) onToast('No condemned / dead stock items yet.');
                        else onToast('Dead Stock Write-Off Register (PDF) downloaded!');
                      },
                    },
                    { heading: 'Storage Rack QR Labels' },
                    {
                      label: 'Rack QR Stickers (PDF)',
                      icon: QrCode,
                      onClick: () => {
                        const ok = downloadRackQrStickersPdf(
                          lab || { id: lab?.id || 'lab', name: labName },
                          inventory,
                          issuedMap,
                          window.location.origin
                        );
                        if (!ok) onToast('Add inventory items first to generate Rack QR Stickers.');
                        else onToast('Storage Rack QR Stickers (PDF) downloaded!');
                      },
                    },
                  ]}
                />
                <ActionMenu
                  label="Bulk Import"
                  icon={Upload}
                  variant="light"
                  align="left"
                  title="Upload Inventory Excel or Download Template"
                  items={[
                    {
                      label: 'Upload Excel (.xlsx / .csv)',
                      icon: Upload,
                      onClick: () => excelInputRef.current?.click(),
                    },
                    {
                      label: 'Download Sample Template',
                      icon: Download,
                      onClick: () => {
                        downloadFile(
                          'iot-inventory-template.csv',
                          'text/csv;charset=utf-8',
                          buildInventoryTemplateCsv()
                        );
                        onToast('Lab Inventory template downloaded.');
                      },
                    },
                  ]}
                />
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleExcelUpload}
                />
              </>
            )}
          </div>

          <div className="relative flex-1 min-w-[210px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                subTab === 'stock'
                  ? 'Search ESP32, sensor, rack...'
                  : 'Search student, roll no, item...'
              }
              className="w-full pl-10 pr-3 py-2 rounded-lg border border-slate-200 bg-[#F5F5FA] text-sm text-[#1F2533] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
            />
          </div>
        </div>

        {subTab === 'stock' && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                Type:
              </span>
              {['', ...ITEM_TYPES].map((t) => (
                <button
                  key={t || 'all'}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    typeFilter === t
                      ? 'bg-[#333545] text-white border-[#333545]'
                      : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {t || 'All Types'}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('')}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  categoryFilter === ''
                    ? 'bg-[#333545] text-white border-[#333545]'
                    : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                All Categories
              </button>
              {INVENTORY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === cat ? '' : cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#F84464] text-white border-[#F84464]'
                      : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content Area */}
      {subTab === 'stock' ? (
        filteredItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-[#1F2533]">
              No IoT / Lab Components Found
            </p>
            <p className="text-xs text-slate-500">
              {canEdit
                ? 'Add components manually or upload an Excel sheet to track lab inventory.'
                : 'Lab In-Charge has not added any IoT components yet.'}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#333545] text-white text-[11px] uppercase tracking-wider">
                    {canEdit && (
                      <th className="py-2.5 px-2.5 border-r border-white/10 text-center w-9">
                        <input
                          type="checkbox"
                          checked={
                            filteredItems.length > 0 &&
                            filteredItems.every((it) => selectedIds.includes(it.id))
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIds(filteredItems.map((it) => it.id));
                            } else {
                              setSelectedIds([]);
                            }
                          }}
                          className="rounded border-slate-300 accent-[#F84464]"
                          title="Select all visible items"
                        />
                      </th>
                    )}
                    <th className="py-2.5 px-3 border-r border-white/10 text-center w-10">#</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Component Name</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Type</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Category</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Purchase &amp; Bill</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Rack / Location</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Total</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Available</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Issued</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Damaged</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Total Price</th>
                    {(canEdit || user) && <th className="py-2.5 px-3 text-center">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredItems.map((item, idx) => {
                    const issued = issuedMap[item.id] || 0;
                    const damaged = Number(item.damagedQty) || 0;
                    const total = Number(item.totalQty) || 0;
                    const avail = Math.max(0, total - damaged - issued);
                    const { unitPrice, grandTotal } = computeItemPricing(item);
                    const iType = item.itemType || 'Non-Consumable';
                    const isChecked = selectedIds.includes(item.id);

                    return (
                      <tr
                        key={item.id}
                        className={`${
                          isChecked
                            ? 'bg-[#FFF0F3]/60'
                            : idx % 2 === 0
                            ? 'bg-white'
                            : 'bg-[#F5F5FA]/70'
                        } hover:bg-[#FFF0F3]/40 transition-colors`}
                      >
                        {canEdit && (
                          <td className="py-2.5 px-2.5 border-r border-slate-200 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setSelectedIds((prev) =>
                                  prev.includes(item.id)
                                    ? prev.filter((x) => x !== item.id)
                                    : [...prev, item.id]
                                )
                              }
                              className="rounded border-slate-300 accent-[#F84464]"
                            />
                          </td>
                        )}
                        <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-[#1F2533]">
                          {item.name}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                              iType === 'Consumable'
                                ? 'bg-amber-50 text-amber-700 border-amber-300'
                                : 'bg-sky-50 text-sky-700 border-sky-300'
                            }`}
                          >
                            {iType}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5F5FA] text-slate-700 border border-slate-200 whitespace-nowrap">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-[11px] text-slate-600 whitespace-nowrap">
                          <div>{item.purchaseDate || '—'}</div>
                          {(item.billNo || item.vendor) && (
                            <div className="text-[10px] text-slate-400">
                              {[item.billNo, item.vendor].filter(Boolean).join(' · ')}
                            </div>
                          )}
                          {safeHttpUrl(item.billUrl) && (
                            <a
                              href={safeHttpUrl(item.billUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-sky-600 hover:text-sky-800 hover:underline mr-2"
                              title="Open scanned bill / invoice copy in Google Drive"
                            >
                              <ExternalLink className="w-3 h-3" />
                              View Bill
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openBatchModal(item)}
                            className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F5F5FA] border border-slate-200 hover:border-[#F84464] text-[10px] font-semibold text-[#333545]"
                            title="View purchase history or add a new purchase batch"
                          >
                            Batches ({Array.isArray(item.purchaseHistory) && item.purchaseHistory.length > 0 ? item.purchaseHistory.length : 1})
                          </button>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600">
                          {canEdit && editingLocId === item.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={editingLocVal}
                              onChange={(e) => setEditingLocVal(e.target.value)}
                              onBlur={() => handleQuickLocationSave(item)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleQuickLocationSave(item);
                                if (e.key === 'Escape') setEditingLocId(null);
                              }}
                              className="w-full min-w-[110px] px-2 py-0.5 rounded border border-[#F84464] bg-white text-xs text-[#1F2533] focus:outline-none"
                            />
                          ) : canEdit ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLocId(item.id);
                                setEditingLocVal(item.location || '');
                              }}
                              className="text-left hover:text-[#F84464] hover:underline"
                              title="Click to quick-edit location"
                            >
                              {item.location || '+ Add rack'}
                            </button>
                          ) : (
                            item.location || '—'
                          )}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#1F2533]">
                          {canEdit ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickAdjust(item, 'totalQty', -1)}
                                className="w-5 h-5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 leading-none"
                                title="Decrease Total Qty"
                              >
                                -
                              </button>
                              <span className="min-w-[22px] text-center">{total}</span>
                              <button
                                type="button"
                                onClick={() => handleQuickAdjust(item, 'totalQty', 1)}
                                className="w-5 h-5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 leading-none"
                                title="Increase Total Qty"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            total
                          )}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold">
                          <span
                            className={`px-2 py-0.5 rounded border ${
                              avail > 0
                                ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                                : 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/30'
                            }`}
                          >
                            {avail}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-amber-600">
                          {issued}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#D91B42]">
                          {canEdit ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickAdjust(item, 'damagedQty', -1)}
                                className="w-5 h-5 rounded border border-rose-200 bg-white hover:bg-[#FFF0F3] text-[#D91B42] leading-none"
                                title="Decrease Damaged Qty"
                              >
                                -
                              </button>
                              <span className="min-w-[22px] text-center">{damaged}</span>
                              <button
                                type="button"
                                onClick={() => handleQuickAdjust(item, 'damagedQty', 1)}
                                className="w-5 h-5 rounded border border-rose-200 bg-white hover:bg-[#FFF0F3] text-[#D91B42] leading-none"
                                title="Increase Damaged Qty"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            damaged
                          )}
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                          {grandTotal > 0 ? (
                            <div>
                              <div className="font-bold text-[#1F2533]">₹{grandTotal.toFixed(0)}</div>
                              <div className="text-[10px] text-slate-400">
                                ₹{unitPrice.toFixed(2)} / unit
                              </div>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        {(canEdit || user) && (
                          <td className="py-2 px-3">
                            <div className="flex items-center justify-center gap-1.5">
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleAllowIssue(item)}
                                  className={`px-2 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                                    item.allowIssue
                                      ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/40 hover:bg-emerald-100'
                                      : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                                  }`}
                                  title={
                                    item.allowIssue
                                      ? 'Allowed for student/faculty issue — click to restrict'
                                      : 'Restricted — click to allow issue/request'
                                  }
                                >
                                  {item.allowIssue ? 'Issuable ✓' : 'Restricted'}
                                </button>
                              )}
                              {item.allowIssue ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={avail <= 0 && !kitCart.some((c) => c.itemId === item.id)}
                                    onClick={() => toggleKitItem(item, avail)}
                                    className={`px-2 py-1 rounded text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                                      kitCart.some((c) => c.itemId === item.id)
                                        ? 'bg-[#333545] text-white border-[#333545]'
                                        : 'bg-white text-slate-700 border-slate-300 hover:border-[#333545] disabled:opacity-40'
                                    }`}
                                    title="Add/Remove from Project Kit Cart"
                                  >
                                    <ShoppingCart className="w-3 h-3" />
                                    {kitCart.some((c) => c.itemId === item.id) ? 'In Kit' : '+ Kit'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={avail <= 0}
                                    onClick={() => openIssueModal(item)}
                                    className="px-2.5 py-1 rounded bg-[#F84464] hover:bg-[#E03554] disabled:opacity-40 text-[11px] font-semibold text-white flex items-center gap-1"
                                  >
                                    {canEdit ? (
                                      <>
                                        <ArrowUpRight className="w-3 h-3" />
                                        Issue
                                      </>
                                    ) : (
                                      <>
                                        <Send className="w-3 h-3" />
                                        Request
                                      </>
                                    )}
                                  </button>
                                </>
                              ) : !canEdit ? (
                                <span
                                  className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-500"
                                  title="Restricted by Lab Owner"
                                >
                                  Restricted
                                </span>
                              ) : null}
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openBatchModal(item)}
                                    className="px-1.5 py-0.5 rounded border border-emerald-300 bg-emerald-50 text-[10px] font-bold text-[#1EA83C] hover:bg-emerald-100"
                                    title="Add new purchase batch (different date / bill) to this item"
                                  >
                                    + Stock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditItem(item)}
                                    className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    title="Edit component"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCondemnItem(item)}
                                    className="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-[10px] font-semibold text-amber-800 hover:bg-amber-100"
                                    title="Move to Condemned / Dead Stock Register"
                                  >
                                    Dead
                                  </button>
                                  {onTransferItem && allLabs.filter((l) => l.id !== lab?.id).length > 0 && avail > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const others = allLabs.filter((l) => l.id !== lab?.id);
                                        setTransferTargetLabId(others[0]?.id || '');
                                        setTransferQty(1);
                                        setTransferNote('');
                                        setTransferModal({ open: true, item });
                                      }}
                                      className="p-1 rounded border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                                      title="Transfer units to another lab"
                                    >
                                      <ArrowLeftRight className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteItem(item)}
                                    className="p-1 rounded border border-rose-200 bg-white text-[#D91B42] hover:bg-[#FFF0F3]"
                                    title="Delete component"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : subTab === 'deadstock' ? (
        condemnedItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-2">
            <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-[#1F2533]">No Condemned / Dead Stock Items</p>
            <p className="text-xs text-slate-500">
              Permanently damaged or obsolete items moved via &quot;Dead&quot; button appear here for audit write-off.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#333545] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3 border-r border-white/10 text-center w-10">#</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Item Name</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Type</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Bill / Purchase</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Qty</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Book Value</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Condition / Reason</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Disposal Mode</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Sanction Order</th>
                    <th className="py-2.5 px-3 border-r border-white/10 text-right">Realized</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Condemned Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {condemnedItems.map((it, idx) => (
                    <tr key={it.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5FA]/70'}>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-[#1F2533]">
                        {it.name}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200">{it.itemType}</td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-[11px] text-slate-500">
                        {[it.billNo, it.purchaseDate].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold">
                        {it.qty}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#D91B42]">
                        ₹{Number(it.totalValue || 0).toFixed(0)}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600">
                        {it.reason || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-[10px] font-bold text-amber-800">
                          {it.disposalMode || 'Pending'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-[11px] text-slate-600">
                        {it.sanctionOrder || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono text-[#1EA83C] font-bold">
                        ₹{Number(it.realizedAmount || 0).toFixed(0)}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-500">
                        {it.condemnedAt ? new Date(it.condemnedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : subTab === 'requests' ? (
        requests.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-2">
            <Send className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-[#1F2533]">
              {canEdit ? 'No Component Requests Yet' : 'You Have No Requests Yet'}
            </p>
            <p className="text-xs text-slate-500">
              {canEdit
                ? 'Student/Faculty component requests will appear here for approval.'
                : 'Go to Stock Catalog and click Request on any available component.'}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#333545] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3 border-r border-white/10 text-center w-10">#</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Requested Items</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Requester</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Roll No / Phone</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Purpose &amp; Due</th>
                    <th className="py-2.5 px-3 border-r border-white/10">Status</th>
                    {canEdit && <th className="py-2.5 px-3 text-center">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {requests.map((req, idx) => (
                    <tr
                      key={req.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5FA]/70'
                      } hover:bg-[#FFF0F3]/40 transition-colors`}
                    >
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-[#1F2533]">
                        {(req.items || []).map((it, i) => (
                          <div key={i}>
                            {it.qty} × {it.itemName}
                          </div>
                        ))}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <div className="font-semibold text-[#1F2533]">{req.borrowerName}</div>
                        <div className="text-[11px] text-slate-500">{req.requesterEmail}</div>
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-600">
                        <div>{req.rollNo || '—'}</div>
                        <div className="text-[11px]">{req.phone ? maskPhoneNumber(req.phone, canEdit) : '—'}</div>
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600">
                        <div>{req.purpose || '—'}</div>
                        {req.dueDate && (
                          <div className="text-[11px] text-slate-400">Due: {req.dueDate}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            req.status === 'approved'
                              ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                              : req.status === 'rejected'
                              ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40'
                              : 'bg-amber-50 text-amber-700 border-amber-400'
                          }`}
                        >
                          {req.status}
                        </span>
                        {req.rejectReason && (
                          <div className="mt-1 text-[10px] text-[#D91B42]">{req.rejectReason}</div>
                        )}
                      </td>
                      {canEdit && (
                        <td className="py-2 px-3">
                          {req.status === 'pending' ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onApproveRequest && onApproveRequest(req)}
                                className="px-2.5 py-1 rounded bg-[#1EA83C] hover:bg-emerald-700 text-[11px] font-semibold text-white flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const reason = window.prompt('Optional reject reason:', '') ?? null;
                                  if (reason !== null && onRejectRequest) {
                                    onRejectRequest(req, reason.trim());
                                  }
                                }}
                                className="px-2 py-1 rounded border border-rose-200 bg-[#FFF0F3] hover:bg-rose-100 text-[11px] font-semibold text-[#D91B42] flex items-center gap-1"
                              >
                                <XCircle className="w-3 h-3" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="block text-center text-[11px] text-slate-400">
                              {req.resolvedAt
                                ? new Date(req.resolvedAt).toLocaleDateString()
                                : 'Done'}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredLoans.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-2">
          <Clock className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#1F2533]">No Issue / Return Records</p>
          <p className="text-xs text-slate-500">
            Components issued to students or faculty will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#333545] text-white text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-3 border-r border-white/10 text-center w-10">#</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Component</th>
                  <th className="py-2.5 px-3 border-r border-white/10 text-right">Qty</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Borrower</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Roll No</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Phone</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Email</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Purpose</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Issued Date</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Due Date</th>
                  <th className="py-2.5 px-3 border-r border-white/10">Status</th>
                  {canEdit && <th className="py-2.5 px-3 text-center">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredLoans.map((loan, idx) => {
                  const isOverdue =
                    loan.status === 'issued' && loan.dueDate && loan.dueDate < todayStr;
                  return (
                    <tr
                      key={loan.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5FA]/70'
                      } hover:bg-[#FFF0F3]/40 transition-colors`}
                    >
                      <td className="py-2.5 px-3 border-r border-slate-200 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-[#1F2533] whitespace-nowrap">
                        {loan.itemName}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono font-bold text-[#1F2533]">
                        {loan.qty}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-[#1F2533] whitespace-nowrap">
                        {loan.borrowerName}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-600">
                        {loan.rollNo || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-600">
                        {loan.phone ? maskPhoneNumber(loan.phone, canEdit) : '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600">
                        {loan.email || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600 max-w-[180px] truncate">
                        {loan.purpose || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 text-slate-500 whitespace-nowrap">
                        {loan.issuedAt ? new Date(loan.issuedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                        {loan.dueDate || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border whitespace-nowrap ${
                            loan.status === 'returned'
                              ? 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                              : loan.status === 'damaged'
                              ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40'
                              : isOverdue
                              ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]'
                              : 'bg-amber-50 text-amber-700 border-amber-400'
                          }`}
                        >
                          {isOverdue ? 'Overdue' : loan.status}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="py-2 px-3">
                          {loan.status === 'issued' ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <a
                                href={buildWhatsAppUrl(loan)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                                  isOverdue
                                    ? 'bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-sm'
                                    : 'bg-emerald-50 border border-emerald-300 text-emerald-700 hover:bg-[#25D366] hover:text-white'
                                }`}
                                title={
                                  loan.phone
                                    ? 'Send WhatsApp return reminder'
                                    : 'Open WhatsApp with reminder message (select contact)'
                                }
                              >
                                <MessageCircle className="w-3 h-3" />
                                WhatsApp
                              </a>
                              <a
                                href={buildEmailUrl(loan)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded bg-sky-50 border border-sky-300 text-sky-700 hover:bg-sky-600 hover:text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                title={
                                  loan.email
                                    ? `Send Gmail reminder to ${loan.email}`
                                    : 'Open Gmail compose with reminder'
                                }
                              >
                                <Mail className="w-3 h-3" />
                                Email
                              </a>
                              <button
                                type="button"
                                onClick={() => handleReturnLoan(loan, false)}
                                className="px-2.5 py-1 rounded bg-[#1EA83C] hover:bg-emerald-700 text-[11px] font-semibold text-white flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Return
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReturnLoan(loan, true)}
                                className="px-2 py-1 rounded border border-rose-200 bg-[#FFF0F3] hover:bg-rose-100 text-[11px] font-semibold text-[#D91B42] flex items-center gap-1"
                              >
                                <AlertTriangle className="w-3 h-3" />
                                Damaged
                              </button>
                            </div>
                          ) : loan.status === 'damaged' ? (
                            <div className="flex flex-col items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const invItem = inventory.find((it) => it.id === loan.itemId);
                                  const defaultAmt = invItem
                                    ? computeItemPricing(invItem).unitPrice * (Number(loan.qty) || 1)
                                    : 0;
                                  const amtStr = window.prompt(
                                    `Enter Damage Recovery / Fine Amount (Rs.) for ${loan.borrowerName} (${loan.rollNo || 'Student'}):`,
                                    defaultAmt > 0 ? String(Math.round(defaultAmt)) : '0'
                                  );
                                  if (amtStr === null) return;
                                  const reasonStr = window.prompt(
                                    'Damage remarks / condition:',
                                    loan.purpose || 'Damaged during lab usage'
                                  );
                                  downloadDamageRecoverySlipPdf(lab || { name: labName, ownerName }, {
                                    borrowerName: loan.borrowerName,
                                    rollNo: loan.rollNo,
                                    itemName: loan.itemName,
                                    qty: loan.qty,
                                    recoveryAmount: Number(amtStr) || 0,
                                    reason: reasonStr || 'Damaged during lab usage',
                                    date: loan.returnedAt
                                      ? new Date(loan.returnedAt).toLocaleDateString('en-IN')
                                      : new Date().toLocaleDateString('en-IN'),
                                    kind: 'Component Loan',
                                  });
                                  onToast?.('Damage Recovery Slip (PDF) downloaded!');
                                }}
                                className="px-2.5 py-1 rounded bg-[#F84464] hover:bg-[#E03554] text-[10px] font-bold text-white flex items-center gap-1 shadow-sm whitespace-nowrap"
                                title="Download Official Student Damage Recovery / Fine Slip (PDF)"
                              >
                                <Download className="w-3 h-3" />
                                Recovery Slip (PDF)
                              </button>
                              <span className="text-[10px] text-slate-400">
                                {loan.returnedAt
                                  ? new Date(loan.returnedAt).toLocaleDateString()
                                  : 'Damaged'}
                              </span>
                            </div>
                          ) : (
                            <span className="block text-center text-[11px] text-slate-400">
                              {loan.returnedAt
                                ? new Date(loan.returnedAt).toLocaleDateString()
                                : 'Closed'}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Component Modal */}
      {itemModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
          onClick={() => setItemModal({ open: false, item: null })}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white">
              <h3 className="text-base font-bold">
                {itemModal.item ? 'Edit Component' : 'Add IoT / Lab Component'}
              </h3>
              <button
                type="button"
                onClick={() => setItemModal({ open: false, item: null })}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-6 space-y-3.5 max-h-[78vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Component Name *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. ESP32 DevKit V1 / HC-SR04"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Register Type *
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold text-[#1F2533]"
                  >
                    {ITEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Category
                  </label>
                  <select
                    value={formCat}
                    onChange={(e) => setFormCat(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  >
                    {INVENTORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Total Qty *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formTotal}
                    onChange={(e) => setFormTotal(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Damaged Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formDamaged}
                    onChange={(e) => setFormDamaged(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Rack / Box
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Rack A"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    value={formPurchaseDate}
                    onChange={(e) => setFormPurchaseDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Bill / Invoice No
                  </label>
                  <input
                    type="text"
                    value={formBillNo}
                    onChange={(e) => setFormBillNo(e.target.value)}
                    placeholder="e.g. INV-2026-101"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Bill / Invoice Copy (Google Drive Link)
                </label>
                <input
                  type="url"
                  maxLength={400}
                  value={formBillUrl}
                  onChange={(e) => setFormBillUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Vendor / Supplier
                </label>
                <input
                  type="text"
                  value={formVendor}
                  onChange={(e) => setFormVendor(e.target.value)}
                  placeholder="e.g. Robu.in / Local Store"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Total Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={formTotalPrice}
                    onChange={(e) => setFormTotalPrice(e.target.value)}
                    placeholder="e.g. 10500"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Warranty / AMC Expiry
                  </label>
                  <input
                    type="date"
                    value={formAmcExpiry}
                    onChange={(e) => setFormAmcExpiry(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F5F5FA] px-3 py-2 text-xs font-semibold text-[#1F2533] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formAllowIssue}
                  onChange={(e) => setFormAllowIssue(e.target.checked)}
                  className="rounded border-slate-300 accent-[#1EA83C]"
                />
                <span>Allow Student / Faculty Issue &amp; Request (Issuable)</span>
              </label>

              {(parseFloat(formTotalPrice) || 0) > 0 && (
                <div className="rounded-lg bg-emerald-50 border border-[#1EA83C]/30 px-3.5 py-2 text-xs flex items-center justify-between">
                  <span className="text-slate-600">
                    Auto-calculated Unit Price:
                  </span>
                  <strong className="font-mono text-[#1EA83C] text-sm">
                    ₹
                    {Number(formTotal) > 0
                      ? ((parseFloat(formTotalPrice) || 0) / Number(formTotal)).toFixed(2)
                      : '0.00'}{' '}
                    / unit
                  </strong>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setItemModal({ open: false, item: null })}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Component Modal */}
      {issueModal.open && issueModal.item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
          onClick={() => setIssueModal({ open: false, item: null })}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white">
              <div>
                <h3 className="text-base font-bold">
                  {canEdit ? 'Issue Component' : 'Request Component'}
                </h3>
                <p className="text-xs text-slate-300">{issueModal.item.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setIssueModal({ open: false, item: null })}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Student / Faculty Name *
                </label>
                <input
                  type="text"
                  required
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Roll No / ID
                  </label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="e.g. 22UCS001"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Email ID (for Email Reminder)
                </label>
                <input
                  type="email"
                  value={borrowerEmail}
                  onChange={(e) => setBorrowerEmail(e.target.value)}
                  placeholder="e.g. 22ucs001@lnmiit.ac.in"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={issueQty}
                    onChange={(e) => setIssueQty(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Return Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Project / Purpose
                </label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="e.g. IoT Smart Parking Project"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIssueModal({ open: false, item: null })}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white flex items-center gap-1.5"
                >
                  {canEdit ? (
                    <>
                      <ArrowUpRight className="w-4 h-4" />
                      Confirm Issue
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Request
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Multi-Item Project Kit Checkout Modal */}
      {kitModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
          onClick={() => setKitModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingCart className="w-5 h-5 text-[#F84464]" />
                <div>
                  <h3 className="text-base font-bold">
                    {canEdit ? 'Issue Project Kit' : 'Request Project Kit'}
                  </h3>
                  <p className="text-xs text-slate-300">{kitCart.length} component(s) selected</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setKitModalOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleKitIssueSubmit} className="overflow-y-auto p-6 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-[#F5F5FA] p-3 space-y-2 max-h-44 overflow-y-auto">
                {kitCart.map((c) => (
                  <div
                    key={c.itemId}
                    className="flex items-center justify-between gap-2 bg-white rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#1F2533] truncate">{c.itemName}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-400">Max {c.maxAvail}</span>
                      <input
                        type="number"
                        min={1}
                        max={c.maxAvail}
                        value={c.qty}
                        onChange={(e) => updateKitQty(c.itemId, e.target.value)}
                        className="w-14 px-2 py-1 rounded border border-slate-300 font-mono text-xs text-center"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setKitCart((prev) => prev.filter((x) => x.itemId !== c.itemId))
                        }
                        className="text-slate-400 hover:text-[#D91B42]"
                        title="Remove from kit"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Student / Faculty Name *
                </label>
                <input
                  type="text"
                  required
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Roll No / ID
                  </label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="e.g. 22UCS001"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Phone (for WhatsApp)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Email ID (for Email Reminder)
                </label>
                <input
                  type="email"
                  value={borrowerEmail}
                  onChange={(e) => setBorrowerEmail(e.target.value)}
                  placeholder="e.g. 22ucs001@lnmiit.ac.in"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Return Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Project / Purpose
                  </label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g. Smart Lab IoT"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setKitModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={kitCart.length === 0}
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] disabled:opacity-40 text-sm font-semibold text-white flex items-center gap-1.5"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {canEdit ? 'Confirm Kit Issue' : 'Submit Kit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {condemnModal.open && condemnModal.item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
          onClick={() => setCondemnModal({ open: false, item: null })}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white">
              <div>
                <h3 className="text-base font-bold">Condemn / Write-Off to Dead Stock</h3>
                <p className="text-xs text-slate-300">{condemnModal.item.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setCondemnModal({ open: false, item: null })}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCondemnSubmit} className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-500 mb-1">
                    Qty to Condemn (Max {condemnModal.item.totalQty || 0}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={condemnModal.item.totalQty || 1}
                    value={condemnQty}
                    onChange={(e) => setCondemnQty(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono font-bold text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-500 mb-1">
                    Disposal Mode
                  </label>
                  <select
                    value={condemnDisposalMode}
                    onChange={(e) => setCondemnDisposalMode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                  >
                    <option value="E-Waste">E-Waste</option>
                    <option value="Scrap / Auction">Scrap / Auction</option>
                    <option value="Write-Off / Destroyed">Write-Off / Destroyed</option>
                    <option value="Pending Disposal">Pending Disposal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">
                  Condition / Reason for Condemnation *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={condemnReason}
                  onChange={(e) => setCondemnReason(e.target.value)}
                  placeholder="e.g. Beyond Economical Repair / Obsolete"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-500 mb-1">
                    Sanction Order No. &amp; Date
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={condemnSanctionOrder}
                    onChange={(e) => setCondemnSanctionOrder(e.target.value)}
                    placeholder="e.g. LNMIIT/2026/04"
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-500 mb-1">
                    Scrap / Realized Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={condemnRealized}
                    onChange={(e) => setCondemnRealized(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono text-[#1F2533]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCondemnModal({ open: false, item: null })}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white"
                >
                  Move to Dead Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {transferModal.open && transferModal.item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
          onClick={() => setTransferModal({ open: false, item: null })}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white">
              <div>
                <h3 className="text-base font-bold">Transfer to Another Lab</h3>
                <p className="text-xs text-slate-300">{transferModal.item.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setTransferModal({ open: false, item: null })}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!transferTargetLabId || !onTransferItem) return;
                onTransferItem(transferModal.item, transferTargetLabId, transferQty, transferNote);
                setTransferModal({ open: false, item: null });
              }}
              className="p-6 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">
                  Destination Lab *
                </label>
                <select
                  required
                  value={transferTargetLabId}
                  onChange={(e) => setTransferTargetLabId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                >
                  {allLabs
                    .filter((l) => l.id !== lab?.id)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.department || 'LNMIIT'})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">
                  Quantity to Transfer *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={Math.max(
                    1,
                    (Number(transferModal.item.totalQty) || 0) -
                      (Number(transferModal.item.damagedQty) || 0) -
                      (issuedMap[transferModal.item.id] || 0)
                  )}
                  value={transferQty}
                  onChange={(e) => setTransferQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-mono font-bold text-[#1F2533]"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">
                  Transfer Note / Voucher Ref
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="e.g. Shifted for BTP / New Lab Setup"
                  className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm text-[#1F2533]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTransferModal({ open: false, item: null })}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#333545] hover:bg-[#F84464] text-sm font-semibold text-white flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Purchase Batches / Add New Stock Modal */}
      {batchModal.open && batchModal.item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2533]/60 backdrop-blur-sm"
          onClick={() => setBatchModal({ open: false, item: null })}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-[#F5F5FA] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#333545] text-white shrink-0">
              <div>
                <h3 className="text-base font-bold">
                  Purchase Batches · {batchModal.item.name}
                </h3>
                <p className="text-xs text-slate-300">
                  Total Qty: {batchModal.item.totalQty} · Total Value: ₹
                  {computeItemPricing(batchModal.item).grandTotal.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchModal({ open: false, item: null })}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {canEdit && (
                <form
                  onSubmit={handleAddPurchaseBatch}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                >
                  <div className="text-xs font-bold text-[#1F2533] flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#F84464]" />
                    Add New Purchase Batch (Merges into Same Item)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">New Qty *</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={batchQty}
                        onChange={(e) => setBatchQty(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Purchase Date *</label>
                      <input
                        type="date"
                        required
                        value={batchDate}
                        onChange={(e) => setBatchDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Batch Total Price (₹)</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="e.g. 8500"
                        value={batchPrice}
                        onChange={(e) => setBatchPrice(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Bill / Invoice No</label>
                      <input
                        type="text"
                        placeholder="e.g. INV-408"
                        value={batchBillNo}
                        onChange={(e) => setBatchBillNo(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Vendor</label>
                      <input
                        type="text"
                        placeholder="e.g. Robu.in"
                        value={batchVendor}
                        onChange={(e) => setBatchVendor(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Bill Copy (Drive URL)</label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/..."
                        value={batchBillUrl}
                        onChange={(e) => setBatchBillUrl(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Purchase Batch
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">
                  Purchase History
                </div>
                {(Array.isArray(batchModal.item.purchaseHistory) &&
                batchModal.item.purchaseHistory.length > 0
                  ? batchModal.item.purchaseHistory
                  : [
                      {
                        id: 'init',
                        purchaseDate: batchModal.item.purchaseDate,
                        billNo: batchModal.item.billNo,
                        billUrl: batchModal.item.billUrl,
                        vendor: batchModal.item.vendor,
                        qty: batchModal.item.totalQty,
                        totalPrice: computeItemPricing(batchModal.item).grandTotal,
                      },
                    ]
                ).map((b, i) => (
                  <div
                    key={b.id || i}
                    className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#1F2533]">
                        Qty: <span className="font-mono text-[#1EA83C]">+{b.qty}</span> ·{' '}
                        <span className="font-mono">{b.purchaseDate || 'No Date'}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {[b.billNo ? `Bill: ${b.billNo}` : null, b.vendor ? `Vendor: ${b.vendor}` : null]
                          .filter(Boolean)
                          .join(' · ') || 'No bill/vendor details'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-[#1F2533]">
                        ₹{Number(b.totalPrice || 0).toFixed(2)}
                      </span>
                      {safeHttpUrl(b.billUrl) && (
                        <a
                          href={safeHttpUrl(b.billUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-600 hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Bill
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
