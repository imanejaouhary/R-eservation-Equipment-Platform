import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Receipt,
  ArrowRight,
  Lock,
} from 'lucide-react';
import CustomSelect from './CustomSelect';

const STORAGE_PREFIX = 'agriloc-payment-settings-';

const DEFAULT_SETTINGS = {
  cards: [],
  currency: 'EUR',
  billingName: '',
  billingAddress: '',
  taxId: '',
  autoPayEnabled: false,
};

function detectCardBrand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export default function PaymentSettingsSection({ userId, fullName }) {
  const storageKey = `${STORAGE_PREFIX}${userId || 'guest'}`;

  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return { ...DEFAULT_SETTINGS, billingName: fullName || '' };
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
      } else {
        setSettings({ ...DEFAULT_SETTINGS, billingName: fullName || '' });
      }
    } catch {
      // ignore
    }
  }, [storageKey, fullName]);

  const persist = (next) => {
    setSettings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Add card form state
  const [showAddCard, setShowAddCard] = useState(false);
  const [cardHolder, setCardHolder] = useState(fullName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [makeDefault, setMakeDefault] = useState(true);
  const [cardError, setCardError] = useState('');
  const [billingSavedMsg, setBillingSavedMsg] = useState('');

  const handleAddCard = (e) => {
    e.preventDefault();
    setCardError('');

    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 13) {
      setCardError('Please enter a valid card number.');
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
      setCardError('Expiry must be in MM/YY format.');
      return;
    }
    if (cardCvc.replace(/\D/g, '').length < 3) {
      setCardError('Please enter a valid 3 or 4 digit CVC.');
      return;
    }

    const newCard = {
      id: `card_${Date.now()}`,
      brand: detectCardBrand(digits),
      last4: digits.slice(-4),
      expiry: cardExpiry,
      holder: cardHolder.trim() || fullName || 'Cardholder',
      isDefault: makeDefault || settings.cards.length === 0,
    };

    const updatedCards = settings.cards.map((c) => ({
      ...c,
      isDefault: newCard.isDefault ? false : c.isDefault,
    }));

    persist({
      ...settings,
      cards: [newCard, ...updatedCards],
    });

    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');
    setShowAddCard(false);
  };

  const handleSetDefault = (id) => {
    persist({
      ...settings,
      cards: settings.cards.map((c) => ({ ...c, isDefault: c.id === id })),
    });
  };

  const handleRemoveCard = (id) => {
    const remaining = settings.cards.filter((c) => c.id !== id);
    if (remaining.length > 0 && !remaining.some((c) => c.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    persist({ ...settings, cards: remaining });
  };

  const handleSaveBilling = (e) => {
    e.preventDefault();
    persist(settings);
    setBillingSavedMsg('Billing preferences saved.');
    setTimeout(() => setBillingSavedMsg(''), 3000);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D110E] text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B6B3A] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#1B6B3A]/15 transition-colors';

  return (
    <div className="space-y-6">
      {/* Saved Payment Methods */}
      <section className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Payment methods
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Manage cards used for equipment rentals, deposits, and future premium features.
            </p>
          </div>
          {!showAddCard && (
            <button
              type="button"
              onClick={() => setShowAddCard(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add card
            </button>
          )}
        </div>

        <div className="p-6 space-y-4">
          {showAddCard && (
            <form
              onSubmit={handleAddCard}
              className="p-4 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-700 dark:text-gray-300">
                  New payment card
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                  <Lock className="w-3 h-3" />
                  Encrypted
                </span>
              </div>

              {cardError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {cardError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Cardholder name
                  </label>
                  <input
                    type="text"
                    required
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Full name on card"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Card number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="4242 4242 4242 4242"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Expiry date
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                    placeholder="MM/YY"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    CVC
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="123"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={makeDefault}
                  onChange={(e) => setMakeDefault(e.target.checked)}
                  className="rounded border-gray-300 text-[#16532D] focus:ring-[#16532D]"
                />
                Set as default payment method
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCard(false);
                    setCardError('');
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#16532D] hover:bg-[#124425] text-white transition-colors cursor-pointer"
                >
                  Save card
                </button>
              </div>
            </form>
          )}

          {settings.cards.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-gray-200 dark:border-white/10 rounded-lg">
              <CreditCard className="w-7 h-7 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                No payment method saved
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Add a card for faster checkout on bookings and paid features.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-white/10 border border-gray-200 dark:border-white/10 rounded-lg">
              {settings.cards.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-7 rounded border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 flex items-center justify-center text-[10px] font-bold text-gray-700 dark:text-gray-200 shrink-0">
                      {card.brand}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold font-mono text-gray-900 dark:text-white">
                          •••• {card.last4}
                        </span>
                        {card.isDefault && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-[#1B6B3A] dark:text-emerald-400 border border-emerald-500/20">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {card.holder} · Expires {card.expiry}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!card.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(card.id)}
                        className="px-2.5 py-1.5 rounded-md text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        Set default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveCard(card.id)}
                      aria-label="Remove card"
                      className="p-1.5 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Billing & Currency Preferences */}
      <section className="rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 dark:border-white/10">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Billing &amp; invoicing
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Configure your preferred currency and details shown on receipts.
          </p>
        </div>

        <form onSubmit={handleSaveBilling}>
          <div className="p-6 space-y-4">
            {billingSavedMsg && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{billingSavedMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Preferred currency
                </label>
                <CustomSelect
                  value={settings.currency}
                  onChange={(val) => setSettings((s) => ({ ...s, currency: val }))}
                  options={[
                    { value: 'EUR', label: 'EUR (€) — Euro' },
                    { value: 'MAD', label: 'MAD (DH) — Moroccan Dirham' },
                    { value: 'USD', label: 'USD ($) — US Dollar' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Tax ID / ICE (optional)
                </label>
                <input
                  type="text"
                  value={settings.taxId}
                  onChange={(e) => setSettings((s) => ({ ...s, taxId: e.target.value }))}
                  placeholder="e.g. 001234567000089"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Billing name / Farm or Company
              </label>
              <input
                type="text"
                value={settings.billingName}
                onChange={(e) => setSettings((s) => ({ ...s, billingName: e.target.value }))}
                placeholder="Name on invoices"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Billing address
              </label>
              <input
                type="text"
                value={settings.billingAddress}
                onChange={(e) => setSettings((s) => ({ ...s, billingAddress: e.target.value }))}
                placeholder="Street, city, postal code"
                className={inputClass}
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-4 border-t border-gray-100 dark:border-white/10">
              <div>
                <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  Automatic checkout for approved rentals &amp; plans
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Charge your default card automatically when an agency approves a booking.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoPayEnabled}
                onClick={() =>
                  setSettings((s) => ({ ...s, autoPayEnabled: !s.autoPayEnabled }))
                }
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  settings.autoPayEnabled
                    ? 'bg-[#16532D]'
                    : 'bg-gray-300 dark:bg-white/20'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    settings.autoPayEnabled ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="px-6 py-3.5 border-t border-gray-100 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/payments"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline"
            >
              <Receipt className="w-3.5 h-3.5" />
              View transaction history &amp; receipts
              <ArrowRight className="w-3 h-3" />
            </Link>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16532D] hover:bg-[#124425] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Save billing settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
