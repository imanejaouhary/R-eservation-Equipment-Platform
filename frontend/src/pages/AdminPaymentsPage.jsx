import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CreditCard,
  LayoutDashboard,
  RefreshCw,
  Search,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  Wallet,
} from 'lucide-react';
import Layout from '../components/Layout';
import { paymentApi } from '../api/paymentApi';
import { getAllUsers } from '../api/userApi';

const COMMISSION_RATE = 0.05;

function formatDH(value) {
  return `${Number(value || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [paymentsRes, usersRes] = await Promise.all([
        paymentApi.getAllPayments(),
        getAllUsers().catch(() => ({ data: [] })),
      ]);
      const paymentList = Array.isArray(paymentsRes?.data)
        ? paymentsRes.data
        : paymentsRes?.data?.content ?? [];
      setPayments(paymentList);

      const userList = Array.isArray(usersRes?.data)
        ? usersRes.data
        : Array.isArray(usersRes)
          ? usersRes
          : [];
      const map = {};
      for (const u of userList) {
        if (u?.id != null) {
          map[String(u.id)] =
            [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username || u.email || `User #${u.id}`;
        }
      }
      setUsersMap(map);
    } catch {
      setPayments([]);
      toast.error('Impossible de charger les paiements et commissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const metrics = useMemo(() => {
    const success = payments.filter((p) => p.status === 'SUCCESS');
    const pending = payments.filter((p) => p.status === 'PENDING');
    const failed = payments.filter((p) => p.status === 'FAILED');
    const totalVolume = success.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalCommissions = Number((totalVolume * COMMISSION_RATE).toFixed(2));
    const netAgencyPayout = Number((totalVolume - totalCommissions).toFixed(2));
    return {
      totalCount: payments.length,
      successCount: success.length,
      pendingCount: pending.length,
      failedCount: failed.length,
      totalVolume,
      totalCommissions,
      netAgencyPayout,
    };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (methodFilter !== 'ALL' && (p.paymentMethod || '').toUpperCase() !== methodFilter) return false;
      if (!q) return true;
      const userName = (usersMap[String(p.userId)] || '').toLowerCase();
      return (
        String(p.id || '').includes(q) ||
        String(p.reservationId || '').includes(q) ||
        String(p.userId || '').includes(q) ||
        (p.transactionId || '').toLowerCase().includes(q) ||
        (p.paymentMethod || '').toLowerCase().includes(q) ||
        userName.includes(q)
      );
    });
  }, [payments, statusFilter, methodFilter, search, usersMap]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2.5">
              <CreditCard className="w-6 h-6 text-[#1B6A2E] dark:text-emerald-400" />
              Paiements &amp; Commissions
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Suivi des transactions de la plateforme, revenus bruts (GMV) et commissions (5 %).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Dashboard
            </Link>
          </div>
        </header>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              <span>Volume total (GMV)</span>
              <Wallet className="w-4 h-4 text-gray-400" />
            </div>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
              {loading ? '—' : formatDH(metrics.totalVolume)}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Sur {metrics.successCount} paiement(s) confirmé(s)
            </p>
          </div>

          <div className="bg-[#EDF7F0] dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-emerald-500/20 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#1B6A2E] dark:text-emerald-400">
              <span>Commissions (5 %)</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#1B6A2E] dark:text-emerald-300 mt-2">
              {loading ? '—' : formatDH(metrics.totalCommissions)}
            </p>
            <p className="text-xs text-[#1B6A2E]/80 dark:text-emerald-400/80 mt-1">
              Revenu net plateforme
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              <span>Reversement agences (95 %)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
              {loading ? '—' : formatDH(metrics.netAgencyPayout)}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Part nette des propriétaires
            </p>
          </div>

          <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              <span>Statut des transactions</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
              {loading ? '—' : metrics.totalCount}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {metrics.successCount} réussis · {metrics.pendingCount} en attente · {metrics.failedCount} échoués
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par N° transaction, réservation, client..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1B6A2E]/30"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'SUCCESS', 'PENDING', 'FAILED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#16532D] text-white'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/10'
                }`}
              >
                {st === 'ALL' ? 'Tous' : st}
              </button>
            ))}
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200"
            >
              <option value="ALL">Toutes méthodes</option>
              <option value="CARD">CARD</option>
              <option value="VIREMENT">VIREMENT</option>
              <option value="CASH">CASH</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-12 bg-gray-100 dark:bg-white/5 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <CreditCard className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Aucune transaction trouvée
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Aucun paiement ne correspond aux filtres sélectionnés.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    <th className="py-3 px-4">Transaction</th>
                    <th className="py-3 px-4">Réservation</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Méthode</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 px-4 text-right">Montant</th>
                    <th className="py-3 px-4 text-right">Commission (5 %)</th>
                    <th className="py-3 px-4 text-right">Net Agence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                  {filtered.map((p) => {
                    const amount = Number(p.amount || 0);
                    const commission = Number((amount * COMMISSION_RATE).toFixed(2));
                    const net = Number((amount - commission).toFixed(2));
                    const userName = usersMap[String(p.userId)] || `Client #${p.userId || '—'}`;
                    return (
                      <tr key={p.id} className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-900 dark:text-white">
                          {p.transactionId || `PAY-${p.id}`}
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-600 dark:text-gray-300">
                          #{p.reservationId}
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-xs font-semibold text-gray-900 dark:text-white">{userName}</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">ID #{p.userId || '—'}</p>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-gray-700 dark:text-gray-300">
                          {p.paymentMethod || 'CARD'}
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {p.paymentDate ? String(p.paymentDate).slice(0, 16).replace('T', ' ') : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                              p.status === 'SUCCESS'
                                ? 'bg-emerald-500/10 text-[#1B6A2E] dark:text-emerald-400'
                                : p.status === 'FAILED'
                                  ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {p.status === 'SUCCESS' && <CheckCircle2 className="w-3 h-3" />}
                            {p.status === 'FAILED' && <XCircle className="w-3 h-3" />}
                            {p.status === 'PENDING' && <Clock className="w-3 h-3" />}
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-gray-900 dark:text-white whitespace-nowrap">
                          {formatDH(amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#1B6A2E] dark:text-emerald-400 whitespace-nowrap">
                          {formatDH(commission)}
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {formatDH(net)}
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
    </Layout>
  );
}
