import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  RefreshCw,
  Search,
  TrendingUp,
  CheckCircle2,
  Wallet,
  Receipt,
} from 'lucide-react';
import { equipmentApi } from '../api/equipmentApi';
import { reservationApi } from '../api/reservationApi';
import { paymentApi } from '../api/paymentApi';
import {
  fetchAllAgencyEquipments,
  parsePositiveSafeInteger,
} from './equipment/fleetSummaryUtils';

const COMMISSION_RATE = 0.05;

function formatDH(value) {
  return `${Number(value || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`;
}

export default function AgencyPaymentsSection({ ownerId }) {
  const validOwnerId = parsePositiveSafeInteger(ownerId);

  const [equipments, setEquipments] = useState([]);
  const [completedBookings, setCompletedBookings] = useState([]);
  const [paymentsByRes, setPaymentsByRes] = useState({});
  const [loading, setLoading] = useState(Boolean(validOwnerId));
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');

  const fetchAll = useCallback(async () => {
    if (!validOwnerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [eqRes, bookRes] = await Promise.allSettled([
        fetchAllAgencyEquipments(equipmentApi.getEquipments, validOwnerId),
        reservationApi.getReservationsByOwner(validOwnerId),
      ]);

      const eqList = eqRes.status === 'fulfilled' && Array.isArray(eqRes.value) ? eqRes.value : [];
      setEquipments(eqList);

      const allBookings =
        bookRes.status === 'fulfilled'
          ? Array.isArray(bookRes.value?.data)
            ? bookRes.value.data
            : bookRes.value?.data?.content ?? []
          : [];

      const completed = allBookings
        .filter((b) => b.status === 'COMPLETED')
        .sort((a, b) => (b.id || 0) - (a.id || 0));
      setCompletedBookings(completed);

      if (completed.length > 0) {
        const pResults = await Promise.allSettled(
          completed.map((b) => paymentApi.getPaymentsByReservation(b.id))
        );
        const map = {};
        pResults.forEach((pr, idx) => {
          if (pr.status === 'fulfilled') {
            const list = Array.isArray(pr.value?.data)
              ? pr.value.data
              : pr.value?.data?.content ?? [];
            const success = list.find((p) => p.status === 'SUCCESS') || list[0];
            if (success) {
              map[String(completed[idx].id)] = success;
            }
          }
        });
        setPaymentsByRes(map);
      } else {
        setPaymentsByRes({});
      }
    } finally {
      setLoading(false);
    }
  }, [validOwnerId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const equipmentMap = useMemo(() => {
    const map = {};
    equipments.forEach((eq) => {
      map[String(eq.id)] = eq;
    });
    return map;
  }, [equipments]);

  const rows = useMemo(() => {
    return completedBookings.map((b) => {
      const eq = equipmentMap[String(b.equipmentId)];
      const payment = paymentsByRes[String(b.id)] || null;
      const gross = Number(
        (payment?.status === 'SUCCESS' ? payment.amount : b.totalPrice) ?? b.totalPrice ?? 0
      );
      const fee = Number((gross * COMMISSION_RATE).toFixed(2));
      const net = Number((gross - fee).toFixed(2));
      return {
        booking: b,
        equipmentName: eq?.name || `Equipment #${b.equipmentId}`,
        payment,
        method: payment?.paymentMethod || '—',
        transactionId: payment?.transactionId || `RES-${b.id}`,
        gross,
        fee,
        net,
      };
    });
  }, [completedBookings, equipmentMap, paymentsByRes]);

  const metrics = useMemo(() => {
    const grossRevenue = Number(rows.reduce((sum, r) => sum + r.gross, 0).toFixed(2));
    const platformFee = Number((grossRevenue * COMMISSION_RATE).toFixed(2));
    const netPayout = Number((grossRevenue - platformFee).toFixed(2));
    return {
      grossRevenue,
      platformFee,
      netPayout,
      count: rows.length,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (methodFilter !== 'ALL' && r.method.toUpperCase() !== methodFilter) return false;
      if (!q) return true;
      return (
        r.equipmentName.toLowerCase().includes(q) ||
        String(r.booking.id).includes(q) ||
        r.transactionId.toLowerCase().includes(q) ||
        r.method.toLowerCase().includes(q)
      );
    });
  }, [rows, search, methodFilter]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <span>Gross revenue</span>
            <Wallet className="w-4 h-4 text-gray-400" />
          </div>
          <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {loading ? '—' : formatDH(metrics.grossRevenue)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Completed bookings total</p>
        </div>

        <div className="bg-[#EDF7F0] dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-emerald-500/20 p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#1B6A2E] dark:text-emerald-400">
            <span>Net payout (95%)</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="font-display text-2xl font-extrabold text-[#1B6A2E] dark:text-emerald-300 mt-2">
            {loading ? '—' : formatDH(metrics.netPayout)}
          </p>
          <p className="text-xs text-[#1B6A2E]/80 dark:text-emerald-400/80 mt-1">
            Your agency earnings
          </p>
        </div>

        <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <span>Platform fee (5%)</span>
            <CreditCard className="w-4 h-4 text-gray-400" />
          </div>
          <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {loading ? '—' : formatDH(metrics.platformFee)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Service commission</p>
        </div>

        <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <span>Completed bookings</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {loading ? '—' : metrics.count}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Eligible for payout</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by machine, booking #, or transaction ID..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1B6A2E]/30"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'CARD', 'VIREMENT', 'CASH'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                methodFilter === m
                  ? 'bg-[#16532D] text-white'
                  : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/10'
              }`}
            >
              {m === 'ALL' ? 'All methods' : m}
            </button>
          ))}
          <button
            type="button"
            onClick={fetchAll}
            disabled={loading}
            title="Actualiser"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Payments Table */}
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
              No completed payments found
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Completed bookings and their payouts will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <th className="py-3 px-4">Machine / Booking</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4">Transaction</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Gross</th>
                  <th className="py-3 px-4 text-right">Fee (5%)</th>
                  <th className="py-3 px-4 text-right">Net Payout</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {filtered.map((r) => (
                  <tr key={r.booking.id} className="hover:bg-gray-50/60 dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-gray-900 dark:text-white">{r.equipmentName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Booking #{r.booking.id}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {r.booking.startDate ? String(r.booking.startDate).slice(0, 10) : '—'} →{' '}
                      {r.booking.endDate ? String(r.booking.endDate).slice(0, 10) : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-gray-700 dark:text-gray-300">
                      {r.transactionId}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {r.method}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {formatDH(r.gross)}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-amber-700 dark:text-amber-400 whitespace-nowrap">
                      -{formatDH(r.fee)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#1B6A2E] dark:text-emerald-400 whitespace-nowrap">
                      +{formatDH(r.net)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.payment?.id ? (
                        <Link
                          to={`/payments/${r.payment.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-200 dark:border-white/15 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5"
                        >
                          <Receipt className="w-3 h-3" />
                          Receipt
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
