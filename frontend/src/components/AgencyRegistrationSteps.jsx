import { useState } from 'react';
import CustomSelect from './CustomSelect';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
  FileText,
  Upload,
  Plus,
  Trash2,
  Check,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

export const AGENCY_STEPS = [
  { id: 1, key: 'A', shortTitle: 'Company', title: 'SECTION A – Company information' },
  { id: 2, key: 'B', shortTitle: 'Contact', title: 'SECTION B – Professional contact details' },
  { id: 3, key: 'C', shortTitle: 'Legal', title: 'SECTION C – Legal information' },
  { id: 4, key: 'D', shortTitle: 'Admin', title: 'SECTION D – Account administrator' },
];

const MOROCCO_REGIONS = {
  'Tanger-Tétouan-Al Hoceïma': ['Tanger', 'Tétouan', 'Al Hoceïma', 'Larache', 'Ksar El Kébir', 'Chefchaouen', 'Ouezzane', 'Fnideq', 'M\'diq'],
  'L\'Oriental': ['Oujda', 'Nador', 'Berkane', 'Taourirt', 'Jerada', 'Guercif', 'Driouch', 'Figuig'],
  'Fès-Meknès': ['Fès', 'Meknès', 'Taza', 'Sefrou', 'Ifrane', 'El Hajeb', 'Boulemane', 'Moulay Yacoub', 'Taounate'],
  'Rabat-Salé-Kénitra': ['Rabat', 'Salé', 'Kénitra', 'Témara', 'Skhirat', 'Khémisset', 'Sidi Kacem', 'Sidi Slimane'],
  'Béni Mellal-Khénifra': ['Béni Mellal', 'Khouribga', 'Khénifra', 'Fquih Ben Salah', 'Azilal', 'Kasba Tadla'],
  'Casablanca-Settat': ['Casablanca', 'Mohammédia', 'El Jadida', 'Settat', 'Berrechid', 'Benslimane', 'Sidi Bennour', 'Mediouna', 'Nouaceur'],
  'Marrakech-Safi': ['Marrakech', 'Safi', 'Essaouira', 'El Kelâa des Sraghna', 'Chichaoua', 'Rehamna', 'Youssoufia', 'Al Haouz'],
  'Drâa-Tafilalet': ['Errachidia', 'Ouarzazate', 'Midelt', 'Tinghir', 'Zagora'],
  'Souss-Massa': ['Agadir', 'Inezgane', 'Aït Melloul', 'Taroudant', 'Tiznit', 'Chtouka-Aït Baha', 'Tata'],
  'Guelmim-Oued Noun': ['Guelmim', 'Tan-Tan', 'Sidi Ifni', 'Assa-Zag'],
  'Laâyoune-Sakia El Hamra': ['Laâyoune', 'Boujdour', 'Tarfaya', 'Es-Semara'],
  'Dakhla-Oued Ed-Dahab': ['Dakhla', 'Aousserd'],
};

export default function AgencyRegistrationSteps({
  agencyStep,
  setAgencyStep,
  agencyData,
  setAgencyData,
  formData,
  onFormChange,
  termsAccepted,
  setTermsAccepted,
  showPassword,
  setShowPassword,
  showConfirm,
  setShowConfirm,
  showCriteria,
  setShowCriteria,
  strength,
  StrengthBar,
  loading,
  onNextStep,
  onClearError,
  onError,
}) {
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('RC');
  const [docUrl, setDocUrl] = useState('');

  const handleAgencyChange = (e) => {
    const { name, value } = e.target;
    setAgencyData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      onError('Logo file must not exceed 1 MB.');
      return;
    }
    onClearError();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAgencyData((prev) => ({ ...prev, logoUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      onError('Supporting document must not exceed 1 MB.');
      return;
    }
    onClearError();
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
    if (!docTitle.trim() || !docUrl.trim()) {
      onError('Please enter a document title and provide a URL or upload a file.');
      return;
    }
    onClearError();
    setAgencyData((prev) => ({
      ...prev,
      documents: [
        ...prev.documents,
        { title: docTitle.trim(), documentType: docType, fileUrl: docUrl.trim() },
      ],
    }));
    setDocTitle('');
    setDocUrl('');
  };

  const handleRemoveDocument = (index) => {
    setAgencyData((prev) => ({
      ...prev,
      documents: prev.documents.filter((_, idx) => idx !== index),
    }));
  };

  const inputClass =
    'w-full h-10 px-3 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-white/[0.04] text-sm text-gray-900 dark:text-white caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all';
  const iconInputClass =
    'w-full h-10 pl-9 pr-9 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-white/[0.04] text-sm text-gray-900 dark:text-white caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6B3A] focus:ring-2 focus:ring-[#1B6B3A]/15 transition-all';
  const labelClass = 'block text-gray-800 dark:text-gray-200 text-xs font-semibold mb-1';

  const currentMeta = AGENCY_STEPS.find((s) => s.id === agencyStep) || AGENCY_STEPS[0];
  const progressPct = Math.round((agencyStep / AGENCY_STEPS.length) * 100);

  return (
    <div className="space-y-4">
      {/* Progress Indicator */}
      <div className="bg-[#F7F5EF] dark:bg-white/[0.04] rounded-lg p-3 border border-stone-200/80 dark:border-white/10 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#1B6A2E] dark:text-emerald-400">{currentMeta.title}</span>
          <span className="font-semibold text-gray-600 dark:text-gray-400">
            Step {agencyStep} of {AGENCY_STEPS.length}
          </span>
        </div>
        <div className="h-1.5 w-full bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1B6A2E] dark:bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {AGENCY_STEPS.map((s) => {
            const isCompleted = s.id < agencyStep;
            const isCurrent = s.id === agencyStep;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < agencyStep) {
                    onClearError();
                    setAgencyStep(s.id);
                  }
                }}
                disabled={s.id > agencyStep}
                className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  isCurrent
                    ? 'bg-[#1B6A2E] text-white border-[#1B6A2E]'
                    : isCompleted
                      ? 'bg-[#EDF7F0] dark:bg-emerald-950/50 text-[#1B6A2E] dark:text-emerald-300 border-green-200 dark:border-emerald-800 cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                      : 'bg-white dark:bg-white/[0.03] text-gray-400 dark:text-gray-500 border-gray-200 dark:border-white/10 cursor-not-allowed'
                }`}
              >
                {isCompleted ? <Check className="w-3 h-3" /> : <span>{s.key}.</span>}
                <span className="truncate">{s.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION A – Company information */}
      {agencyStep === 1 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="companyName" className={labelClass}>
                Company / Agency name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="companyName"
                  name="companyName"
                  type="text"
                  required
                  value={agencyData.companyName}
                  onChange={handleAgencyChange}
                  placeholder="Atlas Agri Equipments"
                  className={iconInputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="businessSector" className={labelClass}>
                Business sector <span className="text-red-600">*</span>
              </label>
              <CustomSelect
                id="businessSector"
                value={agencyData.businessSector}
                onChange={(val) =>
                  setAgencyData((prev) => ({ ...prev, businessSector: val }))
                }
                placeholder="Select a sector..."
                options={[
                  { value: 'Tractors & Heavy Machinery Rental', label: 'Tractors & Heavy Machinery Rental' },
                  { value: 'Harvesting & Combine Services', label: 'Harvesting & Combine Services' },
                  { value: 'Seeding & Tillage Equipment', label: 'Seeding & Tillage Equipment' },
                  { value: 'Crop Protection & Spraying', label: 'Crop Protection & Spraying' },
                  { value: 'Irrigation & Water Systems', label: 'Irrigation & Water Systems' },
                  { value: 'Hay, Forage & Balers', label: 'Hay, Forage & Balers' },
                  { value: 'Agricultural Transport & Trailers', label: 'Agricultural Transport & Trailers' },
                  { value: 'Agricultural Cooperative (CUMA)', label: 'Agricultural Cooperative (CUMA)' },
                  { value: 'Multi-Service Agricultural Fleet', label: 'Multi-Service Agricultural Fleet' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="foundedYear" className={labelClass}>
                Year of establishment
              </label>
              <input
                id="foundedYear"
                name="foundedYear"
                type="number"
                min="1900"
                max={new Date().getFullYear()}
                value={agencyData.foundedYear}
                onChange={handleAgencyChange}
                placeholder="2018"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="logoUrl" className={labelClass}>
                Agency logo (URL or upload)
              </label>
              <div className="flex items-center gap-2">
                {agencyData.logoUrl && (
                  <img
                    src={agencyData.logoUrl}
                    alt="Agency logo preview"
                    className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                  />
                )}
                <input
                  id="logoUrl"
                  name="logoUrl"
                  type="text"
                  value={agencyData.logoUrl}
                  onChange={handleAgencyChange}
                  placeholder="https://... or upload image"
                  className={inputClass}
                />
                <label className="inline-flex items-center gap-1 h-10 px-3 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>
              Company description
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={agencyData.description}
              onChange={handleAgencyChange}
              placeholder="Describe your machinery fleet, maintenance standards, and agricultural services..."
              className="w-full p-3 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 caret-[#1F6B3A] placeholder:text-gray-400 focus:outline-none focus:border-[#1B6A2E] focus:ring-2 focus:ring-[#1B6A2E]/15 transition-all"
            />
          </div>
        </div>
      )}

      {/* SECTION B – Professional contact details */}
      {agencyStep === 2 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="businessEmail" className={labelClass}>
                Professional email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="businessEmail"
                  name="businessEmail"
                  type="email"
                  value={agencyData.businessEmail}
                  onChange={handleAgencyChange}
                  placeholder="contact@agency-agri.com"
                  className={iconInputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="businessPhone" className={labelClass}>
                Business phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="businessPhone"
                  name="businessPhone"
                  type="tel"
                  value={agencyData.businessPhone}
                  onChange={handleAgencyChange}
                  placeholder="+212 5 35 00 00 00"
                  className={iconInputClass}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="address" className={labelClass}>
              Full address
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="address"
                name="address"
                type="text"
                value={agencyData.address}
                onChange={handleAgencyChange}
                placeholder="Industrial Zone Lot 14, Route de Meknès"
                className={iconInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="region" className={labelClass}>
                Region
              </label>
              <CustomSelect
                id="region"
                value={agencyData.region}
                placeholder="Select region"
                options={[
                  { value: '', label: 'Select region' },
                  ...Object.keys(MOROCCO_REGIONS).map((reg) => ({
                    value: reg,
                    label: reg,
                  })),
                ]}
                onChange={(val) => {
                  const cities = MOROCCO_REGIONS[val] || [];
                  setAgencyData((prev) => ({
                    ...prev,
                    region: val,
                    city: cities.includes(prev.city) ? prev.city : '',
                  }));
                }}
              />
            </div>

            <div>
              <label htmlFor="city" className={labelClass}>
                City
              </label>
              <CustomSelect
                id="city"
                value={agencyData.city}
                placeholder={agencyData.region ? 'Select city' : 'Select a region first'}
                options={
                  agencyData.region && MOROCCO_REGIONS[agencyData.region]
                    ? [
                        { value: '', label: 'Select city' },
                        ...MOROCCO_REGIONS[agencyData.region].map((c) => ({
                          value: c,
                          label: c,
                        })),
                      ]
                    : [{ value: '', label: 'Select a region first' }]
                }
                onChange={(val) =>
                  setAgencyData((prev) => ({
                    ...prev,
                    city: val,
                  }))
                }
              />
            </div>
          </div>

          <div>
            <label htmlFor="website" className={labelClass}>
              Website (optional)
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="website"
                name="website"
                type="text"
                value={agencyData.website}
                onChange={handleAgencyChange}
                placeholder="https://www.your-agency.com"
                className={iconInputClass}
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION C – Legal information */}
      {agencyStep === 3 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ice" className={labelClass}>
                ICE
              </label>
              <input
                id="ice"
                name="ice"
                type="text"
                value={agencyData.ice}
                onChange={handleAgencyChange}
                placeholder="001524896000045"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="taxId" className={labelClass}>
                Tax ID (IF)
              </label>
              <input
                id="taxId"
                name="taxId"
                type="text"
                value={agencyData.taxId}
                onChange={handleAgencyChange}
                placeholder="40291833"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="tradeRegister" className={labelClass}>
                Commercial register (RC)
              </label>
              <input
                id="tradeRegister"
                name="tradeRegister"
                type="text"
                value={agencyData.tradeRegister}
                onChange={handleAgencyChange}
                placeholder="RC-45821"
                className={inputClass}
              />
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 dark:border-white/10 bg-[#F7F5EF] dark:bg-white/[0.04] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
              <FileText className="w-3.5 h-3.5 text-[#1B6A2E] dark:text-emerald-400" />
              <span>Supporting documents (for professional verification)</span>
            </div>

            {agencyData.documents.length > 0 && (
              <ul className="space-y-1.5">
                {agencyData.documents.map((doc, idx) => (
                  <li
                    key={`${doc.title}-${idx}`}
                    className="flex items-center justify-between gap-2 bg-white dark:bg-[#111713] px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#EDF7F0] dark:bg-emerald-950/60 text-[#1B6A2E] dark:text-emerald-400 font-bold text-[10px]">
                        {doc.documentType}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-gray-100 truncate">{doc.title}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {doc.fileUrl && (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#1B6A2E] dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 font-semibold"
                        >
                          <ExternalLink className="w-3 h-3" /> View
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveDocument(idx)}
                        className="text-red-600 dark:text-red-400 hover:text-red-700 cursor-pointer"
                        aria-label="Remove document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title (e.g. RC Extract)"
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
                  { value: 'OTHER', label: 'Other' },
                ]}
              />
              <input
                type="text"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="Document URL or upload"
                className={`${inputClass} sm:col-span-3`}
              />
              <label
                title="Upload document"
                className="sm:col-span-1 h-10 inline-flex items-center justify-center rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-200 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleDocUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleAddDocument}
                className="sm:col-span-2 h-10 inline-flex items-center justify-center gap-1 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <p className="text-[11px] text-gray-500">
            Your agency verification status starts as <strong>Pending verification</strong> until reviewed by an AgriLoc administrator.
          </p>
        </div>
      )}

      {/* SECTION D – Account administrator */}
      {agencyStep === 4 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="firstName" className={labelClass}>
                First name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={onFormChange}
                  placeholder="Karim"
                  className={iconInputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="lastName" className={labelClass}>
                Last name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  required
                  value={formData.lastName}
                  onChange={onFormChange}
                  placeholder="El Amrani"
                  className={iconInputClass}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="username" className={labelClass}>
                Username <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={onFormChange}
                  placeholder="atlas.agri"
                  className={iconInputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="email" className={labelClass}>
                Personal email <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={onFormChange}
                  placeholder="manager@agriloc.com"
                  className={iconInputClass}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="password" className={labelClass}>
                Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={onFormChange}
                  placeholder="••••••••"
                  className={iconInputClass}
                  onFocus={() => setShowCriteria(true)}
                  onBlur={() => setShowCriteria(false)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <StrengthBar strength={strength} />
              {showCriteria && (
                <p className="text-xs text-gray-600 mt-1">8 chars min · 1 uppercase · 1 number</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={onFormChange}
                  placeholder="••••••••"
                  className={iconInputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center text-xs pt-1">
            <input
              type="checkbox"
              id="terms"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              required
              className="form-checkbox h-3.5 w-3.5 text-[#1B6A2E] border-gray-300 rounded mr-1.5"
            />
            <label htmlFor="terms" className="text-gray-700">
              I accept the{' '}
              <a href="#" className="text-[#1B6A2E] hover:underline font-medium">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href="#" className="text-[#1B6A2E] hover:underline font-medium">
                Privacy Policy
              </a>
            </label>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100">
        {agencyStep > 1 ? (
          <button
            type="button"
            onClick={() => {
              onClearError();
              setAgencyStep((s) => Math.max(1, s - 1));
            }}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Previous
          </button>
        ) : (
          <span />
        )}

        {agencyStep < AGENCY_STEPS.length ? (
          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center gap-1.5 px-5 h-10 rounded-xl bg-[#1B6A2E] hover:bg-[#15572F] text-white text-xs font-semibold cursor-pointer shadow-xs"
          >
            Next step
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={
              loading ||
              !formData.firstName ||
              !formData.lastName ||
              !formData.username ||
              !formData.email ||
              !formData.password ||
              !formData.confirmPassword ||
              !termsAccepted
            }
            className="inline-flex items-center justify-center gap-2 px-6 h-11 bg-[#1B6A2E] hover:bg-[#15572F] text-white text-sm font-semibold rounded-xl disabled:opacity-60 disabled:cursor-not-allowed transition-shadow cursor-pointer"
          >
            {loading && (
              <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              </svg>
            )}
            Create agency account
          </button>
        )}
      </div>
    </div>
  );
}
