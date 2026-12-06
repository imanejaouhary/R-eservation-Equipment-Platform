import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CheckCircle2,
  XCircle,
  Clock,
  LayoutDashboard,
  RefreshCw,
  MapPin,
  Search,
  Tractor,
} from 'lucide-react';
import Layout from '../components/Layout';
import { equipmentApi } from '../api/equipmentApi';
import { CATEGORY_LABELS, getEquipmentImage } from '../data/equipmentAssets';
import {
  getEquipmentApprovalsMap,
  setEquipmentApproval,
} from '../utils/equipmentApprovals';

export default function AdminApprovalsPage() {
  const [equipments, setEquipments] = useState([]);
  const [approvals, setApprovals] = useState(getEquipmentApprovalsMap);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [search, setSearch] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    setApprovals(getEquipmentApprovalsMap());
    try {
      const res = await equipmentApi.getEquipments({ size: 100 });
      const raw = Array.isArray(res.data) ? res.data : res.data?.content ?? [];
      setEquipments(raw);
    } catch {
      setEquipments([]);
      toast.error('Unable to load equipments from equipment-service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const enriched = useMemo(() => {
    return equipments.map((eq) => {
      const entry = approvals[String(eq.id)] || { status: 'APPROVED', reason: '' };
      return {
        ...eq,
        approvalStatus: entry.status,
        rejectionReason: entry.reason || '',
      };
    });
  }, [equipments, approvals]);

  const counts = useMemo(() => {
    return {
      ALL: enriched.length,
      PENDING: enriched.filter((e) => e.approvalStatus === 'PENDING').length,
      APPROVED: enriched.filter((e) => e.approvalStatus === 'APPROVED').length,
      REJECTED: enriched.filter((e) => e.approvalStatus === 'REJECTED').length,
    };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((eq) => {
      if (statusFilter !== 'ALL' && eq.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (eq.name || '').toLowerCase().includes(q) ||
        (eq.location || '').toLowerCase().includes(q) ||
        String(eq.ownerId || '').includes(q)
      );
    });
  }, [enriched, statusFilter, search]);

  const handleApprove = async (eq) => {
    setBusyId(eq.id);
    try {
      await equipmentApi.updateAvailability(eq.id, true);
      setEquipmentApproval(eq.id, 'APPROVED', '');
      setApprovals(getEquipmentApprovalsMap());
      setEquipments((prev) =>
        prev.map((item) => (item.id === eq.id ? { ...item, isAvailable: true } : item))
      );
      toast.success(`"${eq.name}" approved and published to Explore.`);
    } catch {
      toast.error('Failed to approve equipment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (eq) => {
    setBusyId(eq.id);
    try {
      await equipmentApi.updateAvailability(eq.id, false);
      setEquipmentApproval(eq.id, 'REJECTED', 'Rejected by administrator');
      setApprovals(getEquipmentApprovalsMap());
      setEquipments((prev) =>
        prev.map((item) => (item.id === eq.id ? { ...item, isAvailable: false } : item))
      );
      toast.success(`"${eq.name}" rejected and hidden from Explore.`);
    } catch {
      toast.error('Failed to reject equipment.');
    } finally {
      setBusyId(null);
    }
  };

  const tabs = [
    { id: 'PENDING', label: 'Pending approval', count: counts.PENDING },
    { id: 'APPROVED', label: 'Approved', count: counts.APPROVED },
    { id: 'REJECTED', label: 'Rejected', count: counts.REJECTED },
    { id: 'ALL', label: 'All listings', count: counts.ALL },
  ];

  return (
    <Layout>
      <div className="py-7">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Machine Approvals
                </h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                  {counts.PENDING} pending
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Review newly published agency machines before they appear to farmers on Explore.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 text-xs font-semibold transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Admin Dashboard
              </Link>
              <button
                type="button"
                onClick={fetchAll}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </header>

          {/* Filter Tabs + Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-white/10">
            <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide">
              {tabs.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer border-b-2 -mb-px ${
                      active
                        ? 'border-[#1B6B3A] dark:border-emerald-400 text-gray-900 dark:text-white font-semibold'
                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 font-medium'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active
                          ? 'text-[#1B6B3A] dark:text-emerald-400 font-semibold'
                          : 'text-gray-400 dark:text-gray-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative pb-2 sm:pb-0">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search machine, location, owner..."
                className="w-full sm:w-64 pl-9 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500"
              />
            </div>
          </div>

          {/* List */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] p-12 text-center">
              <Tractor className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                No machines in this queue
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {statusFilter === 'PENDING'
                  ? 'All submitted agency machines have been reviewed.'
                  : 'Try another filter or search term.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((eq) => (
                <article
                  key={eq.id}
                  className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] overflow-hidden flex flex-col"
                >
                  <div className="h-40 bg-gray-100 dark:bg-white/5 overflow-hidden">
                    <img
                      src={getEquipmentImage(eq)}
                      alt={eq.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-gray-500 dark:text-gray-400">
                        <span>{CATEGORY_LABELS[eq.category] || eq.category}</span>
                        {eq.approvalStatus === 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Approved
                          </span>
                        ) : eq.approvalStatus === 'REJECTED' ? (
                          <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline justify-between gap-2 mt-1">
                        <h3 className="font-bold text-sm text-gray-900 dark:text-white truncate">
                          {eq.name}
                        </h3>
                        <span className="font-bold text-sm text-[#1B6B3A] dark:text-emerald-400 shrink-0">
                          {eq.pricePerDay} DH/d
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{eq.location || 'Location not set'}</span>
                        <span>· Owner #{eq.ownerId ?? '—'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-gray-100 dark:border-white/10">
                      {eq.approvalStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          disabled={busyId === eq.id}
                          onClick={() => handleApprove(eq)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve &amp; Publish
                        </button>
                      )}
                      {eq.approvalStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          disabled={busyId === eq.id}
                          onClick={() => handleReject(eq)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-800/70 text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
