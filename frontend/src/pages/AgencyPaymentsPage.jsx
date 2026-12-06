import { Link } from 'react-router-dom';
import { CreditCard, LayoutDashboard, Tractor } from 'lucide-react';
import Layout from '../components/Layout';
import AgencyPaymentsSection from '../components/AgencyPaymentsSection';
import { useAuth } from '../context/AuthContext';
import { getEffectiveAgencyOwnerId } from '../utils/devAgency';

export default function AgencyPaymentsPage() {
  const { currentUser } = useAuth();
  const effectiveOwnerId = currentUser?.id ?? getEffectiveAgencyOwnerId();

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2.5">
              <CreditCard className="w-6 h-6 text-[#1B6A2E] dark:text-emerald-400" />
              Agency Payments &amp; Payouts
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Revenus et versements calculés uniquement sur vos réservations terminées (Completed).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/equipments/manage"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              <Tractor className="w-3.5 h-3.5" />
              My equipments
            </Link>
            <Link
              to="/agency/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Dashboard
            </Link>
          </div>
        </header>

        <AgencyPaymentsSection ownerId={effectiveOwnerId} />
      </div>
    </Layout>
  );
}
