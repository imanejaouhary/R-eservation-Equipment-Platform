import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  ShieldCheck,
  Tractor,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { normalizeRole } from '../utils/roleRoutes';
import { reservationApi } from '../api/reservationApi';
import { equipmentApi } from '../api/equipmentApi';
import { getAllUsers } from '../api/userApi';
import { getEquipmentApprovalsMap } from '../utils/equipmentApprovals';
import { getStoredReclamations } from '../pages/AdminReclamationsPage';

function getReadIds(userId) {
  try {
    const raw = localStorage.getItem(`agriloc-read-notifs-${userId || 'guest'}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
}

function saveReadIds(userId, set) {
  try {
    localStorage.setItem(
      `agriloc-read-notifs-${userId || 'guest'}`,
      JSON.stringify([...set])
    );
  } catch {
    // ignore
  }
}

export default function NotificationsBell() {
  const { currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(() => getReadIds(currentUser?.id));
  const containerRef = useRef(null);

  const role = isAuthenticated ? normalizeRole(currentUser?.role) : null;

  useEffect(() => {
    setReadIds(getReadIds(currentUser?.id));
  }, [currentUser?.id]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated || !currentUser?.id) {
      setItems([]);
      return;
    }

    const list = [];

    try {
      if (role === 'USER') {
        const res = await reservationApi.getReservationsByUser(currentUser.id);
        const bookings = Array.isArray(res?.data) ? res.data : res?.data?.content ?? [];
        bookings.slice(0, 6).forEach((b) => {
          if (b.status === 'CONFIRMED') {
            list.push({
              id: `user-res-conf-${b.id}`,
              title: 'Booking confirmed',
              body: `Reservation #${b.id} (${String(b.startDate || '').slice(0, 10)}) is confirmed.`,
              link: '/my-reservations',
              icon: CheckCircle2,
              tone: 'emerald',
            });
          } else if (b.status === 'PENDING') {
            list.push({
              id: `user-res-pend-${b.id}`,
              title: 'Payment pending',
              body: `Complete payment for Reservation #${b.id} to lock the machine.`,
              link: `/checkout/${b.id}`,
              icon: Clock,
              tone: 'amber',
            });
          } else if (b.status === 'CANCELLED' || b.status === 'REJECTED') {
            list.push({
              id: `user-res-canc-${b.id}`,
              title: `Booking ${b.status.toLowerCase()}`,
              body: `Reservation #${b.id} was ${b.status.toLowerCase()}.`,
              link: '/my-reservations',
              icon: Calendar,
              tone: 'red',
            });
          }
        });
      } else if (role === 'AGENCY') {
        const vStatus = currentUser.agencyVerificationStatus || 'PENDING';
        if (vStatus === 'PENDING') {
          list.push({
            id: `agency-verify-pending-${currentUser.id}`,
            title: 'Agency verification pending',
            body: 'Your agency dossier is awaiting administrator approval.',
            link: '/profile',
            icon: ShieldCheck,
            tone: 'amber',
          });
        } else if (vStatus === 'VERIFIED') {
          list.push({
            id: `agency-verify-ok-${currentUser.id}`,
            title: 'Agency verified',
            body: 'Your agency account is approved. You can publish machines.',
            link: '/agency/dashboard',
            icon: CheckCircle2,
            tone: 'emerald',
          });
        }

        const [bookingsRes, eqRes] = await Promise.allSettled([
          reservationApi.getReservationsByOwner(currentUser.id),
          equipmentApi.getEquipments({ ownerId: currentUser.id, size: 20 }),
        ]);

        if (bookingsRes.status === 'fulfilled') {
          const bookings = Array.isArray(bookingsRes.value?.data)
            ? bookingsRes.value.data
            : [];
          bookings.slice(0, 4).forEach((b) => {
            list.push({
              id: `agency-res-${b.id}-${b.status}`,
              title: `Booking #${b.id} (${b.status || 'PENDING'})`,
              body: `Equipment #${b.equipmentId} · ${String(b.startDate || '').slice(0, 10)}`,
              link: '/agency/dashboard',
              icon: Calendar,
              tone: b.status === 'CONFIRMED' ? 'emerald' : 'amber',
            });
          });
        }

        if (eqRes.status === 'fulfilled') {
          const eqs = Array.isArray(eqRes.value?.data)
            ? eqRes.value.data
            : eqRes.value?.data?.content ?? [];
          const approvals = getEquipmentApprovalsMap();
          eqs.forEach((eq) => {
            const st = approvals[String(eq.id)]?.status;
            if (st === 'PENDING') {
              list.push({
                id: `agency-eq-pend-${eq.id}`,
                title: 'Machine awaiting approval',
                body: `"${eq.name}" is waiting for Admin validation.`,
                link: '/equipments/manage',
                icon: Tractor,
                tone: 'amber',
              });
            } else if (st === 'REJECTED') {
              const reason = approvals[String(eq.id)]?.reason
              list.push({
                id: `agency-eq-rej-${eq.id}`,
                title: 'Machine rejected — action needed',
                body: reason
                  ? `"${eq.name}": ${reason}`
                  : `"${eq.name}" was rejected by Admin.`,
                link: '/equipments/manage',
                icon: Tractor,
                tone: 'red',
              });
            }
          });
        }
      } else if (role === 'ADMIN') {
        const [usersRes, eqRes] = await Promise.allSettled([
          getAllUsers(),
          equipmentApi.getEquipments({ size: 100 }),
        ]);

        if (usersRes.status === 'fulfilled') {
          const users = Array.isArray(usersRes.value?.data)
            ? usersRes.value.data
            : Array.isArray(usersRes.value)
              ? usersRes.value
              : [];
          const pendingAgencies = users.filter(
            (u) => u.role === 'AGENCY' && (u.agencyVerificationStatus || 'PENDING') === 'PENDING'
          );
          if (pendingAgencies.length > 0) {
            list.push({
              id: `admin-pending-agencies-${pendingAgencies.length}`,
              title: `${pendingAgencies.length} pending agenc${pendingAgencies.length === 1 ? 'y' : 'ies'}`,
              body: 'Agency accounts awaiting dossier review & approval.',
              link: '/admin/users',
              icon: ShieldCheck,
              tone: 'amber',
            });
          }
        }

        if (eqRes.status === 'fulfilled') {
          const eqs = Array.isArray(eqRes.value?.data)
            ? eqRes.value.data
            : eqRes.value?.data?.content ?? [];
          const approvals = getEquipmentApprovalsMap();
          const pendingEqs = eqs.filter(
            (eq) => approvals[String(eq.id)]?.status === 'PENDING'
          );
          if (pendingEqs.length > 0) {
            list.push({
              id: `admin-pending-eqs-${pendingEqs.length}`,
              title: `${pendingEqs.length} machine${pendingEqs.length === 1 ? '' : 's'} to approve`,
              body: 'New agency equipment submissions awaiting publication.',
              link: '/admin/approvals',
              icon: Tractor,
              tone: 'amber',
            });
          }
        }

        const openRecs = getStoredReclamations().filter(
          (r) => r.status === 'OPEN' || r.status === 'IN_REVIEW'
        );
        if (openRecs.length > 0) {
          list.push({
            id: `admin-open-recs-${openRecs.length}`,
            title: `${openRecs.length} open reclamation${openRecs.length === 1 ? '' : 's'}`,
            body: 'User or agency reports awaiting moderation.',
            link: '/admin/reclamations',
            icon: MessageSquareWarning,
            tone: 'amber',
          });
        }
      }
    } catch {
      // keep whatever notifications succeeded
    }

    setItems(list);
  }, [isAuthenticated, currentUser?.id, currentUser?.agencyVerificationStatus, role]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  if (!isAuthenticated) return null;

  const unreadCount = items.filter((n) => !readIds.has(n.id)).length;

  const handleMarkAllRead = () => {
    const next = new Set(readIds);
    items.forEach((n) => next.add(n.id));
    setReadIds(next);
    saveReadIds(currentUser?.id, next);
  };

  const handleItemClick = (n) => {
    const next = new Set(readIds);
    next.add(n.id);
    setReadIds(next);
    saveReadIds(currentUser?.id, next);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const toneIconClass = {
    emerald: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
    amber: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
    red: 'text-red-600 dark:text-red-400 bg-red-500/10',
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!open) loadNotifications();
          setOpen((v) => !v);
        }}
        className="relative p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#131D17]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#111713] shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-900 dark:text-white">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B6B3A] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500 dark:text-gray-400">
              You&apos;re all caught up. No notifications right now.
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-white/10">
              {items.map((n) => {
                const Icon = n.icon || Bell;
                const unread = !readIds.has(n.id);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => handleItemClick(n)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        unread
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/35'
                          : 'hover:bg-gray-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          toneIconClass[n.tone] || toneIconClass.emerald
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                            {n.title}
                          </p>
                          {unread && (
                            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                          {n.body}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
