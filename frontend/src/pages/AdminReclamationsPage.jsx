import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquareWarning,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  LayoutDashboard,
  X,
  Send,
} from 'lucide-react';
import Layout from '../components/Layout';
import CustomSelect from '../components/CustomSelect';

const STORAGE_KEY = 'agriloc-reclamations';

const INITIAL_RECLAMATIONS = [
  {
    id: 'REC-1042',
    reporterName: 'Karim Benali',
    reporterEmail: 'karim.benali@ferme.ma',
    reporterRole: 'USER',
    targetName: 'Atlas Agri Équipements',
    category: 'Equipment condition',
    subject: 'Hydraulic leak reported on tractor pickup',
    message:
      'Upon pickup of the John Deere 6155M, there was a minor hydraulic oil leak near the rear hitch. The agency replaced the hose 3 hours later, requesting partial day credit.',
    status: 'OPEN',
    adminNote: '',
    createdAt: '2026-12-03T14:20:00Z',
  },
  {
    id: 'REC-1041',
    reporterName: 'AgriPro Meknès',
    reporterEmail: 'contact@agripro-meknes.ma',
    reporterRole: 'AGENCY',
    targetName: 'Youssef El Amrani',
    category: 'Booking issue',
    subject: 'Late return of combine harvester by 1 day',
    message:
      'The renter returned the harvester 24 hours after the agreed end date without prior notice, delaying our next scheduled booking.',
    status: 'IN_REVIEW',
    adminNote: 'Contacted renter to confirm overtime fee calculation.',
    createdAt: '2026-12-02T09:45:00Z',
  },
  {
    id: 'REC-1039',
    reporterName: 'Nadia Chraibi',
    reporterEmail: 'nadia.c@domain.ma',
    reporterRole: 'USER',
    targetName: 'Souss Machines SARL',
    category: 'Payment',
    subject: 'Duplicate service fee charge on cancelled booking',
    message:
      'Booking was cancelled 72 hours before pickup (within free cancellation window), but the service fee still appears as pending on my statement.',
    status: 'RESOLVED',
    adminNote: 'Refund confirmed and receipt re-issued.',
    createdAt: '2026-11-29T16:10:00Z',
  },
];

export function getStoredReclamations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_RECLAMATIONS;
}

export function addStoredReclamation(entry) {
  const existing = getStoredReclamations();
  const nextNum = 1043 + existing.length;
  const newItem = {
    id: `REC-${nextNum}`,
    reporterId: entry.reporterId ?? null,
    reporterName: entry.reporterName || 'Utilisateur',
    reporterEmail: entry.reporterEmail || '—',
    reporterRole: entry.reporterRole || 'USER',
    targetName: entry.targetName || 'Plateforme / Support',
    category: entry.category || 'Booking issue',
    subject: entry.subject || '',
    message: entry.message || '',
    status: 'OPEN',
    adminNote: '',
    createdAt: new Date().toISOString(),
  };
  const next = [newItem, ...existing];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return { newItem, next };
}

function isUsersReclamation(rec, user) {
  if (!user) return false;
  if (user.id != null && rec.reporterId != null && String(rec.reporterId) === String(user.id)) {
    return true;
  }
  if (user.email && rec.reporterEmail && rec.reporterEmail === user.email) {
    return true;
  }
  return false;
}

function getReplySignature(rec) {
  return `${rec.status || ''}|${rec.adminNote || ''}|${rec.updatedAt || ''}`;
}

function hasAdminResponse(rec) {
  return Boolean((rec.adminNote && rec.adminNote.trim() !== '') || (rec.status && rec.status !== 'OPEN'));
}

export function getUnreadReclamationCount(user) {
  if (!user) return 0;
  try {
    const seenRaw = localStorage.getItem(`agriloc-reclamations-seen-${user.id || 'guest'}`);
    const seenMap = seenRaw ? JSON.parse(seenRaw) : {};
    return getStoredReclamations().filter(
      (r) => isUsersReclamation(r, user) && hasAdminResponse(r) && seenMap[r.id] !== getReplySignature(r)
    ).length;
  } catch {
    return 0;
  }
}

export function markReclamationRepliesSeen(user) {
  if (!user) return;
  try {
    const key = `agriloc-reclamations-seen-${user.id || 'guest'}`;
    const seenRaw = localStorage.getItem(key);
    const seenMap = seenRaw ? JSON.parse(seenRaw) : {};
    getStoredReclamations().forEach((r) => {
      if (isUsersReclamation(r, user) && hasAdminResponse(r)) {
        seenMap[r.id] = getReplySignature(r);
      }
    });
    localStorage.setItem(key, JSON.stringify(seenMap));
    window.dispatchEvent(new Event('agriloc-reclamations-updated'));
  } catch {
    // ignore storage errors
  }
}

const STATUS_META = {
  OPEN: {
    label: 'Open',
    classes:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  IN_REVIEW: {
    label: 'In review',
    classes:
      'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  },
  RESOLVED: {
    label: 'Resolved',
    classes:
      'bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border-emerald-500/25',
  },
  REJECTED: {
    label: 'Rejected',
    classes:
      'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  },
};

export default function AdminReclamationsPage() {
  const [reclamations, setReclamations] = useState(getStoredReclamations);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [statusInput, setStatusInput] = useState('OPEN');

  const persist = (next) => {
    setReclamations(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const counts = useMemo(() => {
    return {
      total: reclamations.length,
      open: reclamations.filter((r) => r.status === 'OPEN').length,
      inReview: reclamations.filter((r) => r.status === 'IN_REVIEW').length,
      resolved: reclamations.filter((r) => r.status === 'RESOLVED').length,
    };
  }, [reclamations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reclamations.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q) ||
        r.targetName.toLowerCase().includes(q)
      );
    });
  }, [reclamations, search, statusFilter, categoryFilter]);

  const openModal = (rec) => {
    setSelected(rec);
    setStatusInput(rec.status);
    setNoteInput(rec.adminNote || '');
  };

  const handleSaveResolution = (e) => {
    e.preventDefault();
    if (!selected) return;
    const now = new Date().toISOString();
    const next = reclamations.map((r) =>
      r.id === selected.id
        ? { ...r, status: statusInput, adminNote: noteInput.trim(), updatedAt: now }
        : r
    );
    persist(next);
    window.dispatchEvent(new Event('agriloc-reclamations-updated'));
    setSelected(null);
  };

  const quickSetStatus = (id, nextStatus) => {
    const now = new Date().toISOString();
    const next = reclamations.map((r) =>
      r.id === id ? { ...r, status: nextStatus, updatedAt: now } : r
    );
    persist(next);
    window.dispatchEvent(new Event('agriloc-reclamations-updated'));
  };

  return (
    <Layout>
      <div className="py-7">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Reclamations
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                  {counts.open} open
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Review disputes, booking reports, and user complaints across the platform.
              </p>
            </div>

            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 text-xs font-semibold transition-colors self-start sm:self-center"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Admin Dashboard
            </Link>
          </header>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Total reports
              </p>
              <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-1">
                {counts.total}
              </p>
            </div>
            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Open
              </p>
              <p className="font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {counts.open}
              </p>
            </div>
            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                In review
              </p>
              <p className="font-display text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">
                {counts.inReview}
              </p>
            </div>
            <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Resolved
              </p>
              <p className="font-display text-2xl font-extrabold text-[#1B6A2E] dark:text-emerald-400 mt-1">
                {counts.resolved}
              </p>
            </div>
          </div>

          {/* Reclamations Table Card */}
          <div className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <MessageSquareWarning className="w-4 h-4 text-[#1B6A2E] dark:text-emerald-400" />
                <h2 className="font-bold text-sm text-gray-900 dark:text-white">
                  All reclamations
                </h2>
                <span className="ml-1 px-2 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 text-xs font-semibold">
                  {filtered.length}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID, subject, user..."
                    className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#1B6B3A]/15"
                  />
                </div>

                <CustomSelect
                  variant="compact"
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={[
                    { value: 'ALL', label: 'All categories' },
                    { value: 'Booking issue', label: 'Booking issue' },
                    { value: 'Equipment condition', label: 'Equipment condition' },
                    { value: 'Payment', label: 'Payment' },
                    { value: 'Agency conduct', label: 'Agency conduct' },
                  ]}
                />

                <CustomSelect
                  variant="compact"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: 'ALL', label: 'All statuses' },
                    { value: 'OPEN', label: 'Open' },
                    { value: 'IN_REVIEW', label: 'In review' },
                    { value: 'RESOLVED', label: 'Resolved' },
                    { value: 'REJECTED', label: 'Rejected' },
                  ]}
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-12 text-center text-sm text-gray-500 dark:text-gray-400">
                No reclamations match your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-white/[0.03] border-b border-gray-200 dark:border-white/10 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      <th className="py-3.5 px-5">ID</th>
                      <th className="py-3.5 px-5">Subject</th>
                      <th className="py-3.5 px-5">Reporter</th>
                      <th className="py-3.5 px-5">Category</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-white/10 text-sm">
                    {filtered.map((rec) => {
                      const meta = STATUS_META[rec.status] || STATUS_META.OPEN;
                      return (
                        <tr
                          key={rec.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-4 px-5 text-xs font-mono font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {rec.id}
                          </td>
                          <td className="py-4 px-5 max-w-xs">
                            <p className="font-semibold text-gray-900 dark:text-white truncate">
                              {rec.subject}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              Against: {rec.targetName}
                            </p>
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                              {rec.reporterName}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">
                              {rec.reporterRole} · {rec.createdAt.slice(0, 10)}
                            </p>
                          </td>
                          <td className="py-4 px-5 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            {rec.category}
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${meta.classes}`}
                            >
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {rec.status === 'OPEN' && (
                                <button
                                  type="button"
                                  onClick={() => quickSetStatus(rec.id, 'IN_REVIEW')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  Review
                                </button>
                              )}
                              {rec.status !== 'RESOLVED' && (
                                <button
                                  type="button"
                                  onClick={() => quickSetStatus(rec.id, 'RESOLVED')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Resolve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openModal(rec)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Details
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inspection & Resolution Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-lg rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#111713] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                  {selected.id} · {selected.category}
                </span>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {selected.subject}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveResolution} className="p-5 space-y-4">
              <div className="rounded-lg bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 p-3.5 text-xs space-y-1.5">
                <p className="text-gray-500 dark:text-gray-400">
                  From:{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {selected.reporterName}
                  </span>{' '}
                  ({selected.reporterEmail})
                </p>
                <p className="text-gray-500 dark:text-gray-400">
                  Target:{' '}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {selected.targetName}
                  </span>
                </p>
                <p className="text-gray-700 dark:text-gray-200 pt-1.5 leading-relaxed">
                  {selected.message}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Status
                </label>
                <CustomSelect
                  value={statusInput}
                  onChange={setStatusInput}
                  options={[
                    { value: 'OPEN', label: 'Open' },
                    { value: 'IN_REVIEW', label: 'In review' },
                    { value: 'RESOLVED', label: 'Resolved' },
                    { value: 'REJECTED', label: 'Rejected' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Admin resolution note
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Write internal note or action taken..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Save decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
