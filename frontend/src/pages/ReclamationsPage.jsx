import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Flag,
  Send,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  XCircle,
  MessageSquareWarning,
} from 'lucide-react';
import Layout from '../components/Layout';
import CustomSelect from '../components/CustomSelect';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole, normalizeRole } from '../utils/roleRoutes';
import {
  addStoredReclamation,
  getStoredReclamations,
  markReclamationRepliesSeen,
} from './AdminReclamationsPage';

const CATEGORIES = [
  { value: 'Booking issue', label: 'Problème de réservation' },
  { value: 'Equipment condition', label: 'État du matériel' },
  { value: 'Payment', label: 'Paiement / Facturation' },
  { value: 'Account', label: 'Compte / Vérification' },
  { value: 'Other', label: 'Autre' },
];

const STATUS_BADGE = {
  OPEN: {
    label: 'Ouverte',
    icon: Clock,
    classes:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  IN_REVIEW: {
    label: 'En cours',
    icon: Eye,
    classes:
      'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  },
  RESOLVED: {
    label: 'Résolue',
    icon: CheckCircle2,
    classes:
      'bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border-emerald-500/25',
  },
  REJECTED: {
    label: 'Rejetée',
    icon: XCircle,
    classes:
      'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  },
};

export default function ReclamationsPage() {
  const { currentUser } = useAuth();
  const role = normalizeRole(currentUser?.role);
  const dashboardPath = getDashboardPathForRole(role);

  const [allReclamations, setAllReclamations] = useState(getStoredReclamations);
  const [category, setCategory] = useState('Booking issue');
  const [targetName, setTargetName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const reporterName =
    currentUser?.companyName ||
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') ||
    currentUser?.username ||
    'Utilisateur';
  const reporterEmail = currentUser?.email || '—';

  const myReclamations = useMemo(() => {
    return allReclamations.filter(
      (r) =>
        (currentUser?.id != null && String(r.reporterId) === String(currentUser.id)) ||
        (reporterEmail !== '—' && r.reporterEmail === reporterEmail)
    );
  }, [allReclamations, currentUser?.id, reporterEmail]);

  useEffect(() => {
    markReclamationRepliesSeen(currentUser);
  }, [currentUser, myReclamations.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error('Veuillez renseigner le sujet et la description de la réclamation.');
      return;
    }

    const { newItem, next } = addStoredReclamation({
      reporterId: currentUser?.id ?? null,
      reporterName,
      reporterEmail,
      reporterRole: role === 'AGENCY' ? 'AGENCY' : 'USER',
      targetName: targetName.trim() || 'Administration AgriLoc',
      category,
      subject: subject.trim(),
      message: message.trim(),
    });

    setAllReclamations(next);
    setSubject('');
    setMessage('');
    setTargetName('');
    toast.success(`Réclamation ${newItem.id} envoyée à l'administrateur.`);
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Flag className="w-5 h-5" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Réclamations &amp; Support Admin
              </h1>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Signalez un litige, un problème de réservation ou de paiement directement à l&apos;équipe d&apos;administration.
            </p>
          </div>
          <Link
            to={dashboardPath}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour au tableau de bord
          </Link>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Create Reclamation Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5 space-y-4 self-start"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-white/10">
              <MessageSquareWarning className="w-4 h-4 text-[#1B6A2E] dark:text-emerald-400" />
              <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                Nouvelle réclamation
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Catégorie
              </label>
              <CustomSelect
                value={category}
                onChange={setCategory}
                options={CATEGORIES}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                {role === 'AGENCY'
                  ? 'Client / Réservation concerné(e) (optionnel)'
                  : 'Agence / Matériel / Réservation concerné(e) (optionnel)'}
              </label>
              <input
                type="text"
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder={
                  role === 'AGENCY'
                    ? 'Ex: Réservation #27 ou nom du client'
                    : 'Ex: Réservation #27, Tracteur John Deere...'
                }
                className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1B6A2E]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Sujet <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Résumé court du problème"
                className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1B6A2E]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Description détaillée <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Décrivez précisément la situation afin que l'administrateur puisse intervenir rapidement..."
                className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1B6A2E]/30 resize-y"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Envoyer la réclamation à l&apos;admin
            </button>
          </form>

          {/* My Reclamations History */}
          <div className="lg:col-span-3 bg-white dark:bg-[#111713] rounded-xl border border-gray-200 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-white/10">
              <div>
                <h2 className="font-display text-sm font-bold text-gray-900 dark:text-white">
                  Mes réclamations envoyées
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Suivez le traitement de vos demandes par l&apos;administrateur
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200">
                {myReclamations.length}
              </span>
            </div>

            {myReclamations.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.02] p-8 text-center">
                <Flag className="w-7 h-7 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Aucune réclamation envoyée
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Utilisez le formulaire ci-contre pour signaler un problème à l&apos;administrateur.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myReclamations.map((rec) => {
                  const meta = STATUS_BADGE[rec.status] || STATUS_BADGE.OPEN;
                  const StatusIcon = meta.icon;
                  return (
                    <div
                      key={rec.id}
                      className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50/60 dark:bg-white/[0.02] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-semibold text-gray-500 dark:text-gray-400">
                            {rec.id}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-gray-200/70 dark:bg-white/10 text-gray-700 dark:text-gray-300 font-medium">
                            {rec.category}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.classes}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {meta.label}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                        {rec.subject}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                        {rec.message}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-gray-400">
                        <span>Concerné : {rec.targetName}</span>
                        <span>
                          {rec.createdAt ? String(rec.createdAt).slice(0, 16).replace('T', ' ') : '—'}
                        </span>
                      </div>
                      {rec.adminNote && (
                        <div className="mt-2 rounded-md border border-emerald-200 dark:border-emerald-500/20 bg-[#EDF7F0] dark:bg-emerald-500/10 px-3 py-2 text-xs text-[#1B6A2E] dark:text-emerald-300">
                          <span className="font-semibold">Réponse admin :</span> {rec.adminNote}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
