// Reusable integration container for module teams (Equipments, Reservations, Payments, Admin).

export default function DashboardSlot({
  title,
  subtitle,
  moduleTag,
  icon: Icon,
  action,
  children,
  className = '',
}) {
  return (
    <section
      className={`bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-6 flex flex-col gap-4 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {Icon && (
            <div className="w-10 h-10 rounded-xl bg-[#EDF7F0] text-[#1B6A2E] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-gray-900">{title}</h2>
              {moduleTag && (
                <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[11px] font-semibold">
                  {moduleTag}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="flex-1">{children}</div>
    </section>
  );
}
