import { useEffect, useState } from 'react'
import StatusBadge from './StatusBadge.jsx'

const ORGAN_ICONS = {
  HEART: '❤️', KIDNEY: '🫘', LIVER: '🫁', LUNG: '🫁', PANCREAS: '🫀',
}

/**
 * OrganCard — displays a single organ with a real-time ischemic countdown.
 *
 * Props:
 *   organ   – organ object from the API
 *   onClick – called when "View Matches" is clicked
 */
export default function OrganCard({ organ, onClick }) {
  const [remainingMin, setRemainingMin] = useState(null)

  useEffect(() => {
    const calc = () => {
      const harvest = new Date(organ.harvestTime)
      const deadline = new Date(harvest.getTime() + organ.ischemicWindowHours * 3_600_000)
      const diff = Math.max(0, Math.floor((deadline - Date.now()) / 60_000))
      setRemainingMin(diff)
    }
    calc()
    const id = setInterval(calc, 60_000)
    return () => clearInterval(id)
  }, [organ])

  const urgency = remainingMin !== null && remainingMin < 60 ? 'CRITICAL' : 'STABLE'
  const pct = remainingMin !== null
    ? Math.min(100, (remainingMin / (organ.ischemicWindowHours * 60)) * 100)
    : 100

  return (
    <div className="card flex flex-col gap-3 hover:border-brand-500/50
                    transition-colors duration-200 cursor-pointer"
         onClick={() => onClick?.(organ.id)}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{ORGAN_ICONS[organ.type] ?? '🫀'}</span>
          <div>
            <p className="font-semibold text-white">{organ.type}</p>
            <p className="text-xs text-gray-400">Blood: {organ.bloodType}</p>
          </div>
        </div>
        <StatusBadge status={organ.status} />
      </div>

      {/* Ischemic countdown bar */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>Ischemic window</span>
          <span className={`font-mono font-semibold ${urgency === 'CRITICAL' ? 'text-critical' : 'text-stable'}`}>
            {remainingMin !== null ? `${remainingMin} min left` : '…'}
          </span>
        </div>
        <div className="h-2 rounded-full bg-gray-700 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700
                        ${urgency === 'CRITICAL' ? 'bg-critical animate-pulse-slow' : 'bg-stable'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-1">
        <span className="text-xs text-gray-500">ID #{organ.id}</span>
        {organ.status === 'AVAILABLE' && (
          <button
            id={`view-matches-${organ.id}`}
            className="btn-primary text-xs py-1 px-3"
            onClick={e => { e.stopPropagation(); onClick?.(organ.id) }}
          >
            View Matches →
          </button>
        )}
      </div>
    </div>
  )
}
