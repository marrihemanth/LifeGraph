/**
 * StatusBadge — colored pill for organ/patient lifecycle states.
 *
 * status: 'AVAILABLE' | 'MATCHED' | 'IN_TRANSIT' | 'TRANSPLANTED'
 *       | 'WAITING'  | 'IN_SURGERY' | 'CRITICAL' | 'STABLE'
 */
const STYLES = {
  AVAILABLE:    'bg-stable-light   text-stable-dark   border-stable',
  MATCHED:      'bg-brand-100      text-brand-700     border-brand-400',
  IN_TRANSIT:   'bg-transit-light  text-transit-dark  border-transit',
  TRANSPLANTED: 'bg-gray-700       text-gray-300      border-gray-500',
  WAITING:      'bg-transit-light  text-transit-dark  border-transit',
  IN_SURGERY:   'bg-brand-100      text-brand-700     border-brand-400',
  CRITICAL:     'bg-critical-light text-critical-dark border-critical animate-pulse-slow',
  STABLE:       'bg-stable-light   text-stable-dark   border-stable',
}

const ICONS = {
  AVAILABLE:    '🟢',
  MATCHED:      '🔗',
  IN_TRANSIT:   '🚑',
  TRANSPLANTED: '✅',
  WAITING:      '⏳',
  IN_SURGERY:   '🔬',
  CRITICAL:     '🔴',
  STABLE:       '🟢',
}

export default function StatusBadge({ status }) {
  const style = STYLES[status] ?? 'bg-gray-700 text-gray-300 border-gray-500'
  const icon  = ICONS[status]  ?? '❓'

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full
                  text-xs font-semibold border ${style}`}
    >
      <span>{icon}</span>
      {status?.replace(/_/g, ' ')}
    </span>
  )
}
