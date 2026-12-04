import { useState, useEffect, useCallback } from 'react';
import CustomSelect from './CustomSelect';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
  FileText,
  ShieldCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Tractor,
  Calendar,
  Plus,
  Trash2,
  Save,
  Loader2,
  ExternalLink,
  Upload,
  LayoutDashboard,
} from 'lucide-react';
import { getAgencyProfile, updateAgencyProfile } from '../api/userApi';
import { equipmentApi } from '../api/equipmentApi';
import { reservationApi } from '../api/reservationApi';

const VERIFICATION_BADGE = {
  VERIFIED: {
    label: 'Agence vérifiée',
    classes: 'bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6A2E] dark:text-emerald-400 border-green-200 dark:border-emerald-800',
    icon: ShieldCheck,
  },
  SUSPENDED: {
    label: 'Agence suspendue',
    classes: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800',
    icon: AlertTriangle,
  },
  PENDING: {
    label: 'En attente de vérification',
    classes: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    icon: Clock,
  },
};

const EMPTY_FORM = {
  companyName: '',
  logoUrl: '',
  description: '',
  businessSector: '',
  foundedYear: '',
  address: '',
  city: '',
  region: '',
  businessPhone: '',
  businessEmail: '',
  website: '',
  ice: '',
  taxId: '',
  tradeRegister: '',
  documents: [],
};

export default function AgencyProfileSection({ userId, accountProfile }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [verifiedAt, setVerifiedAt] = useState(null);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Nouveau document justificatif
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('RC');
  const [docUrl, setDocUrl] = useState('');
  const [docError, setDocError] = useState('');

  // Statistiques réelles (equipment-service & reservation-service)
  const [statsLoading, setStatsLoading] = useState(true);
  const [equipmentStats, setEquipmentStats] = useState({
    available: null,
    total: null,
    active: null,
    inactive: null,
  });
  const [reservationStats, setReservationStats] = useState({
    available: null,
    total: null,
    pending: null,
    confirmed: null,
    completed: null,
  });

  const loadAgencyData = useCallback(async () => {
    if (!userId) return;
    setLoadingProfile(true);
    setProfileError('');
    try {
      const res = await getAgencyProfile(userId);
      const data = res?.data ?? res;
      setForm({
        companyName: data?.companyName || '',
        logoUrl: data?.logoUrl || '',
        description: data?.description || '',
        businessSector: data?.businessSector || '',
        foundedYear: data?.foundedYear ? String(data.foundedYear) : '',
        address: data?.address || '',
        city: data?.city || '',
        region: data?.region || '',
        businessPhone: data?.businessPhone || '',
        businessEmail: data?.businessEmail || '',
        website: data?.website || '',
        ice: data?.ice || '',
        taxId: data?.taxId || '',
        tradeRegister: data?.tradeRegister || '',
        documents: Array.isArray(data?.documents) ? data.documents : [],
      });
      setVerificationStatus(data?.verificationStatus || 'PENDING');
      setVerificationNotes(data?.verificationNotes || '');
      setVerifiedAt(data?.verifiedAt || null);
    } catch (err) {
      setProfileError(
        err?.response?.data?.message || "Impossible de charger le profil professionnel de l'agence."
      );
    } finally {
      setLoadingProfile(false);
    }
  }, [userId]);

  const loadRealActivityStats = useCallback(async () => {
    if (!userId) return;
    setStatsLoading(true);
    try {
      const [totalEqRes, availEqRes, unavailEqRes, resBookings] = await Promise.allSettled([
        equipmentApi.getEquipments({ ownerId: userId, size: 1 }),
        equipmentApi.getEquipments({ ownerId: userId, isAvailable: true, size: 1 }),
        equipmentApi.getEquipments({ ownerId: userId, isAvailable: false, size: 1 }),
        reservationApi.getReservationsByOwner(userId),
      ]);

      const extractCount = (result) =>
        result.value?.data?.totalElements ??
        (Array.isArray(result.value?.data) ? result.value.data.length : null);

      if (
        totalEqRes.status === 'fulfilled' &&
        availEqRes.status === 'fulfilled' &&
        unavailEqRes.status === 'fulfilled'
      ) {
        setEquipmentStats({
          available: true,
          total: extractCount(totalEqRes),
          active: extractCount(availEqRes),
          inactive: extractCount(unavailEqRes),
        });
      } else {
        setEquipmentStats({ available: false, total: null, active: null, inactive: null });
      }

      if (resBookings.status === 'fulfilled' && Array.isArray(resBookings.value?.data)) {
        const list = resBookings.value.data;
        setReservationStats({
          available: true,
          total: list.length,
          pending: list.filter((r) => r.status === 'PENDING').length,
          confirmed: list.filter((r) => r.status === 'CONFIRMED').length,
          completed: list.filter((r) => r.status === 'COMPLETED').length,
        });
      } else {
        setReservationStats({
          available: false,
          total: null,
          pending: null,
          confirmed: null,
          completed: null,
        });
      }
    } finally {
      setStatsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadAgencyData();
    loadRealActivityStats();
  }, [loadAgencyData, loadRealActivityStats]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setSaveError('Le logo ne doit pas dépasser 1 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setDocError('Le fichier justificatif ne doit pas dépasser 1 Mo.');
      return;
    }
    setDocError('');
    if (!docTitle.trim()) {
      setDocTitle(file.name);
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddDocument = () => {
    setDocError('');
    if (!docTitle.trim() || !docUrl.trim()) {
      setDocError('Veuillez saisir un intitulé et fournir un lien ou un fichier justificatif.');
      return;
    }
    const newDoc = {
      title: docTitle.trim(),
      documentType: docType,
      fileUrl: docUrl.trim(),
    };
    setForm((prev) => ({
      ...prev,
      documents: [...prev.documents, newDoc],
    }));
    setDocTitle('');
    setDocUrl('');
  };

  const handleRemoveDocument = (index) => {
    setForm((prev) => ({
      ...prev,
      documents: prev.documents.filter((_, idx) => idx !== index),
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    const parsedYear = form.foundedYear.trim() ? Number(form.foundedYear.trim()) : null;
    if (parsedYear !== null && (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100)) {
      setSaveError("L'année de création doit être comprise entre 1900 et 2100.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        companyName: form.companyName,
        logoUrl: form.logoUrl,
        description: form.description,
        businessSector: form.businessSector,
        foundedYear: parsedYear,
        address: form.address,
        city: form.city,
        region: form.region,
        businessPhone: form.businessPhone,
        businessEmail: form.businessEmail,
        website: form.website,
        ice: form.ice,
        taxId: form.taxId,
        tradeRegister: form.tradeRegister,
        documents: form.documents,
      };
      const res = await updateAgencyProfile(userId, payload);
      const updated = res?.data ?? res;
      setVerificationStatus(updated?.verificationStatus || verificationStatus || 'PENDING');
      setVerificationNotes(updated?.verificationNotes || '');
      setVerifiedAt(updated?.verifiedAt || null);
      if (Array.isArray(updated?.documents)) {
        setForm((prev) => ({ ...prev, documents: updated.documents }));
      }
      setSaveSuccess('Profil professionnel de l’agence enregistré avec succès.');
    } catch (err) {
      setSaveError(
        err?.response?.data?.message || "Impossible d'enregistrer le profil professionnel."
      );
    } finally {
      setSaving(false);
    }
  };

  const statusMeta = verificationStatus ? VERIFICATION_BADGE[verificationStatus] : null;
  const StatusIcon = statusMeta?.icon || Clock;

  const displayCompany =
    form.companyName.trim() ||
    [accountProfile?.firstName, accountProfile?.lastName].filter(Boolean).join(' ') ||
    accountProfile?.username ||
    'Agence AgriLoc';

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#1B6B3A]/15 transition-colors';
  const labelClass = 'block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5';

  return (
    <div className="space-y-6">
      {/* Carte d'en-tête Entreprise + Statut de vérification professionnelle */}
      <section className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {form.logoUrl ? (
            <img
              src={form.logoUrl}
              alt={displayCompany}
              className="w-16 h-16 rounded-lg object-cover border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-lg bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6A2E] dark:text-emerald-400 border border-green-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
              <Building2 className="w-8 h-8" />
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-extrabold text-gray-900 truncate">
                {displayCompany}
              </h2>
              {statusMeta && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${statusMeta.classes}`}
                >
                  <StatusIcon className="w-3.5 h-3.5" />
                  {statusMeta.label}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
              {form.businessSector && <span>{form.businessSector}</span>}
              {form.foundedYear && <span>Créée en {form.foundedYear}</span>}
              {(form.city || form.region) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#1B6A2E]" />
                  {[form.city, form.region].filter(Boolean).join(', ')}
                </span>
              )}
            </div>

            {verificationNotes && (
              <p className="text-xs text-gray-500 pt-1">
                Note de vérification : <span className="text-gray-800">{verificationNotes}</span>
              </p>
            )}
            {verifiedAt && verificationStatus === 'VERIFIED' && (
              <p className="text-[11px] text-[#1B6A2E]">
                Vérifiée le {String(verifiedAt).slice(0, 10)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/agency/dashboard"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white dark:bg-[#141A15] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Dashboard agence
          </Link>
          <Link
            to="/equipments/manage"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors"
          >
            <Tractor className="w-3.5 h-3.5" />
            Gérer le parc matériel
          </Link>
        </div>
      </section>

      {profileError && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{profileError}</span>
        </div>
      )}

      {/* Activité réelle sur AgriLoc */}
      <section className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-gray-900 dark:text-white">
              Activité de l&apos;agence sur AgriLoc
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Données dynamiques issues de equipment-service et reservation-service
            </p>
          </div>
          {statsLoading && <span className="text-xs text-gray-400">Synchronisation...</span>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Statistiques Équipements */}
          <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800 uppercase tracking-wide">
                <Tractor className="w-4 h-4 text-[#1B6A2E]" />
                Parc matériel (equipment-service)
              </span>
              {equipmentStats.available === false && (
                <span className="text-[11px] font-medium text-amber-700">Service indisponible</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">Publiés</p>
                <p className="font-display text-xl font-extrabold text-gray-900 mt-0.5">
                  {statsLoading ? '—' : equipmentStats.available ? equipmentStats.total : '—'}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">Disponibles</p>
                <p className="font-display text-xl font-extrabold text-[#1B6A2E] mt-0.5">
                  {statsLoading ? '—' : equipmentStats.available ? equipmentStats.active : '—'}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">Indisponibles</p>
                <p className="font-display text-xl font-extrabold text-amber-700 mt-0.5">
                  {statsLoading ? '—' : equipmentStats.available ? equipmentStats.inactive : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Statistiques Réservations */}
          <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800 uppercase tracking-wide">
                <Calendar className="w-4 h-4 text-[#1B6A2E]" />
                Réservations reçues (reservation-service)
              </span>
              {reservationStats.available === false && (
                <span className="text-[11px] font-medium text-amber-700">Service indisponible</span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">Total reçues</p>
                <p className="font-display text-xl font-extrabold text-gray-900 mt-0.5">
                  {statsLoading ? '—' : reservationStats.available ? reservationStats.total : '—'}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">En attente</p>
                <p className="font-display text-xl font-extrabold text-amber-700 mt-0.5">
                  {statsLoading ? '—' : reservationStats.available ? reservationStats.pending : '—'}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">Confirmées</p>
                <p className="font-display text-xl font-extrabold text-[#1B6A2E] mt-0.5">
                  {statsLoading ? '—' : reservationStats.available ? reservationStats.confirmed : '—'}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200/80">
                <p className="text-[11px] text-gray-500">Terminées</p>
                <p className="font-display text-xl font-extrabold text-gray-700 mt-0.5">
                  {statsLoading ? '—' : reservationStats.available ? reservationStats.completed : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Formulaire de gestion du profil professionnel */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-[#111713] rounded-lg border border-gray-200 dark:border-white/10 p-6 space-y-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-gray-900">
              Dossier professionnel de l&apos;entreprise
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Renseignez l&apos;identité, les coordonnées et les pièces administratives de votre agence.
            </p>
          </div>
          {loadingProfile && <span className="text-xs text-gray-400">Chargement...</span>}
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#EDF7F0] border border-green-200 text-[#1B6A2E] text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}
        {saveError && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Section 1 : Identité de l'agence */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1B6A2E]" />
            1. Identité de l&apos;agence
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="companyName" className={labelClass}>
                Nom commercial de l&apos;agence
              </label>
              <input
                id="companyName"
                name="companyName"
                type="text"
                value={form.companyName}
                onChange={handleFieldChange}
                placeholder="Ex. Atlas Agri Équipements SARL"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="businessSector" className={labelClass}>
                Domaine d&apos;activité
              </label>
              <input
                id="businessSector"
                name="businessSector"
                type="text"
                value={form.businessSector}
                onChange={handleFieldChange}
                placeholder="Ex. Location de matériel agricole, travaux agricoles"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="foundedYear" className={labelClass}>
                Année de création
              </label>
              <input
                id="foundedYear"
                name="foundedYear"
                type="number"
                min="1900"
                max="2100"
                value={form.foundedYear}
                onChange={handleFieldChange}
                placeholder="Ex. 2018"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="logoUrl" className={labelClass}>
                Logo (URL ou fichier image)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="logoUrl"
                  name="logoUrl"
                  type="text"
                  value={form.logoUrl}
                  onChange={handleFieldChange}
                  placeholder="https://... ou importer un fichier"
                  className={inputClass}
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-gray-300 dark:border-white/15 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Importer</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>
              Description de l&apos;agence
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleFieldChange}
              placeholder="Présentez votre parc matériel, vos services (livraison, opérateur certifié, maintenance) et vos zones d'intervention..."
              className={inputClass}
            />
          </div>
        </div>

        {/* Section 2 : Coordonnées professionnelles */}
        <div className="space-y-4 pt-6 border-t border-gray-100">
          <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#1B6A2E]" />
            2. Coordonnées professionnelles
          </h4>

          <div>
            <label htmlFor="address" className={labelClass}>
              Adresse complète
            </label>
            <input
              id="address"
              name="address"
              type="text"
              value={form.address}
              onChange={handleFieldChange}
              placeholder="Ex. Zone Industrielle Lot 14, Route de Meknès"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="city" className={labelClass}>
                Ville
              </label>
              <input
                id="city"
                name="city"
                type="text"
                value={form.city}
                onChange={handleFieldChange}
                placeholder="Ex. Meknès"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="region" className={labelClass}>
                Région
              </label>
              <input
                id="region"
                name="region"
                type="text"
                value={form.region}
                onChange={handleFieldChange}
                placeholder="Ex. Fès-Meknès"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="businessPhone" className={labelClass}>
                Téléphone professionnel
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="businessPhone"
                  name="businessPhone"
                  type="tel"
                  value={form.businessPhone}
                  onChange={handleFieldChange}
                  placeholder="+212 5 35 00 00 00"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="businessEmail" className={labelClass}>
                Adresse e-mail professionnelle
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="businessEmail"
                  name="businessEmail"
                  type="email"
                  value={form.businessEmail}
                  onChange={handleFieldChange}
                  placeholder="contact@entreprise-agri.ma"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="website" className={labelClass}>
                Site web (facultatif)
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="website"
                  name="website"
                  type="text"
                  value={form.website}
                  onChange={handleFieldChange}
                  placeholder="https://www.mon-agence-agri.ma"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3 : Informations administratives & justificatifs */}
        <div className="space-y-4 pt-6 border-t border-gray-100">
          <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1B6A2E]" />
            3. Informations administratives &amp; documents justificatifs
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ice" className={labelClass}>
                ICE (si applicable)
              </label>
              <input
                id="ice"
                name="ice"
                type="text"
                value={form.ice}
                onChange={handleFieldChange}
                placeholder="Ex. 001524896000045"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="taxId" className={labelClass}>
                Identifiant fiscal (IF)
              </label>
              <input
                id="taxId"
                name="taxId"
                type="text"
                value={form.taxId}
                onChange={handleFieldChange}
                placeholder="Ex. 40291833"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="tradeRegister" className={labelClass}>
                Registre de commerce (RC)
              </label>
              <input
                id="tradeRegister"
                name="tradeRegister"
                type="text"
                value={form.tradeRegister}
                onChange={handleFieldChange}
                placeholder="Ex. RC-45821-FES"
                className={inputClass}
              />
            </div>
          </div>

          {/* Documents justificatifs */}
          <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.03] p-4 space-y-3">
            <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
              Documents justificatifs pour vérification professionnelle
            </p>

            {form.documents.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Aucun document justificatif ajouté pour le moment.
              </p>
            ) : (
              <ul className="space-y-2">
                {form.documents.map((doc, idx) => (
                  <li
                    key={`${doc.title}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#111713] px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6A2E] dark:text-emerald-400 font-bold">
                        {doc.documentType}
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-white truncate">{doc.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.fileUrl && (doc.fileUrl.startsWith('http') || doc.fileUrl.startsWith('data:')) && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#1B6A2E] hover:underline font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Voir
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveDocument(idx)}
                        className="inline-flex items-center gap-1 text-red-600 hover:underline font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Retirer
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Intitulé (ex. Extrait RC)"
                className={`${inputClass} sm:col-span-4`}
              />
              <CustomSelect
                value={docType}
                onChange={setDocType}
                className="sm:col-span-2"
                options={[
                  { value: 'RC', label: 'RC' },
                  { value: 'ICE', label: 'ICE' },
                  { value: 'IF', label: 'IF' },
                  { value: 'OTHER', label: 'Autre' },
                ]}
              />
              <input
                type="text"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="Lien URL ou importer un PDF/image"
                className={`${inputClass} sm:col-span-3`}
              />
              <label className="sm:col-span-1 inline-flex items-center justify-center px-2.5 py-2.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] hover:bg-gray-50 dark:hover:bg-white/5 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleDocumentFileUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleAddDocument}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter
              </button>
            </div>
            {docError && <p className="text-xs text-red-600">{docError}</p>}
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100 flex justify-end">
          <button
            type="submit"
            disabled={saving || loadingProfile}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1B6A2E] hover:bg-[#15572F] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Enregistrer le profil professionnel
          </button>
        </div>
      </form>
    </div>
  );
}
