import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Monitor,
  Download,
  Upload,
  FileSpreadsheet,
  Cloud,
  CloudOff,
  Loader2,
  GripVertical,
  Undo2,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  UserCheck,
  Phone,
  LogIn,
  LogOut,
  Building2,
  StickyNote,
  Lock,
  LayoutGrid,
  List,
  Package,
  Projector,
  Presentation,
  Tv,
  Shield,
  User,
  AlertTriangle,
  QrCode,
  BarChart3,
  CalendarCheck,
  BadgeCheck,
  ClipboardCheck,
  Search,
  FileCheck2,
  Layers,
  Wrench,
  BookOpen,
  Megaphone,
  Cpu,
  ShieldCheck,
  Activity,
  SlidersHorizontal,
  Bell,
  Radio,
  ScanSearch,
  PackageSearch,
  RefreshCw,
} from 'lucide-react';
import {
  auth,
  db,
  labsCollection,
  googleProvider,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from './firebase';
import {
  DEFAULT_TOTAL_PCS,
  ECE_BENCH_EQUIPMENT,
  FIXTURE_IDS,
  GRID_FIXTURES,
  LAB_TYPES,
  STATUS_LABELS,
  STATUS_STYLES,
  buildCsv,
  buildMaintenanceLogCsv,
  buildReservedLogCsv,
  buildAssetTemplateCsv,
  buildAssetsExportCsv,
  computeItemPricing,
  downloadCompleteLabWorkbook,
  parseAssetExcel,
  parseGoogleSheetPayload,
  decodeTrackerData,
  defaultBenchEquipment,
  defaultLayout,
  downloadFile,
  getDefaultAcademicSession,
  isFixtureId,
  pcName,
  stationName,
  validDimensions,
} from './utils/tracker';
import { downloadMaintenanceRegisterPdf, downloadQrStickersPdf } from './utils/pdfRegisters';
import { buildWhatsAppAlertUrl, sendSilentEmailAlert } from './utils/notifications';
import AllLabsOverviewModal from './components/AllLabsOverviewModal';
import LabBookingModal from './components/LabBookingModal';
import MultiLabBookingModal from './components/MultiLabBookingModal';
import ItTicketsModal from './components/ItTicketsModal';
import LabManualsModal from './components/LabManualsModal';
import LabNoticeModal from './components/LabNoticeModal';
import BtpKitsModal from './components/BtpKitsModal';
import LabSafetyModal, { getSafetySummary } from './components/LabSafetyModal';
import UtilizationHeatmapModal from './components/UtilizationHeatmapModal';
import ActionMenu from './components/ActionMenu';
import ActionCenterModal, { computeLabActionAlerts } from './components/ActionCenterModal';
import KioskDisplayModal from './components/KioskDisplayModal';
import FreeLabsNowModal from './components/FreeLabsNowModal';
import DataAuditScannerModal from './components/DataAuditScannerModal';
import LostFoundModal from './components/LostFoundModal';
import SheetSyncModal from './components/SheetSyncModal';
import ExportFilterBar from './components/ExportFilterBar';
import AuditModal from './components/AuditModal';
import NoDuesModal from './components/NoDuesModal';
import GlobalSearchModal from './components/GlobalSearchModal';
import StatsBar from './components/StatsBar';
import LayoutToolbar from './components/LayoutToolbar';
import EditorModal from './components/EditorModal';
import LabProfileModal from './components/LabProfileModal';
import PrivateNotesModal from './components/PrivateNotesModal';
import InventoryPanel from './components/InventoryPanel';
import AdminPanelModal, { DEFAULT_ALLOWED_EMAILS } from './components/AdminPanelModal';
import UserProfileModal from './components/UserProfileModal';
import IssueReportsModal from './components/IssueReportsModal';

const ALLOWED_DOMAIN = '@lnmiit.ac.in';
const SELECTED_LAB_KEY = 'lab-tracker-selected-lab';

function isAllowedEmail(email) {
  return typeof email === 'string' && email.toLowerCase().endsWith(ALLOWED_DOMAIN);
}

function FixtureIcon({ id, className = 'w-4 h-4' }) {
  const type = GRID_FIXTURES[id]?.type;
  if (type === 'projector') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <rect x="2" y="8" width="14" height="9" rx="2" />
        <circle cx="11" cy="12.5" r="2.2" />
        <path d="M5 12.5h1" />
        <path d="M16 11l6-3v9l-6-3" />
      </svg>
    );
  }
  if (type === 'screen') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M3 4h18" />
        <rect x="4" y="4" width="16" height="12" rx="1" />
        <path d="M12 16v4" />
        <circle cx="12" cy="21" r="1" />
      </svg>
    );
  }
  if (type === 'almirah') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <rect x="4" y="3" width="16" height="18" rx="1.5" />
        <path d="M12 3v18" />
        <path d="M9.5 11v2" />
        <path d="M14.5 11v2" />
      </svg>
    );
  }
  if (type === 'gate') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M5 20V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v15" />
        <path d="M3 20h18" />
        <path d="M12 15V8" />
        <path d="M9 11l3-3 3 3" />
      </svg>
    );
  }
  if (type === 'pc') {
    return <Monitor className={className} aria-hidden="true" />;
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="13" rx="1.5" />
      <path d="M2 17h20" />
      <path d="M7 9h6" />
      <path d="M7 12.5h10" />
      <path d="M8 17l-2 4m10-4l2 4" />
    </svg>
  );
}

function rowLabel(rowIndex) {
  let label = '';
  let n = rowIndex;
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [labs, setLabs] = useState([]);
  const [selectedLabId, setSelectedLabId] = useState(
    () => localStorage.getItem(SELECTED_LAB_KEY) || ''
  );
  const [cloudState, setCloudState] = useState({
    status: 'connecting',
    text: 'Connecting to Firebase...',
  });
  const [toast, setToast] = useState('');
  const [toastAction, setToastAction] = useState(null);
  const [deptFilter, setDeptFilter] = useState('');
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [arranging, setArranging] = useState(false);
  const [activeSection, setActiveSection] = useState('pcs'); // 'pcs' | 'inventory'
  const [viewMode, setViewMode] = useState('map'); // 'map' | 'list'
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkSelected, setBulkSelected] = useState([]);
  const [picked, setPicked] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [editingPcId, setEditingPcId] = useState(null);
  const [profileModal, setProfileModal] = useState({ open: false, mode: 'create' });
  const [privateNotes, setPrivateNotes] = useState([]);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [labRequests, setLabRequests] = useState([]);
  const [issueReports, setIssueReports] = useState([]);
  const [reportsModalOpen, setReportsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [userProfileOpen, setUserProfileOpen] = useState(false);
  const [allowedEmails, setAllowedEmails] = useState(DEFAULT_ALLOWED_EMAILS);
  const [allowedLoaded, setAllowedLoaded] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [allLabsOpen, setAllLabsOpen] = useState(false);
  const [verifiedFacultyEmails, setVerifiedFacultyEmails] = useState([]);
  const [itSupportList, setItSupportList] = useState([]);
  const [itTicketsModalOpen, setItTicketsModalOpen] = useState(false);
  const [manualsModalOpen, setManualsModalOpen] = useState(false);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [btpKitsModalOpen, setBtpKitsModalOpen] = useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [heatmapModalOpen, setHeatmapModalOpen] = useState(false);
  const [actionCenterOpen, setActionCenterOpen] = useState(false);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [freeLabsNowOpen, setFreeLabsNowOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lostFoundOpen, setLostFoundOpen] = useState(false);
  const [lostFoundItems, setLostFoundItems] = useState([]);
  const [rackSearch, setRackSearch] = useState('');
  const [sheetSyncOpen, setSheetSyncOpen] = useState(false);
  const autoSyncedLabIdsRef = useRef(new Set());
  const [facultyRequests, setFacultyRequests] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [myFacultyRequest, setMyFacultyRequest] = useState(null);
  const [labBookings, setLabBookings] = useState([]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [multiBookingOpen, setMultiBookingOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [noDuesOpen, setNoDuesOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [exportFilter, setExportFilter] = useState(() => ({
    mode: 'all',
    fromDate: '',
    toDate: '',
    year: String(new Date().getFullYear()),
    session: getDefaultAcademicSession(),
  }));
  const deepLinkHandledRef = useRef(false);
  const fileInputRef = useRef(null);
  const assetInputRef = useRef(null);

  const showToast = (msg, action = null) => {
    setToast(msg);
    setToastAction(action);
  };

  const isAuthorizedCreator = (email) =>
    typeof email === 'string' &&
    isAllowedEmail(email) &&
    allowedEmails.includes(email.trim().toLowerCase());

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast('');
      setToastAction(null);
    }, toastAction ? 7500 : 3600);
    return () => clearTimeout(timer);
  }, [toast, toastAction]);

  // Listen to logged-in user's saved profile (for auto-fill on requests)
  useEffect(() => {
    if (!user?.uid) {
      setUserProfile(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setUserProfile(snap.exists() ? snap.data() : null);
      },
      (err) => {
        console.error('User profile listener error:', err);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  // Listen to authorized lab creator emails in Firestore
  useEffect(() => {
    const configRef = doc(db, 'config', 'allowedUsers');
    const unsub = onSnapshot(
      configRef,
      (snap) => {
        if (!snap.exists()) {
          setAllowedEmails(DEFAULT_ALLOWED_EMAILS);
          setAllowedLoaded(true);
          setDoc(configRef, {
            emails: DEFAULT_ALLOWED_EMAILS,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});
          return;
        }
        const list = Array.isArray(snap.data()?.emails)
          ? snap.data().emails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
          : DEFAULT_ALLOWED_EMAILS;
        setAllowedEmails(list);
        setAllowedLoaded(true);
      },
      (err) => {
        console.error('Allowed users listener error:', err);
        setAllowedEmails(DEFAULT_ALLOWED_EMAILS);
        setAllowedLoaded(true);
      }
    );
    return () => unsub();
  }, []);

  // Listen to verified faculty emails (only when signed in with @lnmiit.ac.in)
  useEffect(() => {
    if (!user?.uid) {
      setVerifiedFacultyEmails([]);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'config', 'verifiedFaculty'),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data()?.emails)
          ? snap.data().emails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
          : [];
        setVerifiedFacultyEmails(list);
      },
      (err) => console.error('Verified faculty listener error:', err)
    );
    return () => unsub();
  }, [user?.uid]);

  // Listen to IT Support Team emails (configured by Admin)
  useEffect(() => {
    if (!user?.uid) {
      setItSupportList([]);
      setLostFoundItems([]);
      return;
    }
    const unsubIt = onSnapshot(
      doc(db, 'config', 'itSupport'),
      (snap) => {
        const list =
          snap.exists() && Array.isArray(snap.data()?.members)
            ? snap.data().members
                .map((m) => ({
                  email: String(m?.email || '').trim().toLowerCase(),
                  name: String(m?.name || '').trim(),
                  phone: String(m?.phone || '').trim(),
                }))
                .filter((m) => m.email)
            : [];
        setItSupportList(list);
      },
      (err) => console.error('IT Support listener error:', err)
    );
    const unsubLf = onSnapshot(
      doc(db, 'config', 'lostAndFound'),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data()?.items) ? snap.data().items : [];
        setLostFoundItems(list);
      },
      (err) => console.error('Lost & Found listener error:', err)
    );
    return () => {
      unsubIt();
      unsubLf();
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setMyFacultyRequest(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'facultyRequests', user.uid),
      (snap) => setMyFacultyRequest(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => {}
    );
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!isAdmin) {
      setFacultyRequests([]);
      setRegisteredUsers([]);
      return;
    }
    const q = query(collection(db, 'facultyRequests'), orderBy('requestedAt', 'desc'));
    const unsubReq = onSnapshot(
      q,
      (snap) => setFacultyRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Faculty requests listener error:', err)
    );
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
        setRegisteredUsers(list);
      },
      (err) => console.error('Registered users listener error:', err)
    );
    return () => {
      unsubReq();
      unsubUsers();
    };
  }, [isAdmin]);

  // Listen to Firebase Auth and enforce @lnmiit.ac.in domain
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser && !isAllowedEmail(currentUser.email)) {
        await signOut(auth);
        setUser(null);
        setAuthLoading(false);
        showToast('Only @lnmiit.ac.in Google accounts are allowed.');
        return;
      }
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Listen to verified faculty emails (only when signed in with @lnmiit.ac.in)
  useEffect(() => {
    if (!user?.uid) {
      setVerifiedFacultyEmails([]);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'config', 'verifiedFaculty'),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data()?.emails)
          ? snap.data().emails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
          : [];
        setVerifiedFacultyEmails(list);
      },
      (err) => console.error('Verified faculty listener error:', err)
    );
    return () => unsub();
  }, [user?.uid]);

  // Listen to IT Support Team emails (configured by Admin)
  useEffect(() => {
    if (!user?.uid) {
      setItSupportList([]);
      setLostFoundItems([]);
      return;
    }
    const unsubIt = onSnapshot(
      doc(db, 'config', 'itSupport'),
      (snap) => {
        const list =
          snap.exists() && Array.isArray(snap.data()?.members)
            ? snap.data().members
                .map((m) => ({
                  email: String(m?.email || '').trim().toLowerCase(),
                  name: String(m?.name || '').trim(),
                  phone: String(m?.phone || '').trim(),
                }))
                .filter((m) => m.email)
            : [];
        setItSupportList(list);
      },
      (err) => console.error('IT Support listener error:', err)
    );
    const unsubLf = onSnapshot(
      doc(db, 'config', 'lostAndFound'),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data()?.items) ? snap.data().items : [];
        setLostFoundItems(list);
      },
      (err) => console.error('Lost & Found listener error:', err)
    );
    return () => {
      unsubIt();
      unsubLf();
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setMyFacultyRequest(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'facultyRequests', user.uid),
      (snap) => setMyFacultyRequest(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => {}
    );
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!isAdmin) {
      setFacultyRequests([]);
      setRegisteredUsers([]);
      return;
    }
    const q = query(collection(db, 'facultyRequests'), orderBy('requestedAt', 'desc'));
    const unsubReq = onSnapshot(
      q,
      (snap) => setFacultyRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Faculty requests listener error:', err)
    );
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
        setRegisteredUsers(list);
      },
      (err) => console.error('Registered users listener error:', err)
    );
    return () => {
      unsubReq();
      unsubUsers();
    };
  }, [isAdmin]);

  // Listen to all labs in Firestore ONLY when signed in with @lnmiit.ac.in
  useEffect(() => {
    if (!user?.uid) {
      setLabs([]);
      setCloudState({ status: 'locked', text: 'Sign in required (@lnmiit.ac.in)' });
      return;
    }
    const q = query(labsCollection, orderBy('name'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLabs(list);
        setCloudState({ status: 'synced', text: 'Cloud Synced · Live' });
        setSelectedLabId((prev) => {
          if (prev && list.some((l) => l.id === prev)) return prev;
          return list[0]?.id || '';
        });
      },
      (err) => {
        console.error('Firestore labs error:', err);
        setCloudState({
          status: 'error',
          text:
            err?.code === 'permission-denied'
              ? 'Firestore permission denied (check Rules)'
              : 'Offline · Could not load labs',
        });
      }
    );
    return () => unsub();
  }, [user?.uid]);

  // Listen to verified faculty emails (only when signed in with @lnmiit.ac.in)
  useEffect(() => {
    if (!user?.uid) {
      setVerifiedFacultyEmails([]);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'config', 'verifiedFaculty'),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data()?.emails)
          ? snap.data().emails.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
          : [];
        setVerifiedFacultyEmails(list);
      },
      (err) => console.error('Verified faculty listener error:', err)
    );
    return () => unsub();
  }, [user?.uid]);

  // Listen to IT Support Team emails (configured by Admin)
  useEffect(() => {
    if (!user?.uid) {
      setItSupportList([]);
      setLostFoundItems([]);
      return;
    }
    const unsubIt = onSnapshot(
      doc(db, 'config', 'itSupport'),
      (snap) => {
        const list =
          snap.exists() && Array.isArray(snap.data()?.members)
            ? snap.data().members
                .map((m) => ({
                  email: String(m?.email || '').trim().toLowerCase(),
                  name: String(m?.name || '').trim(),
                  phone: String(m?.phone || '').trim(),
                }))
                .filter((m) => m.email)
            : [];
        setItSupportList(list);
      },
      (err) => console.error('IT Support listener error:', err)
    );
    const unsubLf = onSnapshot(
      doc(db, 'config', 'lostAndFound'),
      (snap) => {
        const list = snap.exists() && Array.isArray(snap.data()?.items) ? snap.data().items : [];
        setLostFoundItems(list);
      },
      (err) => console.error('Lost & Found listener error:', err)
    );
    return () => {
      unsubIt();
      unsubLf();
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) {
      setMyFacultyRequest(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'facultyRequests', user.uid),
      (snap) => setMyFacultyRequest(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => {}
    );
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!isAdmin) {
      setFacultyRequests([]);
      setRegisteredUsers([]);
      return;
    }
    const q = query(collection(db, 'facultyRequests'), orderBy('requestedAt', 'desc'));
    const unsubReq = onSnapshot(
      q,
      (snap) => setFacultyRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Faculty requests listener error:', err)
    );
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
        setRegisteredUsers(list);
      },
      (err) => console.error('Registered users listener error:', err)
    );
    return () => {
      unsubReq();
      unsubUsers();
    };
  }, [isAdmin]);

  useEffect(() => {
    if (selectedLabId) {
      localStorage.setItem(SELECTED_LAB_KEY, selectedLabId);
    }
    setArranging(false);
    setBulkMode(false);
    setBulkSelected([]);
    setPicked(null);
  }, [selectedLabId]);

  const departments = useMemo(() => {
    const set = new Set(labs.map((l) => (l.department || '').trim()).filter(Boolean));
    return [...set].sort();
  }, [labs]);

  const filteredLabs = useMemo(() => {
    if (!deptFilter) return labs;
    return labs.filter((l) => (l.department || '').trim() === deptFilter);
  }, [labs, deptFilter]);

  useEffect(() => {
    if (labs.length === 0 || deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const labParam = params.get('lab');
    const pcParam = params.get('pc');
    const rackParam = params.get('rack');
    if (labParam) {
      const targetLab = labs.find((l) => l.id === labParam);
      if (targetLab) {
        setSelectedLabId(targetLab.id);
        if (rackParam !== null) {
          setActiveSection('inventory');
          if (rackParam) setRackSearch(rackParam);
        } else if (pcParam) {
          const maxUnits = targetLab.totalPcs || DEFAULT_TOTAL_PCS;
          const num = Number(pcParam);
          if (Number.isInteger(num) && num >= 1 && num <= maxUnits) {
            setEditingPcId(num);
          } else if (isFixtureId(pcParam)) {
            setEditingPcId(pcParam);
          }
        }
      }
    }
    deepLinkHandledRef.current = true;
  }, [labs]);

  useEffect(() => {
    if (filteredLabs.length > 0 && !filteredLabs.some((l) => l.id === selectedLabId)) {
      setSelectedLabId(filteredLabs[0].id);
    }
  }, [filteredLabs, selectedLabId]);

  const selectedLab = useMemo(
    () => labs.find((l) => l.id === selectedLabId) || null,
    [labs, selectedLabId]
  );

  const labType = selectedLab?.labType || 'computer';
  const unitLabel = LAB_TYPES[labType]?.unitLabel || 'PC';
  const unitPlural = LAB_TYPES[labType]?.pluralLabel || 'PCs';
  const totalPcs = selectedLab?.totalPcs || DEFAULT_TOTAL_PCS;
  const canCreateLab = Boolean(isAdmin || (user && isAuthorizedCreator(user.email)));
  const userEmailLower = (user?.email || '').trim().toLowerCase();
  const isLabOwner = Boolean(
    user &&
      selectedLab &&
      (user.uid === selectedLab.ownerUid ||
        (userEmailLower && userEmailLower === (selectedLab.ownerEmail || '').trim().toLowerCase()))
  );
  const isAssignedStaff = Boolean(
    user &&
      selectedLab &&
      Array.isArray(selectedLab.assignedStaffEmails) &&
      userEmailLower &&
      selectedLab.assignedStaffEmails.map((e) => String(e).trim().toLowerCase()).includes(userEmailLower)
  );
  const canEdit = Boolean(
    selectedLab && (isAdmin || (user && ((canCreateLab && isLabOwner) || isAssignedStaff)))
  );
  const myOwnedLabsCount = useMemo(() => {
    if (!user) return 0;
    return labs.filter(
      (l) =>
        l.ownerUid === user.uid ||
        (userEmailLower && (l.ownerEmail || '').trim().toLowerCase() === userEmailLower)
    ).length;
  }, [labs, user, userEmailLower]);
  const canAddAnotherLab = Boolean(isAdmin || (canCreateLab && myOwnedLabsCount < 2));
  const isVerifiedFaculty = Boolean(
    user &&
      (verifiedFacultyEmails.includes((user.email || '').trim().toLowerCase()) ||
        userProfile?.facultyVerified)
  );
  const isItSupport = Boolean(
    user && userEmailLower && itSupportList.some((m) => m.email === userEmailLower)
  );
  const canViewLabManuals = Boolean(
    user && (canEdit || canCreateLab || isVerifiedFaculty)
  );
  const historyMap = selectedLab?.history || {};
  const reservedHistoryMap = useMemo(() => {
    const raw = selectedLab?.reservedHistory || {};
    const cleaned = {};
    for (const [k, list] of Object.entries(raw)) {
      const filtered = (Array.isArray(list) ? list : []).filter(
        (item) => !String(item?.notes || '').startsWith('Auto-allotted for ')
      );
      if (filtered.length > 0) cleaned[k] = filtered;
    }
    return cleaned;
  }, [selectedLab?.reservedHistory]);
  const assetsMap = selectedLab?.assets || {};
  const inventoryList = selectedLab?.inventory || [];
  const inventoryLoans = selectedLab?.inventoryLoans || [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const activeLabNotices = useMemo(() => {
    const list = Array.isArray(selectedLab?.notices) ? selectedLab.notices : [];
    return list.filter((n) => {
      if (n.active === false) return false;
      if (n.fromDate && todayStr < n.fromDate) return false;
      if (n.toDate && todayStr > n.toDate) return false;
      return true;
    });
  }, [selectedLab?.notices, todayStr]);
  const safetySummary = useMemo(
    () => getSafetySummary(selectedLab?.safetyCompliance, todayStr),
    [selectedLab?.safetyCompliance, todayStr]
  );
  const actionAlerts = useMemo(
    () =>
      computeLabActionAlerts({
        lab: selectedLab,
        totalPcs,
        labType,
        assetsMap,
        inventory: inventoryList,
        loans: inventoryLoans,
        requests: labRequests,
        issueReports,
        bookings: labBookings,
        todayStr,
      }),
    [
      selectedLab,
      totalPcs,
      labType,
      assetsMap,
      inventoryList,
      inventoryLoans,
      labRequests,
      issueReports,
      labBookings,
      todayStr,
    ]
  );

  // Listen to Component Requests for the selected lab (all for owner, own requests for student/faculty)
  useEffect(() => {
    if (!user || !selectedLab?.id) {
      setLabRequests([]);
      return;
    }
    const reqRef = collection(db, 'labs', selectedLab.id, 'requests');
    const q = canEdit
      ? query(reqRef, orderBy('createdAt', 'desc'))
      : query(reqRef, where('requesterUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
        setLabRequests(list);
      },
      (err) => {
        console.error('Requests listener error:', err);
      }
    );
    return () => unsub();
  }, [user, selectedLab?.id, canEdit]);

  // Listen to PC/Bench Issue Reports (all for lab creator, own reports for student/faculty)
  useEffect(() => {
    if (!user || !selectedLab?.id) {
      setIssueReports([]);
      setReportsModalOpen(false);
      return;
    }
    const repRef = collection(db, 'labs', selectedLab.id, 'issueReports');
    const q = canEdit
      ? query(repRef, orderBy('createdAt', 'desc'))
      : query(repRef, where('reporterUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
        setIssueReports(list);
      },
      (err) => {
        console.error('Issue reports listener error:', err);
      }
    );
    return () => unsub();
  }, [user, canEdit, selectedLab?.id]);

  // Listen to PC Lab Bookings (used for Lab Creator requests, Faculty own bookings, and live slot availability)
  useEffect(() => {
    if (!user || !selectedLab?.id || labType !== 'computer') {
      setLabBookings([]);
      return;
    }
    const bookRef = collection(db, 'labs', selectedLab.id, 'bookings');
    const q = query(bookRef, orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
        setLabBookings(list);
      },
      (err) => console.error('Bookings listener error:', err)
    );
    return () => unsub();
  }, [user, selectedLab?.id, labType]);

  // Private In-Charge Notes (ONLY fetched when user is the lab owner)
  useEffect(() => {
    if (!canEdit || !selectedLab?.id) {
      setPrivateNotes([]);
      setNotesModalOpen(false);
      return;
    }
    const notesRef = collection(db, 'labs', selectedLab.id, 'privateNotes');
    const q = query(notesRef, orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPrivateNotes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        console.error('Private notes listener error:', err);
      }
    );
    return () => unsub();
  }, [canEdit, selectedLab?.id]);

  // Listen to PC Lab Bookings (used for Lab Creator requests, Faculty own bookings, and live slot availability)
  useEffect(() => {
    if (!user || !selectedLab?.id || labType !== 'computer') {
      setLabBookings([]);
      return;
    }
    const bookRef = collection(db, 'labs', selectedLab.id, 'bookings');
    const q = query(bookRef, orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
        setLabBookings(list);
      },
      (err) => console.error('Bookings listener error:', err)
    );
    return () => unsub();
  }, [user, selectedLab?.id, labType]);

  const { records, layout } = useMemo(() => {
    if (!selectedLab) {
      return { records: {}, layout: defaultLayout(DEFAULT_TOTAL_PCS) };
    }
    try {
      const decoded = decodeTrackerData(
        { version: 3, records: selectedLab.records || {}, layout: selectedLab.layout },
        totalPcs
      );
      const cleanedRecords = {};
      for (const [k, v] of Object.entries(decoded.records || {})) {
        if (!v) continue;
        if (v.notes === 'Released after quiz booking' && (v.status === 'ok' || !v.status)) {
          continue;
        }
        if (v.status === 'reserved' && String(v.notes || '').startsWith('Quiz Booking:')) {
          continue;
        }
        cleanedRecords[k] = v;
      }
      return { records: cleanedRecords, layout: decoded.layout };
    } catch {
      return { records: {}, layout: defaultLayout(totalPcs) };
    }
  }, [selectedLab, totalPcs]);

  // Auto-clean legacy quiz-booking reserved records & reservedHistory from Firestore once when owner/admin opens the lab
  useEffect(() => {
    if (!canEdit || !selectedLab?.id) return;
    const rawRecs = selectedLab.records || {};
    const rawResHist = selectedLab.reservedHistory || {};

    const isLegacyRec = (v) =>
      v &&
      ((v.notes === 'Released after quiz booking' && (v.status === 'ok' || !v.status)) ||
        (v.status === 'reserved' && String(v.notes || '').startsWith('Quiz Booking:')));

    const hasLegacyRec = Object.values(rawRecs).some(isLegacyRec);
    const hasLegacyHist = Object.values(rawResHist).some((list) =>
      (Array.isArray(list) ? list : []).some((it) =>
        String(it?.notes || '').startsWith('Auto-allotted for ')
      )
    );
    if (!hasLegacyRec && !hasLegacyHist) return;

    const patch = { updatedAt: new Date().toISOString() };
    if (hasLegacyRec) {
      const nextRecs = {};
      for (const [k, v] of Object.entries(rawRecs)) {
        if (!isLegacyRec(v)) nextRecs[k] = v;
      }
      patch.records = nextRecs;
    }
    if (hasLegacyHist) {
      const nextHist = {};
      for (const [k, list] of Object.entries(rawResHist)) {
        const filtered = (Array.isArray(list) ? list : []).filter(
          (it) => !String(it?.notes || '').startsWith('Auto-allotted for ')
        );
        if (filtered.length > 0) nextHist[k] = filtered;
      }
      patch.reservedHistory = nextHist;
    }

    updateDoc(doc(db, 'labs', selectedLab.id), patch).catch(() => {});
  }, [canEdit, selectedLab?.id, selectedLab?.records, selectedLab?.reservedHistory]);

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAllowedEmail(result.user?.email)) {
        await signOut(auth);
        showToast('Access denied: Only @lnmiit.ac.in Google accounts are allowed.');
        return;
      }
      const isCreator = isAuthorizedCreator(result.user?.email);
      showToast(
        isCreator
          ? `Signed in as Lab Creator (${result.user.displayName || result.user.email})`
          : `Signed in as Student/Faculty (${result.user.displayName || result.user.email})`
      );
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        console.error('Google Sign-In failed:', err);
        showToast('Google Sign-In failed. Enable Google Auth in Firebase Console.');
      }
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setArranging(false);
    setPicked(null);
    showToast('Signed out.');
  };

  const persistLabData = async (
    nextRecords,
    nextLayout = layout,
    nextHistory = historyMap,
    nextAssets = assetsMap,
    nextReservedHistory = reservedHistoryMap
  ) => {
    if (!selectedLab || !canEdit) return;
    setCloudState({ status: 'saving', text: 'Saving to Firebase...' });
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id), {
        version: 3,
        records: nextRecords,
        layout: nextLayout,
        history: nextHistory,
        assets: nextAssets,
        reservedHistory: nextReservedHistory,
        updatedAt: new Date().toISOString(),
      });
      setCloudState({ status: 'synced', text: 'Cloud Synced · Live' });
    } catch (err) {
      console.error('Firebase save error:', err);
      setCloudState({
        status: 'error',
        text:
          err?.code === 'permission-denied'
            ? 'Permission denied (owner only)'
            : 'Cloud save failed',
      });
      showToast('Could not save changes to Firebase.');
    }
  };

  const handleSaveLabProfile = async (formValues) => {
    if (!user) return;
    try {
      if (profileModal.mode === 'edit' && selectedLab && canEdit) {
        await updateDoc(doc(db, 'labs', selectedLab.id), {
          name: formValues.name,
          department: formValues.department,
          labType: formValues.labType || 'computer',
          location: formValues.location,
          ownerName: formValues.ownerName,
          ownerPhone: formValues.ownerPhone,
          totalPcs: formValues.totalPcs,
          updatedAt: new Date().toISOString(),
        });
        showToast('Lab profile updated.');
      } else {
        if (!isAdmin && myOwnedLabsCount >= 2) {
          showToast('Lab limit reached: Ek Lab Creator maximum 2 labs hi bana sakta hai.');
          return;
        }
        const now = new Date().toISOString();
        const created = await addDoc(labsCollection, {
          name: formValues.name,
          department: formValues.department,
          labType: formValues.labType || 'computer',
          location: formValues.location,
          ownerName: formValues.ownerName,
          ownerPhone: formValues.ownerPhone,
          ownerEmail: user.email,
          ownerUid: user.uid,
          totalPcs: formValues.totalPcs,
          version: 3,
          records: {},
          layout: defaultLayout(formValues.totalPcs),
          createdAt: now,
          updatedAt: now,
        });
        setSelectedLabId(created.id);
        showToast(`Lab "${formValues.name}" created!`);
      }
      setProfileModal({ open: false, mode: 'create' });
    } catch (err) {
      console.error('Save lab profile error:', err);
      showToast('Failed to save lab. Check Firestore rules.');
    }
  };

  const handleDeleteLab = async () => {
    if (!selectedLab || !canEdit) return;
    if (
      !window.confirm(
        `Delete "${selectedLab.name}" permanently? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'labs', selectedLab.id));
      showToast(`Lab "${selectedLab.name}" deleted.`);
    } catch (err) {
      console.error('Delete lab error:', err);
      showToast('Failed to delete lab.');
    }
  };

  const placedSet = useMemo(
    () => new Set(layout.seats.filter((id) => id !== null)),
    [layout.seats]
  );

  const unplacedPcIds = useMemo(() => {
    const all = [];
    for (let id = 1; id <= totalPcs; id++) {
      if (!placedSet.has(id)) all.push(id);
    }
    return all;
  }, [placedSet, totalPcs]);

  const visibleFixtureIds = useMemo(
    () =>
      FIXTURE_IDS.filter(
        (fxId) => labType !== 'computer' || GRID_FIXTURES[fxId]?.type !== 'pc'
      ),
    [labType]
  );

  const unplacedIds = useMemo(() => {
    const unplacedFixtures = visibleFixtureIds.filter((fxId) => !placedSet.has(fxId));
    return [...unplacedFixtures, ...unplacedPcIds];
  }, [visibleFixtureIds, placedSet, unplacedPcIds]);

  const counts = useMemo(() => {
    const c = { ok: 0, open: 0, progress: 0, resolved: 0, reserved: 0 };
    for (let id = 1; id <= totalPcs; id++) {
      const st = records[id]?.status || 'ok';
      c[st] = (c[st] || 0) + 1;
    }
    return c;
  }, [records, totalPcs]);

  const matchesSearch = (id) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const entry = records[id];
    const asset = assetsMap[id];
    const fxLabel = isFixtureId(id) ? GRID_FIXTURES[id].label.toLowerCase() : '';
    return (
      fxLabel.includes(q) ||
      stationName(id, labType).toLowerCase().includes(q) ||
      pcName(id).toLowerCase().includes(q) ||
      String(id).includes(q) ||
      (entry?.issues || []).some((iss) => iss.toLowerCase().includes(q)) ||
      (entry?.notes || '').toLowerCase().includes(q) ||
      (entry?.reservedFor || '').toLowerCase().includes(q) ||
      (entry?.reservedPurpose || '').toLowerCase().includes(q) ||
      (asset?.ip || '').toLowerCase().includes(q) ||
      (asset?.os || '').toLowerCase().includes(q) ||
      (asset?.assetCode || '').toLowerCase().includes(q) ||
      (asset?.cpuModel || '').toLowerCase().includes(q) ||
      (asset?.cpuSerialNo || '').toLowerCase().includes(q) ||
      (asset?.tftModel || '').toLowerCase().includes(q) ||
      (asset?.tftSerialNo || '').toLowerCase().includes(q) ||
      (asset?.serialNo || '').toLowerCase().includes(q)
    );
  };

  const placePC = (id, targetIndex) => {
    if (!id || !canEdit) return;
    const seats = [...layout.seats];
    const origin = seats.indexOf(id);
    if (origin === targetIndex) return;
    if (origin >= 0) {
      seats[origin] = targetIndex >= 0 ? seats[targetIndex] : null;
    }
    if (targetIndex >= 0) {
      seats[targetIndex] = id;
    }
    setPicked(null);
    persistLabData(records, { ...layout, seats });
    showToast(
      targetIndex >= 0
        ? `${stationName(id, labType)} placed.`
        : `${stationName(id, labType)} moved to tray.`
    );
  };

  const toggleBulkPc = (id) => {
    setBulkSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const placeBulkFromIndex = (startIndex) => {
    if (!canEdit || bulkSelected.length === 0) return;
    const seats = [...layout.seats];
    const movingSet = new Set(bulkSelected);
    // Clear selected PCs from their previous positions
    for (let i = 0; i < seats.length; i++) {
      if (seats[i] !== null && movingSet.has(seats[i])) {
        seats[i] = null;
      }
    }
    let placedCount = 0;
    for (let i = startIndex; i < seats.length && placedCount < bulkSelected.length; i++) {
      if (seats[i] === null) {
        seats[i] = bulkSelected[placedCount];
        placedCount++;
      }
    }
    if (placedCount === 0) {
      showToast('No empty seats available from that position.');
      return;
    }
    setBulkSelected([]);
    persistLabData(records, { ...layout, seats });
    showToast(
      placedCount < bulkSelected.length
        ? `Placed ${placedCount} PC(s). Remaining had no empty seats.`
        : `Placed ${placedCount} PC(s) in sequence!`
    );
  };

  const handleSelectAllTray = () => {
    setBulkSelected(unplacedIds);
  };

  const handleReturnSelectedToTray = () => {
    if (!canEdit || bulkSelected.length === 0) return;
    const selectedSet = new Set(bulkSelected);
    const seats = layout.seats.map((id) => (id !== null && selectedSet.has(id) ? null : id));
    const count = bulkSelected.length;
    setBulkSelected([]);
    persistLabData(records, { ...layout, seats });
    showToast(`Moved ${count} PC(s) to tray.`);
  };

  const handleAutoFillEmpty = () => {
    if (!canEdit || unplacedIds.length === 0) return;
    const seats = [...layout.seats];
    let idx = 0;
    for (let i = 0; i < seats.length && idx < unplacedIds.length; i++) {
      if (seats[i] === null) {
        seats[i] = unplacedIds[idx++];
      }
    }
    if (idx === 0) {
      showToast('No empty seats available. Increase Rows/Cols first.');
      return;
    }
    setBulkSelected([]);
    persistLabData(records, { ...layout, seats });
    showToast(`Auto-placed ${idx} PC(s) into empty seats!`);
  };

  const handleAddPrivateNote = async ({ title, body }) => {
    if (!canEdit || !selectedLab?.id) return;
    try {
      await addDoc(collection(db, 'labs', selectedLab.id, 'privateNotes'), {
        title,
        body,
        done: false,
        createdAt: new Date().toISOString(),
      });
      showToast('Private note saved.');
    } catch (err) {
      console.error('Add private note error:', err);
      showToast('Could not save private note. Check Firestore rules.');
    }
  };

  const handleTogglePrivateNote = async (note) => {
    if (!canEdit || !selectedLab?.id) return;
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id, 'privateNotes', note.id), {
        done: !note.done,
      });
    } catch (err) {
      console.error('Toggle private note error:', err);
    }
  };

  const handleDeletePrivateNote = async (noteId) => {
    if (!canEdit || !selectedLab?.id) return;
    try {
      await deleteDoc(doc(db, 'labs', selectedLab.id, 'privateNotes', noteId));
      showToast('Note deleted.');
    } catch (err) {
      console.error('Delete private note error:', err);
    }
  };

  const handleSeatClick = (index) => {
    if (!arranging || !canEdit) {
      const id = layout.seats[index];
      if (id) setEditingPcId(id);
      return;
    }
    if (bulkMode) {
      const id = layout.seats[index];
      if (id) {
        toggleBulkPc(id);
      } else if (bulkSelected.length > 0) {
        placeBulkFromIndex(index);
      } else {
        showToast('Select PCs first, then click an empty seat (+) to place them.');
      }
      return;
    }
    if (picked !== null && picked !== layout.seats[index]) {
      placePC(picked, index);
      return;
    }
    const id = layout.seats[index];
    setPicked((prev) => (prev === id ? null : id));
  };

  const handleResize = (rows, cols) => {
    if (!canEdit) return;
    if (!validDimensions(rows, cols)) {
      showToast('Use 1–30 rows and 1–60 columns.');
      return;
    }
    const seats = Array(rows * cols).fill(null);
    let displaced = 0;
    layout.seats.forEach((id, index) => {
      if (!id) return;
      const r = Math.floor(index / layout.cols);
      const c = index % layout.cols;
      if (r < rows && c < cols) seats[r * cols + c] = id;
      else displaced++;
    });
    setPicked(null);
    persistLabData(records, { rows, cols, seats });
    showToast(
      displaced
        ? `Resized to ${rows}×${cols}. ${displaced} PC(s) moved to tray.`
        : `Layout resized to ${rows}×${cols}.`
    );
  };

  const handleBlankLayout = () => {
    if (!canEdit) return;
    if (!window.confirm('Move all PCs to the tray? Issue records will be kept.')) return;
    const rows = Math.max(layout.rows, 9);
    const cols = Math.max(layout.cols, 12);
    setPicked(null);
    persistLabData(records, { rows, cols, seats: Array(rows * cols).fill(null) });
    showToast('Canvas cleared. Drag PCs from the tray.');
  };

  const handleResetLayout = () => {
    if (!canEdit) return;
    if (!window.confirm('Reset PC positions to default? Issue records will be kept.')) return;
    setPicked(null);
    persistLabData(records, defaultLayout(totalPcs));
    showToast('Default layout restored.');
  };

  const handleSavePc = (
    pcId,
    { status, issues, notes, personName, department, reservedFor, reservedPurpose, reservedTill }
  ) => {
    if (!canEdit) return;
    const now = new Date().toISOString();
    const resolvedPerson = personName || selectedLab?.ownerName || user?.displayName || user?.email || 'Lab In-Charge';
    const resolvedDept = department || selectedLab?.department || '';
    const wasReserved = records[pcId]?.status === 'reserved';
    const next = { ...records };
    if (status === 'ok') {
      delete next[pcId];
    } else if (status === 'reserved') {
      next[pcId] = {
        status: 'reserved',
        issues: [],
        notes,
        reservedFor: reservedFor || '',
        reservedPurpose: reservedPurpose || 'Research',
        reservedTill: reservedTill || '',
        updated: now,
      };
    } else {
      next[pcId] = {
        status,
        issues,
        notes,
        updated: now,
      };
    }

    let nextHistory = historyMap;
    let nextReservedHistory = reservedHistoryMap;

    if (status === 'reserved') {
      const prevRes = Array.isArray(reservedHistoryMap[pcId]) ? reservedHistoryMap[pcId] : [];
      nextReservedHistory = {
        ...reservedHistoryMap,
        [pcId]: [
          {
            action: 'Reserved',
            reservedFor: reservedFor || '',
            reservedPurpose: reservedPurpose || 'Research',
            reservedTill: reservedTill || '',
            notes,
            timestamp: now,
            personName: resolvedPerson,
            department: resolvedDept,
            by: resolvedDept ? `${resolvedPerson} (${resolvedDept})` : resolvedPerson,
          },
          ...prevRes,
        ].slice(0, 50),
      };
    } else {
      if (wasReserved) {
        const prevRes = Array.isArray(reservedHistoryMap[pcId]) ? reservedHistoryMap[pcId] : [];
        nextReservedHistory = {
          ...reservedHistoryMap,
          [pcId]: [
            {
              action: 'Released',
              reservedFor: records[pcId]?.reservedFor || '',
              reservedPurpose: records[pcId]?.reservedPurpose || '',
              reservedTill: records[pcId]?.reservedTill || '',
              notes,
              timestamp: now,
              personName: resolvedPerson,
              department: resolvedDept,
              by: resolvedDept ? `${resolvedPerson} (${resolvedDept})` : resolvedPerson,
            },
            ...prevRes,
          ].slice(0, 50),
        };
      }
      if (!(wasReserved && status === 'ok')) {
        const prevLogs = Array.isArray(historyMap[pcId]) ? historyMap[pcId] : [];
        const newLog = {
          status,
          issues: status === 'ok' ? [] : issues,
          notes,
          timestamp: now,
          personName: resolvedPerson,
          department: resolvedDept,
          by: resolvedDept ? `${resolvedPerson} (${resolvedDept})` : resolvedPerson,
        };
        nextHistory = {
          ...historyMap,
          [pcId]: [newLog, ...prevLogs].slice(0, 50),
        };
      }
    }

    persistLabData(next, layout, nextHistory, assetsMap, nextReservedHistory);
    setEditingPcId(null);
    showToast(`${stationName(pcId, labType)} updated.`);
  };

  const handleReportIssue = async (pcId, { issues, notes }) => {
    if (!user || !selectedLab?.id) return;
    try {
      await addDoc(collection(db, 'labs', selectedLab.id, 'issueReports'), {
        pcId,
        issues,
        notes,
        reporterUid: user.uid,
        reporterName: userProfile?.name || user.displayName || user.email,
        reporterRollNo: userProfile?.rollNo || '',
        reporterEmail: user.email || '',
        reporterPhone: userProfile?.phone || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      const station = stationName(pcId, labType);
      const reporter = userProfile?.name || user.displayName || user.email;
      const portalUrl = `${window.location.origin}/?lab=${encodeURIComponent(selectedLab.id)}&pc=${pcId}`;

      if (selectedLab.ownerEmail) {
        sendSilentEmailAlert({
          type: 'issue',
          toEmail: selectedLab.ownerEmail,
          labName: selectedLab.name,
          subject: `[LNMIIT Lab] Issue Reported on ${station} (${selectedLab.name})`,
          summary: `${reporter} reported an issue on ${station} in ${selectedLab.name}.`,
          details: [
            { label: 'Station', value: station },
            { label: 'Issues', value: (issues || []).join(', ') || 'General' },
            { label: 'Notes', value: notes || '—' },
            { label: 'Reported By', value: `${reporter} (${user.email})` },
          ],
          portalUrl,
        });
      }

      const waUrl = buildWhatsAppAlertUrl(
        selectedLab.ownerPhone,
        `Hi ${selectedLab.ownerName || 'Lab In-Charge'}, new issue reported on *${station}* in *${selectedLab.name}*.\nIssues: ${(issues || []).join(', ') || 'General'}\nNotes: ${notes || '—'}\nBy: ${reporter}\nOpen: ${portalUrl}`
      );

      setEditingPcId(null);
      showToast(
        `Issue reported on ${station}!`,
        waUrl ? { label: 'Alert on WhatsApp', href: waUrl } : null
      );
    } catch (err) {
      console.error('Report issue error:', err);
      showToast('Could not submit report. Check Firestore rules.');
    }
  };

  const handleApproveIssueReport = async (rep) => {
    if (!canEdit || !selectedLab?.id) return;
    const now = new Date().toISOString();
    const pcId = rep.pcId;
    const prevEntry = records[pcId];
    const mergedIssues = Array.from(
      new Set([...(prevEntry?.issues || []), ...(rep.issues || [])])
    );
    const mergedNotes = [
      prevEntry?.notes,
      `[Reported by ${rep.reporterName}${rep.reporterRollNo ? ` (${rep.reporterRollNo})` : ''}] ${rep.notes || ''}`.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    const nextRecords = {
      ...records,
      [pcId]: {
        status: 'open',
        issues: mergedIssues,
        notes: mergedNotes,
        updated: now,
      },
    };
    const prevLogs = Array.isArray(historyMap[pcId]) ? historyMap[pcId] : [];
    const ownerPerson = selectedLab.ownerName || user?.displayName || 'Lab In-Charge';
    const ownerDept = selectedLab.department || '';
    const nextHistory = {
      ...historyMap,
      [pcId]: [
        {
          status: 'open',
          issues: rep.issues || [],
          notes: `Approved report from ${rep.reporterName}: ${rep.notes || ''}`.trim(),
          timestamp: now,
          personName: ownerPerson,
          department: ownerDept,
          by: ownerDept ? `${ownerPerson} (${ownerDept})` : ownerPerson,
        },
        ...prevLogs,
      ].slice(0, 50),
    };

    try {
      await persistLabData(nextRecords, layout, nextHistory, assetsMap, reservedHistoryMap);
      await updateDoc(doc(db, 'labs', selectedLab.id, 'issueReports', rep.id), {
        status: 'approved',
        resolvedAt: now,
      });
      showToast(`${stationName(pcId, labType)} marked Open Issue.`);
    } catch (err) {
      console.error('Approve issue report error:', err);
      showToast('Could not approve report.');
    }
  };

  const handleDismissIssueReport = async (rep) => {
    if (!canEdit || !selectedLab?.id) return;
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id, 'issueReports', rep.id), {
        status: 'dismissed',
        resolvedAt: new Date().toISOString(),
      });
      showToast('Issue report dismissed.');
    } catch (err) {
      console.error('Dismiss issue report error:', err);
    }
  };

  const handleAssignTicketToIt = async ({
    pcId,
    issues = [],
    notes = '',
    itMember,
    source = 'pc_editor',
    sourceReportId = null,
  }) => {
    if (!canEdit || !selectedLab?.id || (!itMember?.email)) return;
    if (labType !== 'computer' && GRID_FIXTURES[pcId]?.type !== 'pc') return;
    const now = new Date().toISOString();
    const asset = assetsMap[pcId] || {};
    const pcLabel = stationName(pcId, 'computer');
    const actorName = selectedLab.ownerName || user?.displayName || user?.email || 'Lab In-Charge';

    try {
      await addDoc(collection(db, 'labs', selectedLab.id, 'itTickets'), {
        pcId,
        pcLabel,
        assetCode: asset.assetCode || '',
        ip: asset.ip || '',
        cpuModel: asset.cpuModel || '',
        issues,
        notes,
        assignedToEmail: itMember.email,
        assignedToName: itMember.name || '',
        assignedByUid: user?.uid || '',
        assignedByEmail: user?.email || '',
        assignedByName: actorName,
        status: 'assigned',
        itRemarks: '',
        source,
        sourceReportId,
        createdAt: now,
        updatedAt: now,
      });

      if (sourceReportId) {
        await updateDoc(doc(db, 'labs', selectedLab.id, 'issueReports', sourceReportId), {
          status: 'escalated_it',
          escalatedToIt: itMember.email,
          resolvedAt: now,
        });
      }

      // Ensure PC is marked Open Issue on the Floor Map if currently OK
      if ((records[pcId]?.status || 'ok') === 'ok') {
        const nextRecords = {
          ...records,
          [pcId]: {
            ...(records[pcId] || {}),
            status: 'open',
            issues,
            notes: notes ? `[Escalated to IT: ${itMember.email}] ${notes}` : `Escalated to IT: ${itMember.email}`,
            updated: now,
          },
        };
        const prevLogs = Array.isArray(historyMap[pcId]) ? historyMap[pcId] : [];
        const nextHistory = {
          ...historyMap,
          [pcId]: [
            {
              status: 'open',
              issues,
              notes: `Escalated to IT (${itMember.email}): ${notes}`.trim(),
              timestamp: now,
              personName: actorName,
              department: selectedLab.department || '',
              by: actorName,
            },
            ...prevLogs,
          ].slice(0, 50),
        };
        await persistLabData(nextRecords, layout, nextHistory, assetsMap, reservedHistoryMap);
      }

      const portalUrl = `${window.location.origin}/?lab=${encodeURIComponent(selectedLab.id)}&pc=${pcId}`;
      sendSilentEmailAlert({
        type: 'issue',
        toEmail: itMember.email,
        labName: selectedLab.name,
        subject: `[LNMIIT IT Ticket] ${pcLabel} Repair Needed — ${selectedLab.name}`,
        summary: `${actorName} assigned a PC repair ticket for ${pcLabel} in ${selectedLab.name} (${selectedLab.location || ''}).`,
        details: [
          { label: 'Lab & Location', value: `${selectedLab.name} (${selectedLab.location || 'LNMIIT'})` },
          { label: 'PC / Station', value: pcLabel },
          { label: 'Asset / IP', value: `${asset.assetCode || '—'} · IP: ${asset.ip || '—'}` },
          { label: 'Issues', value: issues.length > 0 ? issues.join(', ') : 'General Repair' },
          { label: 'Notes', value: notes || '—' },
          { label: 'Assigned By', value: `${actorName} (${user?.email || ''})` },
        ],
        portalUrl,
      });

      showToast(`IT Ticket sent & emailed to ${itMember.name || itMember.email}!`);
    } catch (err) {
      console.error('Assign IT ticket error:', err);
      showToast('Could not assign ticket to IT.');
    }
  };

  const healthyPcIds = useMemo(() => {
    const list = [];
    for (let id = 1; id <= totalPcs; id++) {
      if ((records[id]?.status || 'ok') === 'ok') list.push(id);
    }
    return list;
  }, [records, totalPcs]);

  const handleSubmitBooking = async (form) => {
    if (!user || !isVerifiedFaculty || !selectedLab?.id || labType !== 'computer') return;
    try {
      const now = new Date().toISOString();
      await addDoc(collection(db, 'labs', selectedLab.id, 'bookings'), {
        ...form,
        facultyUid: user.uid,
        facultyEmail: user.email || '',
        facultyName: userProfile?.name || user.displayName || 'Faculty',
        facultyDept: userProfile?.department || 'LNMIIT',
        status: 'pending',
        allottedPcs: [],
        backupPcs: [],
        students: [],
        quizPassword: '',
        pcsReleased: false,
        createdAt: now,
      });
      const facultyName = userProfile?.name || user.displayName || 'Faculty / Staff';
      const portalUrl = `${window.location.origin}/?lab=${encodeURIComponent(selectedLab.id)}`;

      if (selectedLab.ownerEmail) {
        sendSilentEmailAlert({
          type: 'booking',
          toEmail: selectedLab.ownerEmail,
          labName: selectedLab.name,
          subject: `[LNMIIT Lab] New PC Lab Booking Request: ${form.quizTitle}`,
          summary: `${facultyName} requested to book ${form.studentCount} PCs in ${selectedLab.name}.`,
          details: [
            { label: 'Course / Quiz', value: form.quizTitle },
            { label: 'Date & Slot', value: `${form.date} · ${form.timeSlot}` },
            { label: 'PCs Requested', value: `${form.studentCount} (+ 5 backup)` },
            { label: 'Requested By', value: `${facultyName} (${user.email})` },
          ],
          portalUrl,
        });
      }

      const waUrl = buildWhatsAppAlertUrl(
        selectedLab.ownerPhone,
        `Hi ${selectedLab.ownerName || 'Lab In-Charge'}, new PC Lab booking request for *${selectedLab.name}*.\nQuiz/Course: ${form.quizTitle}\nDate & Slot: ${form.date} (${form.timeSlot})\nPCs Needed: ${form.studentCount}\nBy: ${facultyName}\nOpen: ${portalUrl}`
      );

      showToast(
        'Lab booking request sent to Lab Creator!',
        waUrl ? { label: 'Alert on WhatsApp', href: waUrl } : null
      );
    } catch (err) {
      console.error('Submit booking error:', err);
      showToast('Could not submit booking request.');
    }
  };

  const handleApproveBooking = async (booking) => {
    if (!canEdit || !selectedLab?.id) return;
    const needed = Number(booking.studentCount) || 1;
    if (healthyPcIds.length < needed + 5) {
      showToast(`Need at least ${needed + 5} Healthy PCs (including 5 backup PCs). Currently ${healthyPcIds.length} healthy.`);
      return;
    }
    const allottedPcs = healthyPcIds.slice(0, needed);
    const backupPcs = healthyPcIds.slice(needed, needed + 5);
    const now = new Date().toISOString();

    try {
      await updateDoc(doc(db, 'labs', selectedLab.id, 'bookings', booking.id), {
        status: 'approved',
        allottedPcs,
        backupPcs,
        approvedAt: now,
        approvedBy: selectedLab.ownerName || user?.displayName || 'Lab In-Charge',
      });
      showToast(`Approved! ${allottedPcs.length} PCs allotted + 5 backup PCs assigned.`);
    } catch (err) {
      console.error('Approve booking error:', err);
      showToast('Could not approve booking.');
    }
  };

  const handleRejectBooking = async (booking, reason) => {
    if (!canEdit || !selectedLab?.id) return;
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id, 'bookings', booking.id), {
        status: 'rejected',
        rejectReason: reason || '',
        resolvedAt: new Date().toISOString(),
      });
      showToast('Booking request rejected.');
    } catch (err) {
      console.error('Reject booking error:', err);
    }
  };

  const handleWithdrawBooking = async (booking) => {
    if (!user || booking.facultyUid !== user.uid || !selectedLab?.id) return;
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id, 'bookings', booking.id), {
        status: 'withdrawn',
        withdrawnAt: new Date().toISOString(),
      });
      showToast('Lab booking withdrawn.');
    } catch (err) {
      console.error('Withdraw booking error:', err);
      showToast('Could not withdraw booking.');
    }
  };

  const handleSaveBookingDetails = async (booking, patch) => {
    if (!selectedLab?.id) return;
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id, 'bookings', booking.id), {
        ...patch,
        detailsUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Save booking details error:', err);
      showToast('Could not save booking details.');
    }
  };

  const handleAddExtraUnits = async (addCount) => {
    if (!canEdit || !selectedLab?.id) return;
    const nextTotal = Math.min(180, totalPcs + addCount);
    if (nextTotal === totalPcs) {
      showToast('Maximum limit of 180 reached.');
      return;
    }
    try {
      await updateDoc(doc(db, 'labs', selectedLab.id), {
        totalPcs: nextTotal,
        updatedAt: new Date().toISOString(),
      });
      showToast(`Added ${nextTotal - totalPcs} extra ${unitLabel}(s) to tray!`);
    } catch (err) {
      console.error('Add extra units error:', err);
      showToast('Could not add extra units.');
    }
  };

  const handleSaveAsset = (pcId, assetObj) => {
    if (!canEdit) return;
    const nextAssets = { ...assetsMap, [pcId]: assetObj };
    persistLabData(records, layout, historyMap, nextAssets);
    showToast(`${pcName(pcId)} configuration saved.`);
  };

  const handleAssetExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canEdit) return;
    try {
      const buf = await file.arrayBuffer();
      const { assets: parsed, count } = parseAssetExcel(buf, totalPcs, labType, assetsMap);
      const nextAssets = { ...assetsMap, ...parsed };
      await persistLabData(records, layout, historyMap, nextAssets);
      showToast(
        `Imported ${labType === 'ece' ? 'Bench Equipment' : 'PC Configuration'} for ${count} ${unitLabel}(s)!`
      );
    } catch (err) {
      console.error('Asset Excel upload error:', err);
      showToast(err?.message || 'Could not parse Excel file.');
    }
  };

  const handleSyncFromGoogleSheet = async (rawUrl, { silent = false } = {}) => {
    if (!canEdit || !selectedLab?.id || !rawUrl) return;
    const url = String(rawUrl).trim();
    if (!url) return;

    let fetchUrl = url;
    if (url.startsWith('https://docs.google.com/spreadsheets/d/')) {
      const pubMatch = url.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
      const gidMatch = url.match(/[?&#]gid=(\d+)/);
      if (pubMatch) {
        fetchUrl = `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?output=csv${
          gidMatch ? `&gid=${gidMatch[1]}&single=true` : ''
        }`;
      } else {
        const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
        if (idMatch) {
          fetchUrl = `https://docs.google.com/spreadsheets/d/${idMatch[1]}/export?format=csv${
            gidMatch ? `&gid=${gidMatch[1]}` : ''
          }`;
        }
      }
    }

    try {
      let rawText = '';
      // 1. Try direct browser fetch first (works directly for Apps Script /exec deployed to Anyone)
      try {
        const directResp = await fetch(fetchUrl, { redirect: 'follow' });
        if (!directResp.ok) throw new Error(`HTTP ${directResp.status}`);
        rawText = await directResp.text();
      } catch {
        // 2. Fallback to Vercel serverless proxy if CORS or redirect blocks direct fetch
        const proxyResp = await fetch('/api/sheet-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        });
        const proxyData = await proxyResp.json().catch(() => ({}));
        if (!proxyResp.ok || !proxyData.ok) {
          throw new Error(proxyData.error || 'Could not fetch Google Sheet');
        }
        rawText = proxyData.text || '';
      }

      const { assets: parsed, count } = parseGoogleSheetPayload(
        rawText,
        totalPcs,
        assetsMap
      );
      const nextAssets = { ...assetsMap, ...parsed };
      const now = new Date().toISOString();
      await updateDoc(doc(db, 'labs', selectedLab.id), {
        assets: nextAssets,
        pcSheetLastSync: now,
        updatedAt: now,
      });
      if (!silent) {
        showToast(`Synced ${count} PC(s) from Google Sheet!`);
      }
    } catch (err) {
      console.error('Google Sheet sync error:', err);
      if (!silent) {
        showToast(err?.message || 'Failed to sync from Google Sheet.');
      }
    }
  };

  useEffect(() => {
    if (
      !canEdit ||
      !selectedLab?.id ||
      labType !== 'computer' ||
      !selectedLab?.pcSheetAutoSync ||
      !selectedLab?.pcSheetUrl
    ) {
      return;
    }
    if (autoSyncedLabIdsRef.current.has(selectedLab.id)) return;
    autoSyncedLabIdsRef.current.add(selectedLab.id);
    handleSyncFromGoogleSheet(selectedLab.pcSheetUrl, { silent: true });
  }, [canEdit, selectedLab?.id, labType, selectedLab?.pcSheetAutoSync, selectedLab?.pcSheetUrl]);

  const handleRestore = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canEdit) return;
    try {
      if (file.size > 1_500_000) throw new Error('Too large');
      const decoded = decodeTrackerData(JSON.parse(await file.text()), totalPcs);
      if (
        window.confirm(
          'Restore this backup? It replaces current PC records and layout for this lab.'
        )
      ) {
        setPicked(null);
        persistLabData(decoded.records, decoded.legacy ? layout : decoded.layout);
        showToast('Backup restored and synced to cloud.');
      }
    } catch {
      showToast('Invalid Lab PC Tracker backup file.');
    }
  };

  const dense = layout.cols > 14;
  const rowsArray = useMemo(() => {
    const list = [];
    for (let r = 0; r < layout.rows; r++) {
      list.push(layout.seats.slice(r * layout.cols, (r + 1) * layout.cols));
    }
    return list;
  }, [layout.rows, layout.cols, layout.seats]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5FA]">
      {/* BookMyShow-style Top Navbar with Top-Right Google Sign-In */}
      <header className="md:sticky md:top-0 z-30 bg-[#333545] text-white shadow-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-lg px-2 py-1 shadow-sm border border-white/80 flex items-center justify-center shrink-0">
              <img
                src="/lnmiit-logo.svg"
                alt="LNMIIT - The LNM Institute of Information Technology"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white leading-tight">
                LNMIIT Central Lab Portal
              </h1>
              <p className="text-[11px] text-slate-300">
                Public Lab Status · @lnmiit.ac.in Staff Management
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Cloud Status Pill */}
            <div
              className={`hidden md:flex px-3 py-1.5 rounded-full text-xs font-medium border items-center gap-1.5 ${
                cloudState.status === 'synced' || cloudState.status === 'connected'
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : cloudState.status === 'error'
                  ? 'bg-[#F84464]/20 border-[#F84464]/50 text-rose-200'
                  : 'bg-white/10 border-white/20 text-slate-200'
              }`}
            >
              {cloudState.status === 'saving' || cloudState.status === 'connecting' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : cloudState.status === 'error' ? (
                <CloudOff className="w-3.5 h-3.5" />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              <span>{cloudState.text}</span>
            </div>

            {canEdit && selectedLab && (
              <button
                type="button"
                onClick={() => setActionCenterOpen(true)}
                className="relative px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                title="Lab Action Center (Low Stock, Overdue Returns, AMC/Calibration & Pending Approvals)"
              >
                <Bell className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Alerts</span>
                {actionAlerts.totalCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] font-mono leading-none">
                    {actionAlerts.totalCount}
                  </span>
                )}
              </button>
            )}
            {selectedLab && (
              <>
                <ActionMenu
                  label="Exports & Backup"
                  icon={Download}
                  variant="nav"
                  align="right"
                  title="Export lab reports, Excel logs, PDFs, or restore backup"
                  items={[
                    { heading: 'Quick Exports' },
                    {
                      label: 'Status Report (CSV)',
                      icon: FileSpreadsheet,
                      onClick: () =>
                        downloadFile(
                          `${selectedLab.name.replace(/\s+/g, '-').toLowerCase()}-report.csv`,
                          'text/csv;charset=utf-8',
                          buildCsv(records, totalPcs)
                        ),
                    },
                    {
                      label: 'Floor Map Backup (JSON)',
                      icon: Download,
                      onClick: () =>
                        downloadFile(
                          `${selectedLab.name.replace(/\s+/g, '-').toLowerCase()}-backup.json`,
                          'application/json',
                          JSON.stringify({ version: 3, records, layout }, null, 2)
                        ),
                    },
                    ...(canEdit
                      ? [
                          { heading: 'Registers & Complete Workbook' },
                          {
                            label: 'Complete Lab Workbook (.xlsx)',
                            icon: FileSpreadsheet,
                            onClick: () => {
                              downloadCompleteLabWorkbook(selectedLab, records, totalPcs, labType, canEdit, exportFilter);
                              showToast('Complete multi-sheet Excel (.xlsx) downloaded!');
                            },
                          },
                          {
                            label: 'Maintenance Register (PDF)',
                            icon: Download,
                            onClick: () => {
                              const ok = downloadMaintenanceRegisterPdf(selectedLab, historyMap, totalPcs, labType, exportFilter);
                              if (!ok) showToast('No maintenance log entries match the selected period.');
                              else showToast('Official Maintenance Register (PDF) downloaded!');
                            },
                          },
                          {
                            label: 'Maintenance Log (Excel)',
                            icon: FileSpreadsheet,
                            onClick: () => {
                              const csv = buildMaintenanceLogCsv(historyMap, totalPcs, exportFilter);
                              if (!csv) {
                                showToast('No maintenance log entries match the selected period.');
                                return;
                              }
                              downloadFile(
                                `${selectedLab.name.replace(/\s+/g, '-').toLowerCase()}-maintenance-log.csv`,
                                'text/csv;charset=utf-8',
                                csv
                              );
                              showToast('Maintenance log downloaded for Excel.');
                            },
                          },
                          {
                            label: 'Reserved Log (Excel)',
                            icon: Lock,
                            onClick: () => {
                              const csv = buildReservedLogCsv(reservedHistoryMap, totalPcs, labType, exportFilter);
                              if (!csv) {
                                showToast('No reserved log entries match the selected period.');
                                return;
                              }
                              downloadFile(
                                `${selectedLab.name.replace(/\s+/g, '-').toLowerCase()}-reserved-log.csv`,
                                'text/csv;charset=utf-8',
                                csv
                              );
                              showToast('Reserved log downloaded for Excel.');
                            },
                          },
                          { heading: 'Backup' },
                          {
                            label: 'Restore Backup (.json)',
                            icon: Upload,
                            onClick: () => fileInputRef.current?.click(),
                          },
                        ]
                      : []),
                  ]}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleRestore}
                />
              </>
            )}

            {/* BookMyShow-style Top-Right Google Sign-In */}
            {authLoading ? (
              <div className="px-3 py-1.5 rounded-lg bg-white/10 text-xs text-slate-300">
                Checking auth...
              </div>
            ) : user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-white/15">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-7 h-7 rounded-full border border-white/30"
                  />
                ) : null}
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <span>{user.displayName || 'LNMIIT User'}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        canCreateLab
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                          : isVerifiedFaculty
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                          : 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                      }`}
                    >
                      {isAdmin
                        ? 'Admin (All Labs)'
                        : canCreateLab
                        ? 'Lab Creator'
                        : isAssignedStaff
                        ? 'Assigned Staff'
                        : isVerifiedFaculty
                        ? `Verified ${userProfile?.role === 'Staff' ? 'Staff' : 'Faculty'} ✓`
                        : 'Student / Faculty'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setUserProfileOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                  title="Edit your saved Roll No, Phone, Dept for auto-fill"
                >
                  <User className="w-3.5 h-3.5 text-sky-300" />
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#F84464] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="px-4 py-1.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in (@lnmiit.ac.in)
              </button>
            )}

            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                isAdmin
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
              }`}
              title="Admin Login & User Whitelist Management"
            >
              <Shield className="w-3.5 h-3.5" />
              {isAdmin ? 'Admin Panel' : 'Admin'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
        {authLoading ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-14 text-center shadow-sm space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#F84464] mx-auto" />
            <p className="text-sm font-semibold text-[#1F2533]">
              Checking @lnmiit.ac.in session...
            </p>
          </section>
        ) : !user ? (
          <div className="space-y-6 py-2">
            {/* Creative LNMIIT-Only Welcome Hero */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#333545] via-[#272938] to-[#1A1C28] text-white p-6 sm:p-10 shadow-xl border border-white/10">
              <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#F84464]/15 blur-3xl pointer-events-none" />
              <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                <div className="space-y-4 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-300">
                    <Lock className="w-3.5 h-3.5" />
                    <span>LNMIIT Campus Only · @lnmiit.ac.in Protected Portal</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="bg-white rounded-xl p-2.5 shadow-md shrink-0">
                      <img
                        src="/lnmiit-logo.svg"
                        alt="LNMIIT"
                        className="h-12 sm:h-14 w-auto object-contain"
                      />
                    </div>
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                        LNMIIT Central Lab Portal
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                        The LNM Institute of Information Technology, Jaipur
                      </p>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                    Unified digital platform for live Lab Floor Maps, ECE &amp; CSE equipment tracking,
                    PC Lab quiz bookings, official Stock &amp; Dead Stock registers, and instant issue reporting.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      className="px-6 py-3 rounded-xl bg-[#F84464] hover:bg-[#E03554] text-sm font-bold text-white shadow-lg flex items-center gap-2 transition-all"
                    >
                      <LogIn className="w-4 h-4" />
                      Sign in with @lnmiit.ac.in
                    </button>
                    <span className="text-xs text-slate-300">
                      For LNMIIT Students, PhD Scholars, Faculty &amp; Staff
                    </span>
                  </div>
                </div>

                <div className="w-full lg:w-80 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-2.5 text-xs">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#F84464]" />
                    <span>Protected Institutional Data</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    All lab floor maps, PC/bench configurations, stock registers, invoices, and booking schedules are hidden from external access.
                  </p>
                  <div className="pt-1 border-t border-white/10 text-[11px] text-emerald-300 font-medium">
                    ✓ Sign in with your official LNMIIT Google ID to continue
                  </div>
                </div>
              </div>
            </section>

            {/* Portal Capabilities Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: Monitor,
                  title: 'Live Lab Floor Maps',
                  desc: 'Real-time station health for CSE PC Labs, ECE 7-Instrument Benches & Mechanical Workshops.',
                },
                {
                  icon: CalendarCheck,
                  title: 'PC Lab Quiz Booking',
                  desc: 'Verified Faculty & Staff slot booking against the Admin timetable with seating PDFs.',
                },
                {
                  icon: Package,
                  title: 'Stock & Audit Registers',
                  desc: 'Consumable, Non-Consumable, Physical Audit & Dead Stock PDFs with Drive bill links.',
                },
                {
                  icon: QrCode,
                  title: 'QR Scan & Issue Tracker',
                  desc: 'Scan any PC or Bench QR label to view SOPs or report hardware issues directly to staff.',
                },
              ].map((card) => {
                const IconComp = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#FFF0F3] text-[#F84464] flex items-center justify-center">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-[#1F2533]">{card.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{card.desc}</p>
                  </div>
                );
              })}
            </section>
          </div>
        ) : (
        <>
        {/* Lab Selector & Lab Profile Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          {departments.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-slate-100">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                Department:
              </span>
              <button
                type="button"
                onClick={() => setDeptFilter('')}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  deptFilter === ''
                    ? 'bg-[#333545] text-white border-[#333545]'
                    : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                All Labs ({labs.length})
              </button>
              {departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setDeptFilter(deptFilter === dept ? '' : dept)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    deptFilter === dept
                      ? 'bg-[#F84464] text-white border-[#F84464]'
                      : 'bg-[#F5F5FA] text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="p-2.5 rounded-lg bg-[#FFF0F3] text-[#F84464]">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-[220px] max-w-md">
              <label
                htmlFor="lab-select"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1"
              >
                Select Lab to View
              </label>
              <select
                id="lab-select"
                value={selectedLabId}
                onChange={(e) => setSelectedLabId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#F5F5FA] px-3 py-2 text-sm font-semibold text-[#1F2533] focus:outline-none focus:ring-2 focus:ring-[#F84464]/40 focus:bg-white"
              >
                {filteredLabs.length === 0 ? (
                  <option value="">No labs available yet</option>
                ) : (
                  filteredLabs.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.name} — {lab.location}
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedLab && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 pl-1">
                {selectedLab.department && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F5F5FA] border border-slate-200 font-bold text-[#333545]">
                    {selectedLab.department}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F84464]" />
                  <strong className="text-[#1F2533]">{selectedLab.location}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#1EA83C]" />
                  <span>{selectedLab.ownerName}</span>
                </span>
                {selectedLab.ownerPhone && (
                  <a
                    href={`tel:${selectedLab.ownerPhone}`}
                    className="flex items-center gap-1.5 hover:text-[#F84464] font-medium"
                  >
                    <Phone className="w-3.5 h-3.5 text-sky-600" />
                    <span>{selectedLab.ownerPhone}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {labs.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setGlobalSearchOpen(true)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#F84464] text-xs font-semibold text-[#1F2533] flex items-center gap-1.5 shadow-sm transition-colors"
                  title="Search across all LNMIIT labs"
                >
                  <Search className="w-4 h-4 text-[#F84464]" />
                  Search All Labs
                </button>
                <ActionMenu
                  label="Campus Tools"
                  icon={BarChart3}
                  variant="dark"
                  align="right"
                  title="Institute-wide dashboards, utilization, No-Dues & multi-lab booking"
                  items={[
                    { heading: 'Institute Dashboards' },
                    {
                      label: 'Free Labs Right Now',
                      icon: Radio,
                      onClick: () => setFreeLabsNowOpen(true),
                    },
                    {
                      label: `All Labs Overview (${labs.length})`,
                      icon: BarChart3,
                      onClick: () => setAllLabsOpen(true),
                    },
                    {
                      label: 'Utilization Heatmap',
                      icon: Activity,
                      onClick: () => setHeatmapModalOpen(true),
                    },
                    {
                      label: 'TV / Kiosk Display Mode',
                      icon: Tv,
                      onClick: () => setKioskOpen(true),
                    },
                    { heading: 'Booking, Audit & Campus' },
                    {
                      label: 'Multi-Lab PC Booking',
                      icon: Layers,
                      onClick: () => setMultiBookingOpen(true),
                    },
                    {
                      label: 'No-Dues Verification',
                      icon: FileCheck2,
                      onClick: () => setNoDuesOpen(true),
                    },
                    {
                      label: 'Duplicate / Anomaly Scanner',
                      icon: ScanSearch,
                      onClick: () => setScannerOpen(true),
                    },
                    {
                      label: 'Campus Lost & Found',
                      icon: PackageSearch,
                      badge: lostFoundItems.filter((i) => !i.claimed).length,
                      onClick: () => setLostFoundOpen(true),
                    },
                    ...(isItSupport || isAdmin
                      ? [
                          { heading: 'IT Support' },
                          {
                            label: 'IT Repair Tickets',
                            icon: Wrench,
                            onClick: () => setItTicketsModalOpen(true),
                          },
                        ]
                      : []),
                  ]}
                />
              </>
            )}
            {canCreateLab ? (
              canAddAnotherLab ? (
                <button
                  type="button"
                  onClick={() => setProfileModal({ open: true, mode: 'create' })}
                  className="px-3.5 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Your Lab
                </button>
              ) : (
                <span
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-500"
                  title="Each Lab Creator may create a maximum of 2 labs"
                >
                  Lab Limit (2/2)
                </span>
              )
            ) : !user ? (
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="px-3.5 py-2 rounded-lg border border-[#F84464] text-[#F84464] hover:bg-[#FFF0F3] text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Sign in (@lnmiit.ac.in)
              </button>
            ) : null}

            {selectedLab && (
              <button
                type="button"
                onClick={() => setSafetyModalOpen(true)}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors ${
                  safetySummary.status === 'compliant'
                    ? 'border-emerald-300 bg-emerald-50 text-[#1EA83C] hover:bg-emerald-100'
                    : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
                title="View or update Lab Safety & Compliance Readiness"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Safety: {safetySummary.label}</span>
              </button>
            )}
            {canEdit && (
              <ActionMenu
                label="Manage Lab"
                icon={SlidersHorizontal}
                variant="light"
                align="right"
                badge={
                  activeLabNotices.length + privateNotes.filter((n) => !n.done).length
                }
                title="Manage Lab Notices, Safety, Private Notes & Profile"
                items={[
                  {
                    label: 'Notices & Downtime',
                    icon: Megaphone,
                    badge: activeLabNotices.length,
                    onClick: () => setNoticeModalOpen(true),
                  },
                  {
                    label: 'Private Notes',
                    icon: StickyNote,
                    badge: privateNotes.filter((n) => !n.done).length,
                    onClick: () => setNotesModalOpen(true),
                  },
                  {
                    label: `Safety (${safetySummary.label})`,
                    icon: ShieldCheck,
                    onClick: () => setSafetyModalOpen(true),
                  },
                  { heading: 'Lab Settings' },
                  {
                    label: 'Edit Lab Profile',
                    icon: Pencil,
                    onClick: () => setProfileModal({ open: true, mode: 'edit' }),
                  },
                  {
                    label: 'Delete Lab',
                    icon: Trash2,
                    danger: true,
                    onClick: handleDeleteLab,
                  },
                ]}
              />
            )}
          </div>
          </div>
        </section>

        {!selectedLab ? (
          <section className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#FFF0F3] text-[#F84464] flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#1F2533]">No Labs Added Yet</h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Sign in with your `@lnmiit.ac.in` account to create your first lab. Once created, authorized campus users can view its live status.
            </p>
            <button
              type="button"
              onClick={() =>
                user ? setProfileModal({ open: true, mode: 'create' }) : handleGoogleLogin()
              }
              className="px-5 py-2.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-sm font-semibold text-white shadow-sm inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {user ? 'Create First Lab' : 'Sign in with @lnmiit.ac.in'}
            </button>
          </section>
        ) : (
          <>
            {activeLabNotices.length > 0 && (
              <div className="space-y-2">
                {activeLabNotices.map((n) => {
                  const isDowntime = n.type === 'downtime';
                  return (
                    <div
                      key={n.id}
                      className={`rounded-xl border px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3 ${
                        isDowntime
                          ? 'border-[#F84464] bg-[#FFF0F3] text-[#D91B42]'
                          : 'border-amber-300 bg-amber-50 text-amber-900'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isDowntime ? (
                          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#F84464]" />
                        ) : (
                          <Megaphone className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                        )}
                        <div className="space-y-0.5">
                          <div className="text-sm font-bold flex flex-wrap items-center gap-2">
                            <span>{n.title}</span>
                            {(n.fromDate || n.toDate) && (
                              <span className="px-2 py-0.5 rounded-full bg-white/80 border border-current/20 text-[10px] font-mono font-bold">
                                {n.fromDate || '…'} → {n.toDate || '…'}
                              </span>
                            )}
                          </div>
                          {n.message && <p className="text-xs opacity-90">{n.message}</p>}
                        </div>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setNoticeModalOpen(true)}
                          className="px-3 py-1 rounded-lg bg-white border border-current/30 text-xs font-semibold hover:bg-white/80 shrink-0"
                        >
                          Manage
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {/* Section Switcher: Floor Map vs Lab Inventory + Asset Excel Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('pcs')}
                  className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 border transition-all ${
                    activeSection === 'pcs'
                      ? 'bg-[#333545] text-white border-[#333545] shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Monitor className="w-4 h-4 text-[#F84464]" />
                  {unitLabel} Floor Map ({totalPcs})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('inventory')}
                  className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 border transition-all ${
                    activeSection === 'inventory'
                      ? 'bg-[#333545] text-white border-[#333545] shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Package className="w-4 h-4 text-[#F84464]" />
                  <span>Lab Inventory ({inventoryList.length})</span>
                  {canEdit && labRequests.filter((r) => r.status === 'pending').length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] font-mono leading-none">
                      {labRequests.filter((r) => r.status === 'pending').length} req
                    </span>
                  )}
                </button>
                {canViewLabManuals && (
                  <button
                    type="button"
                    onClick={() => setManualsModalOpen(true)}
                    className="px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 border bg-white text-[#1F2533] border-slate-200 hover:border-[#F84464] transition-all"
                    title="View / Manage Course Lab Manuals (Faculty & Staff Only)"
                  >
                    <BookOpen className="w-4 h-4 text-[#F84464]" />
                    <span>
                      Lab Manuals ({Array.isArray(selectedLab?.labManuals) ? selectedLab.labManuals.length : 0})
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBtpKitsModalOpen(true)}
                  className="px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 border bg-white text-[#1F2533] border-slate-200 hover:border-[#F84464] transition-all"
                  title="Track BTP / Capstone Project Hardware Kits & Group Allocations"
                >
                  <Cpu className="w-4 h-4 text-[#F84464]" />
                  <span>
                    BTP / Project Kits (
                    {Array.isArray(selectedLab?.btpKits)
                      ? selectedLab.btpKits.filter((k) => k.status === 'issued').length
                      : 0}
                    )
                  </span>
                </button>
              </div>

              {activeSection === 'pcs' && (
                <div className="flex flex-wrap items-center gap-2">
                  {labType === 'computer' && (
                    <button
                      type="button"
                      onClick={() => setBookingModalOpen(true)}
                      className="px-3 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm transition-colors"
                      title="Book this PC Lab for Quiz / Exam (Verified Faculty only)"
                    >
                      <CalendarCheck className="w-3.5 h-3.5 text-[#F84464]" />
                      <span>Book PC Lab</span>
                      {canEdit && labBookings.filter((b) => b.status === 'pending').length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] font-mono leading-none">
                          {labBookings.filter((b) => b.status === 'pending').length}
                        </span>
                      )}
                    </button>
                  )}
                  {!canEdit && user && (
                    <button
                      type="button"
                      onClick={() => setReportsModalOpen(true)}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-300 hover:border-[#F84464] text-xs font-semibold text-[#1F2533] flex items-center gap-1.5 shadow-sm"
                      title="Track status of issues you reported in this lab"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      <span>My Reported Issues ({issueReports.length})</span>
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => setReportsModalOpen(true)}
                        className="px-3 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
                        title="View Student / Faculty Reported Issues"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        <span>Issue Reports</span>
                        {issueReports.filter((r) => r.status === 'pending').length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-[10px] font-mono leading-none">
                            {issueReports.filter((r) => r.status === 'pending').length}
                          </span>
                        )}
                      </button>
                      {labType === 'computer' && (
                        <button
                          type="button"
                          onClick={() => setItTicketsModalOpen(true)}
                          className="px-3 py-2 rounded-lg bg-white border border-slate-300 hover:border-[#F84464] text-xs font-semibold text-[#1F2533] flex items-center gap-1.5 shadow-sm"
                          title="View & manage PC repair tickets escalated to IT Support"
                        >
                          <Wrench className="w-3.5 h-3.5 text-[#F84464]" />
                          <span>IT Tickets</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAuditModalOpen(true)}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
                        title="Annual Physical Stock Verification (Audit Mode)"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Stock Audit</span>
                      </button>
                    </>
                  )}
                  <ActionMenu
                    label="Assets & QR"
                    icon={QrCode}
                    variant="light"
                    align="right"
                    title="Export/Import Floor Map Assets & Download QR Stickers"
                    items={[
                      {
                        label: 'Config Export (Excel)',
                        icon: FileSpreadsheet,
                        onClick: () => {
                          downloadFile(
                            `${selectedLab.name.replace(/\s+/g, '-').toLowerCase()}-configuration.csv`,
                            'text/csv;charset=utf-8',
                            buildAssetsExportCsv(assetsMap, totalPcs, labType)
                          );
                          showToast('Floor Map configuration downloaded for Excel.');
                        },
                      },
                      {
                        label: 'QR Stickers (PDF)',
                        icon: QrCode,
                        onClick: () => {
                          const ok = downloadQrStickersPdf(
                            selectedLab,
                            totalPcs,
                            labType,
                            assetsMap,
                            window.location.origin
                          );
                          if (ok) showToast(`Printable QR Stickers PDF downloaded for ${totalPcs} ${unitPlural}!`);
                        },
                      },
                      ...(canEdit
                        ? [
                            { heading: 'Bulk Asset Upload & Sheet Sync' },
                            ...(labType === 'computer'
                              ? [
                                  {
                                    label: 'Sync Google Sheet',
                                    icon: RefreshCw,
                                    onClick: () => setSheetSyncOpen(true),
                                  },
                                ]
                              : []),
                            {
                              label: 'Upload Assets (Excel)',
                              icon: Upload,
                              onClick: () => assetInputRef.current?.click(),
                            },
                            {
                              label: 'Download Asset Template',
                              icon: Download,
                              onClick: () => {
                                downloadFile(
                                  labType === 'ece'
                                    ? 'ece-bench-equipment-template.csv'
                                    : 'pc-assets-template.csv',
                                  'text/csv;charset=utf-8',
                                  buildAssetTemplateCsv(totalPcs, labType)
                                );
                                showToast('Sample Asset Excel/CSV template downloaded.');
                              },
                            },
                          ]
                        : []),
                    ]}
                  />
                  {canEdit && (
                    <input
                      ref={assetInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      className="hidden"
                      onChange={handleAssetExcelUpload}
                    />
                  )}
                </div>
              )}
            </div>

            {activeSection === 'inventory' ? (
              <InventoryPanel
                lab={selectedLab}
                labName={selectedLab.name}
                allLabs={labs}
                inventory={inventoryList}
                loans={inventoryLoans}
                condemnedItems={selectedLab.condemnedItems || []}
                requests={labRequests}
                user={user}
                userProfile={userProfile}
                exportFilter={exportFilter}
                onExportFilterChange={setExportFilter}
                initialSearch={rackSearch}
                canEdit={canEdit}
                ownerName={selectedLab.ownerName || user?.displayName || ''}
                ownerEmail={selectedLab.ownerEmail || user?.email || ''}
                onToast={showToast}
                onSaveCondemned={async (nextCondemned) => {
                  if (!selectedLab || !canEdit) return;
                  try {
                    await updateDoc(doc(db, 'labs', selectedLab.id), {
                      condemnedItems: nextCondemned,
                      updatedAt: new Date().toISOString(),
                    });
                  } catch (err) {
                    console.error('Save condemned error:', err);
                    showToast('Could not update dead stock register.');
                  }
                }}
                onTransferItem={async (sourceItem, targetLabId, qty, note) => {
                  if (!selectedLab || !canEdit) return;
                  const targetLab = labs.find((l) => l.id === targetLabId);
                  if (!targetLab) return;
                  const now = new Date().toISOString();
                  const transferQty = Math.max(1, Number(qty) || 1);
                  const { unitPrice } = computeItemPricing(sourceItem);

                  // Deduct from source lab
                  const remaining = (Number(sourceItem.totalQty) || 0) - transferQty;
                  const nextSourceInv =
                    remaining > 0
                      ? inventoryList.map((it) =>
                          it.id === sourceItem.id
                            ? {
                                ...it,
                                totalQty: remaining,
                                damagedQty: Math.min(remaining, Number(it.damagedQty) || 0),
                                totalPrice: remaining * unitPrice,
                                updatedAt: now,
                              }
                            : it
                        )
                      : inventoryList.filter((it) => it.id !== sourceItem.id);

                  // Add / merge into destination lab
                  const targetInv = Array.isArray(targetLab.inventory) ? [...targetLab.inventory] : [];
                  const matchIdx = targetInv.findIndex(
                    (it) =>
                      (it.name || '').trim().toLowerCase() === (sourceItem.name || '').trim().toLowerCase() &&
                      (it.itemType || 'Non-Consumable') === (sourceItem.itemType || 'Non-Consumable')
                  );
                  if (matchIdx >= 0) {
                    const ex = targetInv[matchIdx];
                    const nextQty = (Number(ex.totalQty) || 0) + transferQty;
                    const exPrice = computeItemPricing(ex).grandTotal;
                    targetInv[matchIdx] = {
                      ...ex,
                      totalQty: nextQty,
                      totalPrice: exPrice + transferQty * unitPrice,
                      unitPrice: nextQty > 0 ? (exPrice + transferQty * unitPrice) / nextQty : unitPrice,
                      updatedAt: now,
                    };
                  } else {
                    targetInv.unshift({
                      ...sourceItem,
                      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                      totalQty: transferQty,
                      damagedQty: 0,
                      totalPrice: transferQty * unitPrice,
                      unitPrice,
                      updatedAt: now,
                    });
                  }

                  const logEntry = {
                    id: `tr_${Date.now()}`,
                    itemName: sourceItem.name,
                    itemType: sourceItem.itemType || 'Non-Consumable',
                    qty: transferQty,
                    fromLabName: selectedLab.name,
                    toLabName: targetLab.name,
                    note: (note || '').trim(),
                    transferredAt: now,
                    transferredBy: user?.displayName || user?.email || 'Lab In-Charge',
                  };

                  try {
                    await updateDoc(doc(db, 'labs', selectedLab.id), {
                      inventory: nextSourceInv,
                      transferLogs: [logEntry, ...(selectedLab.transferLogs || [])].slice(0, 100),
                      updatedAt: now,
                    });
                    await updateDoc(doc(db, 'labs', targetLab.id), {
                      inventory: targetInv,
                      transferLogs: [logEntry, ...(targetLab.transferLogs || [])].slice(0, 100),
                      updatedAt: now,
                    });
                    showToast(`Transferred ${transferQty} × "${sourceItem.name}" to ${targetLab.name}!`);
                  } catch (err) {
                    console.error('Inter-lab transfer error:', err);
                    showToast('Could not complete inter-lab transfer.');
                  }
                }}
                onSubmitRequest={async (items, meta) => {
                  if (!user || !selectedLab?.id) return;
                  try {
                    const now = new Date().toISOString();
                    await addDoc(collection(db, 'labs', selectedLab.id, 'requests'), {
                      items,
                      requesterUid: user.uid,
                      requesterEmail: user.email,
                      borrowerName: meta.borrowerName,
                      rollNo: meta.rollNo,
                      phone: meta.phone,
                      email: meta.email || user.email,
                      dueDate: meta.dueDate || '',
                      purpose: meta.purpose || '',
                      status: 'pending',
                      createdAt: now,
                    });
                    // Auto-save profile details if user hasn't saved them yet
                    if (!userProfile && (meta.rollNo || meta.phone)) {
                      setDoc(
                        doc(db, 'users', user.uid),
                        {
                          name: meta.borrowerName || user.displayName || '',
                          role: 'Student',
                          rollNo: meta.rollNo || '',
                          department: 'CSE',
                          phone: meta.phone || '',
                          email: user.email || '',
                          updatedAt: now,
                        },
                        { merge: true }
                      ).catch(() => {});
                    }
                    const portalUrl = `${window.location.origin}/?lab=${encodeURIComponent(selectedLab.id)}`;
                    const itemListStr = (items || []).map((i) => `${i.qty} x ${i.itemName}`).join(', ');
                    if (selectedLab.ownerEmail) {
                      sendSilentEmailAlert({
                        type: 'component',
                        toEmail: selectedLab.ownerEmail,
                        labName: selectedLab.name,
                        subject: `[LNMIIT Lab] Component Request in ${selectedLab.name}`,
                        summary: `${meta.borrowerName} (${meta.rollNo || user.email}) requested lab components.`,
                        details: [
                          { label: 'Items', value: itemListStr },
                          { label: 'Requester', value: `${meta.borrowerName} (${meta.rollNo || '—'})` },
                          { label: 'Purpose', value: meta.purpose || '—' },
                          { label: 'Due Date', value: meta.dueDate || '—' },
                        ],
                        portalUrl,
                      });
                    }
                    const waUrl = buildWhatsAppAlertUrl(
                      selectedLab.ownerPhone,
                      `Hi ${selectedLab.ownerName || 'Lab In-Charge'}, new component request in *${selectedLab.name}*.\nItems: ${itemListStr}\nBy: ${meta.borrowerName} (${meta.rollNo || ''})\nOpen: ${portalUrl}`
                    );
                    showToast(
                      'Component request sent to Lab In-Charge!',
                      waUrl ? { label: 'Alert on WhatsApp', href: waUrl } : null
                    );
                  } catch (err) {
                    console.error('Submit request error:', err);
                    showToast('Could not submit request. Check Firestore rules.');
                  }
                }}
                onApproveRequest={async (req) => {
                  if (!canEdit || !selectedLab?.id) return;
                  try {
                    const now = new Date().toISOString();
                    const newLoans = (req.items || []).map((it, idx) => ({
                      id: `loan_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
                      itemId: it.itemId,
                      itemName: it.itemName,
                      qty: Number(it.qty) || 1,
                      borrowerName: req.borrowerName || '',
                      rollNo: req.rollNo || '',
                      phone: req.phone || '',
                      email: req.email || req.requesterEmail || '',
                      purpose: req.purpose || '',
                      issuedAt: now,
                      dueDate: req.dueDate || '',
                      status: 'issued',
                      returnedAt: null,
                      issuedBy: selectedLab.ownerName || user?.displayName || 'Lab In-Charge',
                    }));
                    await updateDoc(doc(db, 'labs', selectedLab.id), {
                      inventoryLoans: [...newLoans, ...inventoryLoans],
                      updatedAt: now,
                    });
                    await updateDoc(doc(db, 'labs', selectedLab.id, 'requests', req.id), {
                      status: 'approved',
                      resolvedAt: now,
                      resolvedBy: selectedLab.ownerName || user?.displayName || 'Lab In-Charge',
                    });
                    showToast(`Approved & issued to ${req.borrowerName}!`);
                  } catch (err) {
                    console.error('Approve request error:', err);
                    showToast('Could not approve request.');
                  }
                }}
                onRejectRequest={async (req, reason) => {
                  if (!canEdit || !selectedLab?.id) return;
                  try {
                    await updateDoc(doc(db, 'labs', selectedLab.id, 'requests', req.id), {
                      status: 'rejected',
                      rejectReason: reason || '',
                      resolvedAt: new Date().toISOString(),
                      resolvedBy: selectedLab.ownerName || user?.displayName || 'Lab In-Charge',
                    });
                    showToast(`Rejected request from ${req.borrowerName}.`);
                  } catch (err) {
                    console.error('Reject request error:', err);
                    showToast('Could not reject request.');
                  }
                }}
                onSaveInventory={async (nextInventory, nextLoans) => {
                  if (!selectedLab || !canEdit) return;
                  setCloudState({ status: 'saving', text: 'Saving to Firebase...' });
                  try {
                    await updateDoc(doc(db, 'labs', selectedLab.id), {
                      inventory: nextInventory,
                      inventoryLoans: nextLoans,
                      updatedAt: new Date().toISOString(),
                    });
                    setCloudState({ status: 'synced', text: 'Cloud Synced · Live' });
                  } catch (err) {
                    console.error('Save inventory error:', err);
                    setCloudState({ status: 'error', text: 'Cloud save failed' });
                    showToast('Could not save inventory to Firebase.');
                  }
                }}
              />
            ) : (
              <>
            <StatsBar
              counts={counts}
              totalPcs={totalPcs}
              unitPlural={unitPlural}
              filter={filter}
              onFilterChange={setFilter}
            />

            <LayoutToolbar
              canEdit={canEdit}
              arranging={arranging}
              onToggleArranging={() => {
                if (!canEdit) return;
                setArranging((v) => !v);
                setBulkMode(false);
                setBulkSelected([]);
                setPicked(null);
              }}
              bulkMode={bulkMode}
              onToggleBulkMode={() => {
                setBulkMode((v) => !v);
                setBulkSelected([]);
                setPicked(null);
              }}
              bulkCount={bulkSelected.length}
              unplacedCount={unplacedIds.length}
              onSelectAllTray={handleSelectAllTray}
              onClearBulk={() => setBulkSelected([])}
              onReturnSelectedToTray={handleReturnSelectedToTray}
              onAutoFillEmpty={handleAutoFillEmpty}
              filter={filter}
              onFilterChange={setFilter}
              search={search}
              onSearchChange={setSearch}
              layout={layout}
              onResize={handleResize}
              onResetLayout={handleResetLayout}
              onBlankLayout={handleBlankLayout}
            />

            {/* BookMyShow-style Seat Map Card */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs font-medium text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded border-2 border-[#1EA83C] bg-white inline-block" />
                    Healthy
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded border-2 border-[#F84464] bg-[#FFF0F3] inline-block" />
                    Open
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded border-2 border-amber-500 bg-amber-50 inline-block" />
                    In Progress
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded border-2 border-sky-500 bg-sky-50 inline-block" />
                    Resolved
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded border-2 border-violet-600 bg-violet-50 inline-block" />
                    Reserved
                  </span>
                </div>

                {!arranging && (
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F5F5FA] border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setViewMode('map')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                          viewMode === 'map'
                            ? 'bg-white text-[#F84464] shadow-sm'
                            : 'text-slate-600 hover:text-[#1F2533]'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        Seat Map
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                          viewMode === 'list'
                            ? 'bg-white text-[#F84464] shadow-sm'
                            : 'text-slate-600 hover:text-[#1F2533]'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                        Mobile List
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKioskOpen(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
                      title="Open Full-Screen TV / Projector Live Status Board"
                    >
                      <Tv className="w-3.5 h-3.5 text-[#F84464]" />
                      <span className="hidden sm:inline">TV Mode</span>
                    </button>
                  </div>
                )}
              </div>

              {labType === 'ece' && (
                <div className="mb-4 rounded-xl border border-slate-200 bg-[#F5F5FA] p-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                    Bench Equipment Totals:
                  </span>
                  {ECE_BENCH_EQUIPMENT.map((eq) => {
                    let qtySum = 0;
                    let faultyCount = 0;
                    for (let id = 1; id <= totalPcs; id++) {
                      const items = assetsMap[id]?.benchItems || defaultBenchEquipment();
                      const slot = items[eq.code] || { qty: eq.defaultQty, status: 'ok' };
                      qtySum += Number(slot.qty) || 0;
                      if (slot.status === 'faulty') faultyCount++;
                    }
                    return (
                      <span
                        key={eq.code}
                        title={`${eq.name} (Total across ${totalPcs} benches)`}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold flex items-center gap-1.5 ${
                          faultyCount > 0
                            ? 'bg-[#FFF0F3] border-[#F84464]/40 text-[#D91B42]'
                            : 'bg-white border-slate-200 text-[#1F2533]'
                        }`}
                      >
                        <span>{eq.code}: {qtySum}</span>
                        {faultyCount > 0 && (
                          <span className="text-[10px] text-[#D91B42]">({faultyCount} faulty)</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}

              {viewMode === 'list' && !arranging ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {Array.from({ length: totalPcs }, (_, i) => i + 1)
                    .filter((id) => {
                      const state = records[id]?.status || 'ok';
                      return (!filter || state === filter) && matchesSearch(id);
                    })
                    .map((id) => {
                      const entry = records[id];
                      const state = entry?.status || 'ok';
                      const style = STATUS_STYLES[state];
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setEditingPcId(id)}
                          className="text-left rounded-xl border border-slate-200 bg-[#F5F5FA] hover:bg-white hover:border-[#F84464]/50 p-3 flex items-start justify-between gap-3 transition-all shadow-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-sm text-[#1F2533]">
                                {stationName(id, labType)}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${style.badge}`}
                              >
                                {STATUS_LABELS[state]}
                              </span>
                            </div>
                            {labType === 'ece' && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {ECE_BENCH_EQUIPMENT.filter((eq) => {
                                  const bItems = assetsMap[id]?.benchItems || defaultBenchEquipment();
                                  const slot = bItems[eq.code] || { qty: eq.defaultQty };
                                  return (Number(slot.qty) || 0) > 0;
                                }).map((eq) => {
                                  const bItems = assetsMap[id]?.benchItems || defaultBenchEquipment();
                                  const slot = bItems[eq.code] || { qty: eq.defaultQty, status: 'ok' };
                                  const isFaulty = slot.status === 'faulty';
                                  return (
                                    <span
                                      key={eq.code}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                        isFaulty
                                          ? 'bg-[#FFF0F3] text-[#D91B42] border-[#F84464]/40'
                                          : 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/30'
                                      }`}
                                    >
                                      {eq.code}
                                      {slot.qty > 1 ? `×${slot.qty}` : ''}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                            {entry?.issues?.length > 0 && (
                              <p className="mt-1 text-xs font-medium text-[#D91B42] truncate">
                                {entry.issues.join(' · ')}
                              </p>
                            )}
                            {entry?.notes && (
                              <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                                {entry.notes}
                              </p>
                            )}
                          </div>
                          <Monitor className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        </button>
                      );
                    })}
                </div>
              ) : (
                <>
                  <div className="seat-map-wrap space-y-1.5 sm:space-y-2">
                    {rowsArray.map((rowSeats, rIdx) => (
                      <div
                        key={rIdx}
                        className="flex items-center gap-1.5 sm:gap-2.5"
                        style={{ '--cols': layout.cols }}
                      >
                        <span className="w-5 shrink-0 text-center font-mono text-[10px] sm:text-xs font-bold text-slate-500">
                          {rowLabel(rIdx)}
                        </span>
                        <div className="flex-1 seat-grid-row">
                      {rowSeats.map((id, cIdx) => {
                        const index = rIdx * layout.cols + cIdx;
                        const isDropTarget = canEdit && arranging && dragOverIndex === index;

                        if (!id) {
                          return canEdit && arranging ? (
                            <button
                              key={`empty-${index}`}
                              type="button"
                              onClick={() => handleSeatClick(index)}
                              onDragOver={(e) => {
                                if (draggedId !== null) e.preventDefault();
                                setDragOverIndex(index);
                              }}
                              onDragLeave={() => setDragOverIndex(null)}
                              onDrop={(e) => {
                                e.preventDefault();
                                setDragOverIndex(null);
                                if (draggedId !== null) placePC(draggedId, index);
                                setDraggedId(null);
                              }}
                              className={`seat-tile border-dashed text-xs font-mono transition-all flex items-center justify-center ${
                                isDropTarget
                                  ? 'border-[#F84464] bg-[#FFF0F3] text-[#F84464] scale-[1.03]'
                                  : 'border-slate-300 bg-slate-50 text-slate-400 hover:border-[#F84464] hover:text-[#F84464]'
                              }`}
                              title="Empty seat (click or drop PC here)"
                            >
                              +
                            </button>
                          ) : (
                            <div key={`spacer-${index}`} className="seat-tile border-transparent" />
                          );
                        }

                        const entry = records[id];
                        const state = entry?.status || 'ok';
                        const style = STATUS_STYLES[state];
                        const isFx = isFixtureId(id);
                        const dimmed =
                          !arranging &&
                          ((filter && state !== filter) || !matchesSearch(id));
                        const isPicked = canEdit && arranging && !bulkMode && picked === id;
                        const bulkOrder = canEdit && arranging && bulkMode ? bulkSelected.indexOf(id) : -1;

                        return (
                          <button
                            key={id}
                            type="button"
                            disabled={dimmed}
                            draggable={canEdit && arranging && !bulkMode}
                            onDragStart={(e) => {
                              if (!canEdit) return;
                              setDraggedId(id);
                              e.dataTransfer.setData('text/plain', pcName(id));
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverIndex(null);
                            }}
                            onDragOver={(e) => {
                              if (!canEdit || !arranging || draggedId === null) return;
                              e.preventDefault();
                              setDragOverIndex(index);
                            }}
                            onDragLeave={() => setDragOverIndex(null)}
                            onDrop={(e) => {
                              if (!canEdit || !arranging) return;
                              e.preventDefault();
                              setDragOverIndex(null);
                              if (draggedId !== null) placePC(draggedId, index);
                              setDraggedId(null);
                            }}
                            onClick={() => handleSeatClick(index)}
                            title={
                              entry?.issues?.length
                                ? `${stationName(id, labType)}: ${entry.issues.join(', ')}`
                                : `${stationName(id, labType)} · ${STATUS_LABELS[state]}`
                            }
                            className={`seat-tile relative flex flex-col items-center justify-center gap-0.5 transition-all duration-150 overflow-hidden ${
                              isFx ? 'border-dashed' : ''
                            } ${labType === 'ece' && !isFx ? '!min-h-[64px] sm:!min-h-[82px] !p-1.5' : ''} ${style.card} ${style.glow} ${
                              dimmed ? 'opacity-20 grayscale pointer-events-none' : ''
                            } ${canEdit && arranging && !bulkMode ? 'cursor-grab active:cursor-grabbing' : ''} ${
                              isPicked || bulkOrder >= 0 ? 'ring-2 ring-[#F84464] scale-[1.04]' : ''
                            } ${
                              isDropTarget
                                ? 'ring-2 ring-[#F84464] scale-[1.05]'
                                : ''
                            }`}
                          >
                            {canEdit && arranging && !bulkMode && (
                              <GripVertical className="w-3 h-3 opacity-50 absolute top-1 left-0.5 hidden sm:block" />
                            )}
                            {bulkOrder >= 0 && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#F84464] text-white text-[9px] sm:text-[10px] font-bold flex items-center justify-center shadow">
                                {bulkOrder + 1}
                              </span>
                            )}
                            {bulkOrder < 0 && assetsMap[id]?.nextCalibrationDate && assetsMap[id].nextCalibrationDate <= todayStr && (
                              <span
                                className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white"
                                title={`Calibration / Service due (${assetsMap[id].nextCalibrationDate})`}
                              />
                            )}
                            {isFx ? (
                              <>
                                <FixtureIcon
                                  id={id}
                                  className="w-4 h-4 sm:w-5 sm:h-5 shrink-0"
                                />
                                <span className="seat-code font-mono font-bold leading-none">
                                  {GRID_FIXTURES[id].shortLabel}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="seat-code font-mono font-bold">
                                  {dense ? (
                                    String(id).padStart(2, '0')
                                  ) : (
                                    <>
                                      <span className="sm:hidden">{String(id).padStart(2, '0')}</span>
                                      <span className="hidden sm:inline">{stationName(id, labType)}</span>
                                    </>
                                  )}
                                </span>
                                {labType === 'ece' ? (
                                  (() => {
                                    const bItems = assetsMap[id]?.benchItems || defaultBenchEquipment();
                                    const activeEqs = ECE_BENCH_EQUIPMENT.filter((eq) => {
                                      const slot = bItems[eq.code] || { qty: eq.defaultQty };
                                      return (Number(slot.qty) || 0) > 0;
                                    });
                                    return (
                                      <div className="mt-1 w-full hidden sm:grid grid-cols-4 gap-0.5 px-0.5">
                                        {activeEqs.map((eq) => {
                                          const slot = bItems[eq.code] || { qty: eq.defaultQty, status: 'ok' };
                                          const qty = Number(slot.qty) || 0;
                                          const isFaulty = slot.status === 'faulty';
                                          return (
                                            <span
                                              key={eq.code}
                                              title={`${eq.name}: Qty ${qty} (${isFaulty ? 'Faulty' : 'OK'})`}
                                              className={`rounded-[3px] px-0.5 py-[1px] text-[7px] sm:text-[8px] font-mono font-bold leading-tight text-center truncate border ${
                                                isFaulty
                                                  ? 'bg-[#F84464] text-white border-[#D91B42]'
                                                  : 'bg-emerald-50 text-[#1EA83C] border-[#1EA83C]/40'
                                              }`}
                                            >
                                              {eq.code}
                                              {qty > 1 ? `×${qty}` : ''}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    );
                                  })()
                                ) : !dense ? (
                                  <span className="seat-status hidden sm:block font-medium opacity-85 truncate max-w-full">
                                    {STATUS_LABELS[state]}
                                  </span>
                                ) : null}
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
                </>
              )}

              {/* Floor Map Legend & Full Forms */}
              <div className="mt-5 pt-4 border-t border-slate-200 space-y-2.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold uppercase tracking-wider text-slate-400 mr-1">
                    Map Legend:
                  </span>
                  {[
                    { code: 'PC', name: 'Computer / PC' },
                    { code: 'PRJ', name: 'Projector' },
                    { code: 'SCN', name: 'Projector Screen' },
                    { code: 'BRD', name: 'Whiteboard' },
                    { code: 'ALM', name: 'Almirah / Cabinet' },
                    { code: 'GT', name: 'Entry Gate' },
                  ].map((item) => (
                    <span
                      key={item.code}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F5FA] border border-slate-200 text-slate-700"
                    >
                      <strong className="font-mono text-[#333545]">{item.code}</strong>
                      <span className="text-slate-400">=</span>
                      <span>{item.name}</span>
                    </span>
                  ))}
                </div>

                {labType === 'ece' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold uppercase tracking-wider text-slate-400 mr-1">
                      ECE Bench Instruments:
                    </span>
                    {ECE_BENCH_EQUIPMENT.map((eq) => (
                      <span
                        key={eq.code}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50/70 border border-[#1EA83C]/30 text-[#1F2533]"
                      >
                        <strong className="font-mono text-[#1EA83C]">{eq.code}</strong>
                        <span className="text-slate-400">=</span>
                        <span>{eq.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Unplaced PCs & Fixtures Tray (Lab Owner / Authorized Editor Only) */}
            {canEdit && (arranging || unplacedPcIds.length > 0) && (
              <section
                onDragOver={(e) => {
                  if (canEdit && arranging && draggedId !== null) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (!canEdit || !arranging) return;
                  e.preventDefault();
                  if (draggedId !== null) placePC(draggedId, -1);
                  setDraggedId(null);
                }}
                className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#1F2533]">
                      Unplaced {unitPlural} &amp; Fixtures Tray
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-[#F5F5FA] text-slate-600 border border-slate-200">
                      {arranging ? unplacedIds.length : unplacedPcIds.length}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canEdit && arranging && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAddExtraUnits(1)}
                          className="px-3 py-1.5 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white flex items-center gap-1 shadow-sm"
                          title={`Add 1 extra ${unitLabel} to tray`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Extra {unitLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddExtraUnits(5)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#F84464] text-[#F84464] hover:bg-[#FFF0F3] text-xs font-semibold flex items-center gap-1"
                          title={`Add 5 extra ${unitPlural} to tray`}
                        >
                          <Plus className="w-3.5 h-3.5" />5 {unitPlural}
                        </button>
                      </>
                    )}
                    {canEdit && arranging && picked !== null && placedSet.has(picked) && (
                      <button
                        type="button"
                        onClick={() => placePC(picked, -1)}
                        className="px-3 py-1.5 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-medium text-white flex items-center gap-1.5"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Return {stationName(picked, labType)} to tray
                      </button>
                    )}
                  </div>
                </div>

                {(arranging ? unplacedIds : unplacedPcIds).length === 0 ? (
                  <p className="text-xs text-slate-500">
                    All {totalPcs} {unitPlural} and fixtures are placed on the lab map. Drag any item here to unplace it.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {arranging && visibleFixtureIds.some((fxId) => !placedSet.has(fxId)) && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Lab Fixtures{labType !== 'computer' ? ' & Computers (PC 1–PC 30)' : ''} (Projectors ×4 · Screens ×4 · Boards ×4 · Almirahs ×6 · Entry Gates ×2)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {visibleFixtureIds.filter((fxId) => !placedSet.has(fxId)).map((id) => {
                            const state = records[id]?.status || 'ok';
                            const style = STATUS_STYLES[state];
                            const isPicked = canEdit && arranging && !bulkMode && picked === id;
                            const bulkOrder = canEdit && arranging && bulkMode ? bulkSelected.indexOf(id) : -1;
                            return (
                              <button
                                key={id}
                                type="button"
                                draggable={canEdit && arranging && !bulkMode}
                                onDragStart={(e) => {
                                  if (!canEdit || bulkMode) return;
                                  setDraggedId(id);
                                  e.dataTransfer.setData('text/plain', stationName(id, labType));
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                onDragEnd={() => setDraggedId(null)}
                                onClick={() => {
                                  if (bulkMode) toggleBulkPc(id);
                                  else setPicked((prev) => (prev === id ? null : id));
                                }}
                                className={`relative px-2.5 py-1.5 rounded-lg border-2 border-dashed text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                                  style.card
                                } ${isPicked || bulkOrder >= 0 ? 'ring-2 ring-[#F84464]' : ''}`}
                              >
                                <FixtureIcon id={id} className="w-3.5 h-3.5" />
                                {GRID_FIXTURES[id].shortLabel}
                                {bulkOrder >= 0 && (
                                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] leading-none">
                                    {bulkOrder + 1}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {unplacedPcIds.length > 0 && (
                      <div>
                        {arranging && (
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                            Unplaced {unitPlural} ({unplacedPcIds.length})
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                          {unplacedPcIds.map((id) => {
                            const state = records[id]?.status || 'ok';
                            const style = STATUS_STYLES[state];
                            const isPicked = canEdit && arranging && !bulkMode && picked === id;
                            const bulkOrder = canEdit && arranging && bulkMode ? bulkSelected.indexOf(id) : -1;
                            return (
                              <button
                                key={id}
                                type="button"
                                draggable={canEdit && arranging && !bulkMode}
                                onDragStart={(e) => {
                                  if (!canEdit || bulkMode) return;
                                  setDraggedId(id);
                                  e.dataTransfer.setData('text/plain', stationName(id, labType));
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                onDragEnd={() => setDraggedId(null)}
                                onClick={() => {
                                  if (canEdit && arranging) {
                                    if (bulkMode) toggleBulkPc(id);
                                    else setPicked((prev) => (prev === id ? null : id));
                                  } else {
                                    setEditingPcId(id);
                                  }
                                }}
                                className={`relative px-3 py-2 rounded-lg border-2 text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                                  style.card
                                } ${isPicked || bulkOrder >= 0 ? 'ring-2 ring-[#F84464]' : ''}`}
                              >
                                <Monitor className="w-3.5 h-3.5" />
                                {stationName(id, labType)}
                                {bulkOrder >= 0 && (
                                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] leading-none">
                                    {bulkOrder + 1}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
              </>
            )}
          </>
        )}
        </>
        )}
      </main>

      {/* Footer Attribution */}
      <footer className="mt-8 border-t border-slate-200 bg-[#333545] text-slate-300">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <p className="text-center sm:text-left">
            Website designed &amp; developed by{' '}
            <span className="font-semibold text-white">Mr. Shivam Maheshwari</span>,{' '}
            <span>Technical Superintendent, CSE</span>
          </p>
          <a
            href="tel:+919468955596"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-[#F84464] text-white font-semibold transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            +91-9468955596
          </a>
        </div>
      </footer>

      <EditorModal
        pcId={editingPcId}
        labType={labType}
        entry={editingPcId ? records[editingPcId] : null}
        history={editingPcId ? historyMap[editingPcId] || [] : []}
        reservedHistory={editingPcId ? reservedHistoryMap[editingPcId] || [] : []}
        asset={editingPcId ? assetsMap[editingPcId] || null : null}
        defaultPersonName={selectedLab?.ownerName || user?.displayName || ''}
        defaultDepartment={selectedLab?.department || ''}
        readOnly={!canEdit}
        canReport={Boolean(user && !canEdit)}
        onClose={() => setEditingPcId(null)}
        onSave={handleSavePc}
        onSaveAsset={handleSaveAsset}
        onCondemnStation={async (pcId, info) => {
          if (!canEdit || !selectedLab?.id) return;
          const prevAsset = assetsMap[pcId] || {};
          const nextAssets = {
            ...assetsMap,
            [pcId]: { ...prevAsset, condemned: true },
          };
          const deadEntry = {
            id: `dead_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name: info.name,
            itemType: 'Fixed Asset',
            category: 'Floor Map',
            billNo: info.billNo || '',
            purchaseDate: info.purchaseDate || '',
            qty: 1,
            unitPrice: info.unitPrice || 0,
            totalValue: info.unitPrice || 0,
            reason: info.reason || 'Obsolete / Beyond Repair',
            disposalMode: 'Pending Disposal',
            sanctionOrder: '',
            realizedAmount: 0,
            condemnedAt: new Date().toISOString(),
            condemnedBy: selectedLab.ownerName || user?.displayName || 'Lab In-Charge',
          };
          const nextCondemned = [deadEntry, ...(selectedLab.condemnedItems || [])];
          try {
            await updateDoc(doc(db, 'labs', selectedLab.id), {
              assets: nextAssets,
              condemnedItems: nextCondemned,
              updatedAt: new Date().toISOString(),
            });
            setEditingPcId(null);
            showToast(`${stationName(pcId, labType)} moved to Dead Stock Register!`);
          } catch (err) {
            console.error('Condemn station error:', err);
            showToast('Could not move to Dead Stock.');
          }
        }}
        onReportIssue={handleReportIssue}
        itSupportList={itSupportList}
        onAssignToIt={({ pcId, issues, notes, itMember }) =>
          handleAssignTicketToIt({ pcId, issues, notes, itMember, source: 'pc_editor' })
        }
      />

      {(canEdit || user) && (
        <IssueReportsModal
          open={reportsModalOpen}
          labName={selectedLab?.name}
          labType={labType}
          canEdit={canEdit}
          reports={issueReports}
          itSupportList={itSupportList}
          onClose={() => setReportsModalOpen(false)}
          onApprove={handleApproveIssueReport}
          onDismiss={handleDismissIssueReport}
          onAssignToIt={(rep, itMember) =>
            handleAssignTicketToIt({
              pcId: rep.pcId,
              issues: rep.issues || [],
              notes: rep.notes || '',
              itMember,
              source: 'issue_report',
              sourceReportId: rep.id,
            })
          }
        />
      )}

      <ItTicketsModal
        open={itTicketsModalOpen}
        labs={labs}
        user={user}
        isAdmin={isAdmin}
        isItSupport={isItSupport}
        selectedLabId={selectedLabId}
        onClose={() => setItTicketsModalOpen(false)}
        onToast={showToast}
      />

      {canViewLabManuals && selectedLab && (
        <LabManualsModal
          open={manualsModalOpen}
          lab={selectedLab}
          canEdit={canEdit}
          onClose={() => setManualsModalOpen(false)}
          onSaveManuals={async (nextManuals) => {
            if (!canEdit || !selectedLab?.id) return;
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                labManuals: nextManuals,
                updatedAt: new Date().toISOString(),
              });
              showToast('Lab Manuals updated!');
            } catch (err) {
              console.error('Save lab manuals error:', err);
              showToast('Could not save lab manuals.');
            }
          }}
          onToast={showToast}
        />
      )}

      {canEdit && selectedLab && (
        <LabNoticeModal
          open={noticeModalOpen}
          lab={selectedLab}
          canEdit={canEdit}
          onClose={() => setNoticeModalOpen(false)}
          onSaveNotices={async (nextNotices) => {
            if (!canEdit || !selectedLab?.id) return;
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                notices: nextNotices,
                updatedAt: new Date().toISOString(),
              });
              showToast('Lab Notices updated!');
            } catch (err) {
              console.error('Save notices error:', err);
              showToast('Could not save lab notices.');
            }
          }}
          onToast={showToast}
        />
      )}

      {selectedLab && (
        <BtpKitsModal
          open={btpKitsModalOpen}
          lab={selectedLab}
          canEdit={canEdit}
          onClose={() => setBtpKitsModalOpen(false)}
          onSaveKits={async (nextKits) => {
            if (!canEdit || !selectedLab?.id) return;
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                btpKits: nextKits,
                updatedAt: new Date().toISOString(),
              });
              showToast('BTP / Project Kits updated!');
            } catch (err) {
              console.error('Save BTP kits error:', err);
              showToast('Could not save BTP kits.');
            }
          }}
          onToast={showToast}
        />
      )}

      {canEdit && selectedLab && (
        <AuditModal
          open={auditModalOpen}
          lab={selectedLab}
          totalPcs={totalPcs}
          labType={labType}
          assetsMap={assetsMap}
          inventory={inventoryList}
          auditState={selectedLab.auditState || {}}
          onSaveAudit={async (nextAudit) => {
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                auditState: nextAudit,
                updatedAt: new Date().toISOString(),
              });
            } catch (err) {
              console.error('Save audit error:', err);
              showToast('Could not save audit progress.');
            }
          }}
          onClose={() => setAuditModalOpen(false)}
          onToast={showToast}
        />
      )}

      <MultiLabBookingModal
        open={multiBookingOpen}
        labs={labs}
        user={user}
        userProfile={userProfile}
        isVerifiedFaculty={isVerifiedFaculty}
        onClose={() => setMultiBookingOpen(false)}
        onOpenProfile={() => setUserProfileOpen(true)}
        onToast={showToast}
      />

      <LabProfileModal
        open={profileModal.open}
        mode={profileModal.mode}
        initialLab={selectedLab}
        user={user}
        onClose={() => setProfileModal({ open: false, mode: 'create' })}
        onSubmit={handleSaveLabProfile}
      />

      {canEdit && (
        <PrivateNotesModal
          open={notesModalOpen}
          labName={selectedLab?.name}
          ownerEmail={user?.email}
          notes={privateNotes}
          onClose={() => setNotesModalOpen(false)}
          onAddNote={handleAddPrivateNote}
          onToggleDone={handleTogglePrivateNote}
          onDeleteNote={handleDeletePrivateNote}
        />
      )}

      <UserProfileModal
        open={userProfileOpen}
        user={user}
        profile={userProfile}
        isVerifiedFaculty={isVerifiedFaculty}
        facultyRequestStatus={myFacultyRequest?.status || null}
        onClose={() => setUserProfileOpen(false)}
        onSave={async (profileData) => {
          if (!user?.uid) return;
          const now = new Date().toISOString();
          try {
            await setDoc(
              doc(db, 'users', user.uid),
              { ...profileData, updatedAt: now },
              { merge: true }
            );
            if ((profileData.role === 'Faculty' || profileData.role === 'Staff') && !isVerifiedFaculty) {
              await setDoc(doc(db, 'facultyRequests', user.uid), {
                uid: user.uid,
                email: (user.email || '').trim().toLowerCase(),
                name: profileData.name,
                role: profileData.role,
                department: profileData.department,
                rollNo: profileData.rollNo,
                phone: profileData.phone,
                status: 'pending',
                requestedAt: now,
              });
              showToast(`Profile saved & ${profileData.role} verification request sent to Admin!`);
            } else {
              showToast('Profile saved! Details will auto-fill on requests.');
            }
            setUserProfileOpen(false);
          } catch (err) {
            console.error('Save user profile error:', err);
            showToast('Could not save profile. Check Firestore rules.');
          }
        }}
      />

      {labType === 'computer' && (
        <LabBookingModal
          open={bookingModalOpen}
          lab={selectedLab}
          healthyPcIds={healthyPcIds}
          user={user}
          userProfile={userProfile}
          isVerifiedFaculty={isVerifiedFaculty}
          canEdit={canEdit}
          bookings={labBookings}
          onClose={() => setBookingModalOpen(false)}
          onOpenProfile={() => setUserProfileOpen(true)}
          onSubmitBooking={handleSubmitBooking}
          onApproveBooking={handleApproveBooking}
          onRejectBooking={handleRejectBooking}
          onWithdrawBooking={handleWithdrawBooking}
          onSaveBookingDetails={handleSaveBookingDetails}
          onOpenMultiBooking={() => {
            setBookingModalOpen(false);
            setMultiBookingOpen(true);
          }}
          onSaveTimetable={async (nextTimetable) => {
            if (!canEdit || !selectedLab?.id) return;
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                timetable: nextTimetable,
                updatedAt: new Date().toISOString(),
              });
              showToast('Lab weekly timetable saved!');
            } catch (err) {
              console.error('Save timetable error:', err);
              showToast('Could not save timetable.');
            }
          }}
          onToast={showToast}
        />
      )}

      <MultiLabBookingModal
        open={multiBookingOpen}
        labs={labs}
        user={user}
        userProfile={userProfile}
        isVerifiedFaculty={isVerifiedFaculty}
        onClose={() => setMultiBookingOpen(false)}
        onOpenProfile={() => setUserProfileOpen(true)}
        onToast={showToast}
      />

      {selectedLab && (
        <LabSafetyModal
          open={safetyModalOpen}
          lab={selectedLab}
          canEdit={canEdit}
          onClose={() => setSafetyModalOpen(false)}
          onSaveSafety={async (nextSafety) => {
            if (!canEdit || !selectedLab?.id) return;
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                safetyCompliance: nextSafety,
                updatedAt: new Date().toISOString(),
              });
              showToast('Lab Safety & Compliance checklist saved!');
              setSafetyModalOpen(false);
            } catch (err) {
              console.error('Save safety error:', err);
              showToast('Could not save safety checklist.');
            }
          }}
        />
      )}

      <UtilizationHeatmapModal
        open={heatmapModalOpen}
        labs={labs}
        user={user}
        onClose={() => setHeatmapModalOpen(false)}
      />

      {canEdit && selectedLab && (
        <ActionCenterModal
          open={actionCenterOpen}
          labName={selectedLab.name}
          ownerEmail={selectedLab.ownerEmail || user?.email || ''}
          alerts={actionAlerts}
          onClose={() => setActionCenterOpen(false)}
          onJumpInventory={() => setActiveSection('inventory')}
          onJumpBtpKits={() => setBtpKitsModalOpen(true)}
          onJumpRequests={() => setActiveSection('inventory')}
          onJumpBookings={() => setBookingModalOpen(true)}
          onJumpIssues={() => setReportsModalOpen(true)}
          onSelectStation={(pcId) => {
            setActiveSection('pcs');
            setEditingPcId(pcId);
          }}
        />
      )}

      {selectedLab && (
        <KioskDisplayModal
          open={kioskOpen}
          lab={selectedLab}
          records={records}
          layout={layout}
          bookings={labBookings}
          safetySummary={safetySummary}
          activeNotices={activeLabNotices}
          onClose={() => setKioskOpen(false)}
        />
      )}

      <FreeLabsNowModal
        open={freeLabsNowOpen}
        labs={labs}
        user={user}
        onSelectLab={(id) => setSelectedLabId(id)}
        onClose={() => setFreeLabsNowOpen(false)}
      />

      <DataAuditScannerModal
        open={scannerOpen}
        labs={labs}
        onSelectStation={(labId, pcId) => {
          setSelectedLabId(labId);
          setActiveSection('pcs');
          if (pcId) setEditingPcId(pcId);
        }}
        onClose={() => setScannerOpen(false)}
      />

      <LostFoundModal
        open={lostFoundOpen}
        labs={labs}
        items={lostFoundItems}
        user={user}
        userProfile={userProfile}
        isAdmin={isAdmin}
        onSaveItems={async (nextItems) => {
          try {
            await setDoc(doc(db, 'config', 'lostAndFound'), {
              items: nextItems,
              updatedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error('Lost & Found save error:', err);
            showToast('Could not save Lost & Found item.');
          }
        }}
        onClose={() => setLostFoundOpen(false)}
        onToast={showToast}
      />

      {canEdit && selectedLab && (
        <SheetSyncModal
          open={sheetSyncOpen}
          lab={selectedLab}
          onClose={() => setSheetSyncOpen(false)}
          onSaveConfig={async ({ pcSheetUrl, pcSheetAutoSync }) => {
            try {
              await updateDoc(doc(db, 'labs', selectedLab.id), {
                pcSheetUrl,
                pcSheetAutoSync,
                updatedAt: new Date().toISOString(),
              });
              showToast('Google Sheet link saved!');
            } catch (err) {
              console.error('Save sheet config error:', err);
              showToast('Could not save Google Sheet config.');
            }
          }}
          onSyncNow={(url) => handleSyncFromGoogleSheet(url, { silent: false })}
        />
      )}

      <AllLabsOverviewModal
        open={allLabsOpen}
        labs={labs}
        onSelectLab={(id) => setSelectedLabId(id)}
        onClose={() => setAllLabsOpen(false)}
      />

      <NoDuesModal
        open={noDuesOpen}
        labs={labs}
        defaultRollNo={userProfile?.rollNo || ''}
        defaultName={userProfile?.name || user?.displayName || ''}
        defaultDept={userProfile?.department || 'LNMIIT'}
        onClose={() => setNoDuesOpen(false)}
        onToast={showToast}
      />

      <GlobalSearchModal
        open={globalSearchOpen}
        labs={labs}
        onSelectResult={(res) => {
          setSelectedLabId(res.labId);
          if (res.kind === 'station') {
            setActiveSection('pcs');
            if (res.pcId) setEditingPcId(res.pcId);
          } else {
            setActiveSection('inventory');
          }
        }}
        onClose={() => setGlobalSearchOpen(false)}
      />

      <AdminPanelModal
        open={adminOpen}
        isAdmin={isAdmin}
        allowedEmails={allowedEmails}
        verifiedFacultyEmails={verifiedFacultyEmails}
        itSupportList={itSupportList}
        facultyRequests={facultyRequests}
        registeredUsers={registeredUsers}
        labs={labs}
        onClose={() => setAdminOpen(false)}
        onAdminLogin={() => {
          setIsAdmin(true);
          showToast('Logged in as Admin.');
        }}
        onAdminLogout={() => {
          setIsAdmin(false);
          setAdminOpen(false);
          showToast('Admin logged out.');
        }}
        onSaveEmails={async (nextEmails) => {
          try {
            await setDoc(doc(db, 'config', 'allowedUsers'), {
              emails: nextEmails,
              updatedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error('Save allowed users error:', err);
            showToast('Could not save to Firestore. Check config/allowedUsers rules.');
          }
        }}
        onSaveItSupport={async (nextMembers) => {
          try {
            await setDoc(doc(db, 'config', 'itSupport'), {
              members: nextMembers,
              updatedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error('Save IT support error:', err);
            showToast('Could not save IT Support list to Firestore.');
          }
        }}
        onApproveFaculty={async (req) => {
          const email = (req.email || '').trim().toLowerCase();
          const next = verifiedFacultyEmails.includes(email)
            ? verifiedFacultyEmails
            : [...verifiedFacultyEmails, email];
          try {
            await setDoc(doc(db, 'config', 'verifiedFaculty'), {
              emails: next,
              updatedAt: new Date().toISOString(),
            });
            await updateDoc(doc(db, 'facultyRequests', req.id), {
              status: 'approved',
              resolvedAt: new Date().toISOString(),
            });
            if (req.uid) {
              await setDoc(doc(db, 'users', req.uid), { facultyVerified: true }, { merge: true });
            }
            showToast(`Verified ${req.name || email} (${req.role || 'Faculty'})!`);
          } catch (err) {
            console.error('Approve faculty error:', err);
            showToast('Could not approve faculty.');
          }
        }}
        onRejectFaculty={async (req) => {
          try {
            await updateDoc(doc(db, 'facultyRequests', req.id), {
              status: 'rejected',
              resolvedAt: new Date().toISOString(),
            });
            showToast(`Rejected verification for ${req.email}.`);
          } catch (err) {
            console.error('Reject faculty error:', err);
          }
        }}
        onAddVerifiedFaculty={async (email) => {
          if (verifiedFacultyEmails.includes(email)) {
            showToast('Already verified as Faculty.');
            return;
          }
          try {
            await setDoc(doc(db, 'config', 'verifiedFaculty'), {
              emails: [...verifiedFacultyEmails, email],
              updatedAt: new Date().toISOString(),
            });
            showToast(`Verified ${email} as Faculty!`);
          } catch (err) {
            console.error('Add verified faculty error:', err);
            showToast('Could not verify faculty.');
          }
        }}
        onRemoveVerifiedFaculty={async (email) => {
          try {
            await setDoc(doc(db, 'config', 'verifiedFaculty'), {
              emails: verifiedFacultyEmails.filter((e) => e !== email),
              updatedAt: new Date().toISOString(),
            });
            showToast(`Removed ${email} from verified faculty.`);
          } catch (err) {
            console.error('Remove verified faculty error:', err);
          }
        }}
        onUnlockUserRole={async (u) => {
          try {
            await setDoc(doc(db, 'users', u.id), { roleLocked: false }, { merge: true });
            showToast(`Unlocked role for ${u.name || u.email}.`);
          } catch (err) {
            console.error('Unlock role error:', err);
            showToast('Could not unlock role.');
          }
        }}
        onTransferLabOwnership={async (lab, { ownerEmail, ownerName, ownerPhone }) => {
          try {
            if (!allowedEmails.includes(ownerEmail)) {
              await setDoc(doc(db, 'config', 'allowedUsers'), {
                emails: [...allowedEmails, ownerEmail],
                updatedAt: new Date().toISOString(),
              });
            }
            await updateDoc(doc(db, 'labs', lab.id), {
              ownerEmail,
              ownerUid: '',
              ...(ownerName ? { ownerName } : {}),
              ...(ownerPhone ? { ownerPhone } : {}),
              updatedAt: new Date().toISOString(),
            });
            showToast(`Transferred "${lab.name}" to ${ownerEmail}!`);
          } catch (err) {
            console.error('Transfer lab ownership error:', err);
            showToast('Could not transfer lab ownership.');
          }
        }}
        onUpdateLabStaff={async (lab, nextStaffEmails) => {
          try {
            await updateDoc(doc(db, 'labs', lab.id), {
              assignedStaffEmails: nextStaffEmails,
              updatedAt: new Date().toISOString(),
            });
            showToast(`Updated assigned staff for "${lab.name}" (${nextStaffEmails.length}).`);
          } catch (err) {
            console.error('Update lab staff error:', err);
            showToast('Could not update assigned staff.');
          }
        }}
        onSaveTimetable={async (lab, nextEntries) => {
          try {
            await updateDoc(doc(db, 'labs', lab.id), {
              timetableEntries: nextEntries,
              updatedAt: new Date().toISOString(),
            });
            showToast(`Timetable saved for "${lab.name}" (${nextEntries.length} session(s))!`);
          } catch (err) {
            console.error('Save timetable error:', err);
            showToast('Could not save timetable.');
          }
        }}
        onToast={showToast}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#333545] text-white text-sm font-medium shadow-xl border border-white/10 flex items-center gap-3">
          <span>{toast}</span>
          {toastAction?.href && (
            <a
              href={toastAction.href}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-[#0b2e13] text-xs font-bold whitespace-nowrap transition-colors"
            >
              {toastAction.label}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
