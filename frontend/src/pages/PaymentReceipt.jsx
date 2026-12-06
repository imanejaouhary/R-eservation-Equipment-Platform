import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { paymentApi } from '../api/paymentApi'
import { reservationApi } from '../api/reservationApi'
import { equipmentApi } from '../api/equipmentApi'
import { getPublicAgencies, getUserById } from '../api/userApi'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { getEquipmentImage } from '../data/equipmentAssets'
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Download,
  Printer,
  ChevronLeft,
  User,
  ShieldCheck,
  Phone,
  Mail,
  Globe,
  Tractor,
  Receipt,
  CreditCard,
  Hash,
  Sprout,
} from 'lucide-react'
import { format, parseISO, differenceInCalendarDays } from 'date-fns'
import { fr } from 'date-fns/locale'

/* ─── helpers ─────────────────────────────────────────────────────────────── */
function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd/MM/yyyy à HH:mm', { locale: fr })
  } catch {
    return dateStr
  }
}
function formatDateShort(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(parseISO(dateStr), 'dd/MM/yyyy', { locale: fr })
  } catch {
    return dateStr
  }
}
function countDays(start, end) {
  if (!start || !end) return 1
  try {
    return Math.max(1, differenceInCalendarDays(parseISO(end), parseISO(start)) + 1)
  } catch {
    return 1
  }
}
function formatAmountFr(val) {
  return Number(val || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function PaymentReceipt() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  const [payment, setPayment] = useState(null)
  const [ownerInfo, setOwnerInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)
    paymentApi
      .getPaymentById(id)
      .then(async (res) => {
        if (!active) return
        const paymentData = res.data
        let reservation = null
        let equipment = null
        let user = null

        if (paymentData?.reservationId) {
          try {
            const detRes = await reservationApi.getReservationDetails(
              paymentData.reservationId
            )
            const det = detRes.data
            reservation = det?.reservation ?? det
            equipment = det?.equipment ?? null
            user = det?.user ?? null
          } catch {
            // keep paymentData
          }
        }

        const eqId = reservation?.equipmentId ?? equipment?.id
        if (eqId) {
          try {
            const eqRes = await equipmentApi.getEquipmentById(eqId)
            if (eqRes?.data) equipment = eqRes.data
          } catch {
            // fallback to embedded equipment
          }
        }

        const uid = paymentData?.userId ?? reservation?.userId ?? user?.id
        if (uid && (!user?.email || !user?.firstName)) {
          try {
            const uRes = await getUserById(uid)
            if (uRes?.data) user = uRes.data
          } catch {
            // fallback below
          }
        }

        const ownerId = equipment?.ownerId
        if (ownerId) {
          try {
            const agRes = await getPublicAgencies([ownerId])
            const agList = Array.isArray(agRes.data) ? agRes.data : []
            if (active && agList[0]) {
              setOwnerInfo(agList[0])
            }
          } catch {
            // ignore
          }
        }

        if (active) {
          setPayment({
            ...paymentData,
            reservation,
            equipment,
            user,
          })
        }
      })
      .catch(() => {
        if (active) {
          setError(
            'Could not load payment details. Make sure the backend is running.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  /* ── Loading Skeleton ── */
  if (loading) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded-xl w-32" />
            <div className="bg-white rounded-2xl border border-gray-200 h-[650px]" />
          </div>
        </div>
      </Layout>
    )
  }

  /* ── Error Screen ── */
  if (error) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="flex items-start gap-3 bg-white border border-red-200 text-red-700 rounded-2xl p-5 shadow-xs">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Impossible de charger le reçu</p>
              <p className="text-xs text-gray-600 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/my-payments')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d] hover:underline cursor-pointer"
          >
            <ChevronLeft size={15} /> Retour à Mes Paiements
          </button>
        </div>
      </Layout>
    )
  }

  /* ── Values resolution from real DB records ── */
  const eq = payment?.equipment || payment?.reservation?.equipment || {}
  const clientUser = payment?.user || currentUser || {}
  const startDate = payment?.reservation?.startDate
  const endDate = payment?.reservation?.endDate
  const days = countDays(startDate, endDate)
  const daysText = `${days} ${days > 1 ? 'jours' : 'jour'}`

  const periodText =
    startDate && endDate
      ? `Du ${formatDateShort(startDate)} au ${formatDateShort(endDate)}`
      : '—'

  const equipmentName =
    eq?.name ||
    payment?.equipmentName ||
    `Équipement #${payment?.reservation?.equipmentId ?? ''}`

  const equipmentCategory = eq?.category || '—'
  const equipmentLocation = eq?.location || '—'

  const equipmentImageUrl =
    eq?.imageUrl || getEquipmentImage(eq)

  const transactionId =
    payment?.transactionId || `TXN-${String(payment?.id || '').padStart(8, '0')}`

  const receiptNum = `AGR-${transactionId.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`

  const rawPaymentDate =
    payment?.createdAt ||
    payment?.paymentDate ||
    payment?.reservation?.createdAt ||
    new Date().toISOString()
  const paymentDate = formatDate(rawPaymentDate)

  const methodMap = {
    CARD: 'Carte Bancaire',
    CASH: 'Espèces',
    VIREMENT: 'Virement Bancaire',
  }
  const methodLabel =
    methodMap[payment?.paymentMethod] || payment?.paymentMethod || 'Carte Bancaire'

  const customerName =
    `${clientUser?.firstName ?? ''} ${clientUser?.lastName ?? ''}`.trim() ||
    clientUser?.username ||
    `Client #${payment?.userId ?? ''}`
  const customerPhone = clientUser?.phone || '—'
  const customerEmail = clientUser?.email || '—'
  const customerAddress = clientUser?.address || '—'

  const ownerName =
    ownerInfo?.companyName ||
    ownerInfo?.ownerName ||
    (eq?.ownerId ? `Agence #${eq.ownerId}` : '—')
  const ownerPhone = ownerInfo?.businessPhone || '—'
  const ownerEmail = ownerInfo?.businessEmail || '—'
  const ownerAddress =
    [ownerInfo?.address, ownerInfo?.city].filter(Boolean).join(', ') || '—'

  const currency = 'DH'
  const pricePerDay = Number(eq?.pricePerDay ?? 0)
  const notesStr = String(payment?.reservation?.notes || '').toLowerCase()
  const hasOperator = Boolean(
    payment?.reservation?.withOperator || notesStr.includes('operator')
  )
  const hasDelivery = Boolean(
    payment?.reservation?.withDelivery || notesStr.includes('delivery')
  )
  const equipmentCost = pricePerDay > 0 ? Number((pricePerDay * days).toFixed(2)) : Number(payment?.amount || 0)
  const operatorCost = hasOperator && pricePerDay > 0 ? 180 * days : 0
  const deliveryCost = hasDelivery && pricePerDay > 0 ? 95 : 0
  const subtotal = Number((equipmentCost + operatorCost + deliveryCost).toFixed(2))
  const serviceFeeAmount = pricePerDay > 0 ? Math.round(subtotal * 0.05) : 0
  const amountTotal =
    pricePerDay > 0
      ? Number((subtotal + serviceFeeAmount).toFixed(2))
      : Number(payment?.amount || 0)

  const rentalPrice = formatAmountFr(equipmentCost)
  const serviceFee = formatAmountFr(serviceFeeAmount)
  const totalFormatted = formatAmountFr(amountTotal)

  const statusMeta =
    payment?.status === 'FAILED'
      ? { badge: 'Échoué', banner: 'Paiement Échoué', tx: 'Échec' }
      : payment?.status === 'PENDING'
        ? { badge: 'En attente', banner: 'Paiement En Attente', tx: 'En attente' }
        : { badge: 'Payé', banner: 'Paiement Confirmé', tx: 'Succès' }

  return (
    <Layout>
      {/* ── Print Styles: Guaranteed Single Page A4 ── */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 5mm 6mm !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            width: 210mm !important;
            height: 297mm !important;
            max-height: 297mm !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          header, footer, nav, .no-print {
            display: none !important;
          }
          .receipt-wrapper {
            max-width: 100% !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .receipt-card {
            border: 1px solid #d1d5db !important;
            border-radius: 12px !important;
            box-shadow: none !important;
            width: 100% !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            transform: scale(0.95);
            transform-origin: top center;
          }
          .print-compact-py {
            padding-top: 4px !important;
            padding-bottom: 4px !important;
          }
          .print-compact-gap {
            gap: 4px !important;
          }
        }

        /* Dedicated green scrollbar for receipt page container */
        .green-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .green-scrollbar::-webkit-scrollbar-track {
          background: #f0fdf4;
          border-radius: 9999px;
        }
        .green-scrollbar::-webkit-scrollbar-thumb {
          background: #15803d;
          border-radius: 9999px;
          border: 2px solid #f0fdf4;
        }
        .green-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #14532d;
        }
      `}</style>

      <div className="receipt-wrapper max-w-3xl mx-auto px-4 sm:px-6 py-6 green-scrollbar">
        {/* ── Top Actions Bar (Screen only) ── */}
        <div className="no-print flex items-center justify-between mb-4 flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/my-payments')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#15803d] transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} /> Retour à Mes Paiements
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <Printer size={14} className="text-[#15803d]" /> Imprimer le reçu
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-[#15803d] hover:bg-[#14532d] text-white font-semibold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <Download size={14} /> Télécharger PDF
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RECEIPT A4 CARD
        ══════════════════════════════════════════════════════════════════════ */}
        <div className="receipt-card bg-white rounded-2xl border border-gray-200/90 shadow-md overflow-hidden">
          {/* ── 1. TOP HEADER (White Background - Logo 100% visible) ── */}
          <div className="relative bg-white pl-6 pr-0 pt-0 pb-1 flex items-center justify-between gap-4 overflow-hidden rounded-t-2xl">
            <div className="flex items-center gap-3 py-3">
              <img
                src="/agriloc-logo.png"
                alt="AgriLoc"
                className="h-10 sm:h-12 w-auto object-contain"
              />
              <div className="h-8 w-px bg-gray-300 hidden sm:block" />
              <div className="hidden sm:flex items-center gap-1.5 text-[#15803d]">
                <Sprout size={16} className="text-[#15803d] shrink-0" />
                <div className="text-[11px] leading-tight font-medium text-gray-600">
                  <p className="font-semibold text-[#15803d]">Plateforme de location</p>
                  <p>d'équipements agricoles</p>
                </div>
              </div>
            </div>

            {/* Decorative field / tractor image */}
            <div className="hidden sm:block h-16 sm:h-20 shrink-0 overflow-hidden">
              <img
                src="/receipt-header-tractor.jpg"
                alt="Tracteur en plein champ"
                className="h-full w-auto object-contain object-right"
              />
            </div>
          </div>

          {/* ── 2. GREEN BOX BANNER ── */}
          <div className="mx-6 my-2 bg-[#14532d] rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4 text-white shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Receipt size={20} className="text-white" />
              </div>
              <div>
                <h1 className="font-extrabold text-base sm:text-lg tracking-wide text-white uppercase">
                  REÇU DE PAIEMENT
                </h1>
                <p className="text-[11px] text-green-100/90 font-medium">Transaction réussie</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-white text-[#15803d] font-bold text-xs sm:text-sm px-3.5 py-1.5 rounded-full shadow-xs">
              <CheckCircle2 size={16} className="text-[#15803d]" />
              <span>{statusMeta.banner}</span>
            </div>
          </div>

          {/* ── 3. METADATA BAR ── */}
          <div className="px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs border-b border-gray-100">
            <div className="flex items-center gap-3 text-gray-600">
              <span>
                <span className="font-bold text-gray-900">N° Reçu :</span>{' '}
                <span className="font-mono font-bold text-[#15803d]">{receiptNum}</span>
              </span>
              <span className="text-gray-300">|</span>
              <span>
                <span className="font-bold text-gray-900">Date :</span>{' '}
                <span className="font-medium text-gray-700">{paymentDate}</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#dcfce7] text-[#15803d]">
              Statut : {statusMeta.badge}
            </span>
          </div>

          {/* ── 4. CLIENT & OWNER CARDS (2 Columns) ── */}
          <div className="px-6 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Client card */}
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-white shadow-2xs">
              <div className="bg-[#f0fdf4] border-b border-green-100 px-3.5 py-2 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-[#15803d] flex items-center justify-center shrink-0">
                  <User size={12} className="text-white" />
                </div>
                <span className="font-bold text-[#14532d] text-xs">Informations du client</span>
              </div>
              <div className="p-3 text-[11px] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Nom complet :</span>
                  <span className="font-semibold text-gray-900 text-right">{customerName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Téléphone :</span>
                  <span className="font-semibold text-gray-900 text-right">{customerPhone}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Email :</span>
                  <span className="font-semibold text-gray-900 text-right break-all">{customerEmail}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Adresse :</span>
                  <span className="font-semibold text-gray-900 text-right">{customerAddress}</span>
                </div>
              </div>
            </div>

            {/* Owner card */}
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-white shadow-2xs">
              <div className="bg-[#f0fdf4] border-b border-green-100 px-3.5 py-2 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-[#15803d] flex items-center justify-center shrink-0">
                  <ShieldCheck size={12} className="text-white" />
                </div>
                <span className="font-bold text-[#14532d] text-xs">Informations du propriétaire</span>
              </div>
              <div className="p-3 text-[11px] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Nom complet :</span>
                  <span className="font-semibold text-gray-900 text-right">{ownerName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Téléphone :</span>
                  <span className="font-semibold text-gray-900 text-right">{ownerPhone}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Email :</span>
                  <span className="font-semibold text-gray-900 text-right break-all">{ownerEmail}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500 font-medium shrink-0">Adresse :</span>
                  <span className="font-semibold text-gray-900 text-right">{ownerAddress}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── 5. RESERVATION DETAILS (Full Width Card) ── */}
          <div className="px-6 py-2">
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-white shadow-2xs">
              <div className="flex flex-col sm:flex-row">
                {/* Equipment thumbnail */}
                <div className="sm:w-44 h-32 sm:h-auto shrink-0 relative bg-gray-100">
                  <img
                    src={equipmentImageUrl}
                    alt={equipmentName}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Equipment meta */}
                <div className="flex-1">
                  <div className="bg-[#f0fdf4] border-b border-green-100 px-3.5 py-2 flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md bg-[#15803d] flex items-center justify-center shrink-0">
                      <Tractor size={12} className="text-white" />
                    </div>
                    <span className="font-bold text-[#14532d] text-xs">Détails de la réservation</span>
                  </div>
                  <div className="p-3 text-[11px] space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500 font-medium shrink-0">Équipement :</span>
                      <span className="font-bold text-gray-900 text-right">{equipmentName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500 font-medium shrink-0">Catégorie :</span>
                      <span className="font-semibold text-gray-800 text-right">{equipmentCategory}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500 font-medium shrink-0">Période :</span>
                      <span className="font-semibold text-gray-800 text-right">{periodText}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500 font-medium shrink-0">Durée :</span>
                      <span className="font-semibold text-gray-800 text-right">{daysText}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-gray-500 font-medium shrink-0">Lieu :</span>
                      <span className="font-semibold text-gray-800 text-right">{equipmentLocation}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── 6. PAYMENT TABLE & TRANSACTION INFO (2 Columns) ── */}
          <div className="px-6 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Payment table */}
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-white shadow-2xs flex flex-col justify-between">
              <div>
                <div className="bg-[#f0fdf4] border-b border-green-100 px-3.5 py-2 flex items-center gap-2">
                  <div className="w-5 h-5 rounded-md bg-[#15803d] flex items-center justify-center shrink-0">
                    <Receipt size={12} className="text-white" />
                  </div>
                  <span className="font-bold text-[#14532d] text-xs">Détails du paiement</span>
                </div>
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-600 font-semibold">
                      <th className="text-left px-3.5 py-1.5">Description</th>
                      <th className="text-right px-3.5 py-1.5">Montant ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="px-3.5 py-1.5 text-gray-700">Location de l&apos;équipement ({daysText})</td>
                      <td className="px-3.5 py-1.5 text-right font-semibold text-gray-800">{rentalPrice}</td>
                    </tr>
                    {operatorCost > 0 && (
                      <tr>
                        <td className="px-3.5 py-1.5 text-gray-700">Opérateur certifié ({daysText})</td>
                        <td className="px-3.5 py-1.5 text-right font-semibold text-gray-800">{formatAmountFr(operatorCost)}</td>
                      </tr>
                    )}
                    {deliveryCost > 0 && (
                      <tr>
                        <td className="px-3.5 py-1.5 text-gray-700">Livraison à la ferme</td>
                        <td className="px-3.5 py-1.5 text-right font-semibold text-gray-800">{formatAmountFr(deliveryCost)}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="px-3.5 py-1.5 text-gray-700">Frais de service (5%)</td>
                      <td className="px-3.5 py-1.5 text-right font-semibold text-gray-800">{serviceFee}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="bg-[#14532d] text-white px-3.5 py-2 flex items-center justify-between font-bold text-xs sm:text-sm">
                <span>Total payé</span>
                <span className="text-sm sm:text-base font-extrabold">{totalFormatted} {currency}</span>
              </div>
            </div>

            {/* Transaction tiles */}
            <div className="rounded-xl border border-gray-200 overflow-hidden bg-white p-2.5 space-y-2 text-[11px] shadow-2xs">
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100">
                <CreditCard size={14} className="text-[#15803d] shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Méthode de paiement</p>
                  <p className="font-bold text-gray-800">{methodLabel}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100">
                <Hash size={14} className="text-[#15803d] shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">N° Transaction</p>
                  <p className="font-mono font-bold text-gray-800 text-[10px]">{transactionId}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100">
                <Clock size={14} className="text-[#15803d] shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Date et heure du paiement</p>
                  <p className="font-bold text-gray-800">{paymentDate}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100">
                <CheckCircle2 size={14} className="text-[#15803d] shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">Statut de transaction</p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dcfce7] text-[#15803d]">
                    {statusMeta.tx}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ── 7. FOOTER ── */}
          <div className="mt-2 bg-white pt-2 border-t border-gray-100">
            <div className="text-center mb-2.5">
              <p className="text-[#14532d] font-extrabold text-xs sm:text-sm italic">
                Merci pour votre confiance !
              </p>
              <p className="text-gray-500 text-[10px] mt-0.5 font-medium">— Équipe AgriLoc —</p>
            </div>

            {/* Bottom green landscape banner with contact & badge */}
            <div className="relative bg-[#14532d] text-white px-6 py-3.5 overflow-hidden">
              <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Contact info */}
                <div className="text-[11px] space-y-1 text-center sm:text-left text-green-100 font-medium">
                  <div className="flex items-center gap-2 justif
                  y-center sm:justify-start">
                    <Phone size={12} className="text-white shrink-0" />
                    <span>+212 6 12 34 56 78</span>
                  </div>
                  <div className="flex items-center gap-2 justify-center sm:justify-start">
                    <Mail size={12} className="text-white shrink-0" />
                    <span>contact@agriloc.ma</span>
                  </div>
                  <div className="flex items-center gap-2 justify-center sm:justify-start">
                    <Globe size={12} className="text-white shrink-0" />
                    <span>www.agriloc.ma</span>
                  </div>
                </div>

                {/* Circular emblem badge */}
                <div className="bg-white rounded-full p-2 px-3.5 flex items-center gap-2.5 shadow-md border border-green-200 shrink-0">
                  <img
                    src="/favicon.png"
                    alt="AgriLoc"
                    className="w-7 h-7 object-contain"
                  />
                  <div className="text-left">
                    <p className="font-extrabold text-xs text-[#14532d] leading-none">AgriLoc</p>
                    <p className="text-[8px] text-[#15803d] font-semibold leading-tight mt-0.5">
                      Ensemble pour<br />une agriculture durable
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
