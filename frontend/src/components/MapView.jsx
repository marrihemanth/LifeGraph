/**
 * MapView — schematic dot-and-line hospital graph visualizer.
 * Uses SVG for simplicity; replace with Leaflet/Mapbox in polish phase.
 *
 * Props:
 *   hospitals  – array of Hospital objects from the API
 *   activePath – array of hospital IDs (from Dijkstra result); drives neon highlight
 */

// Approximate pixel coords mapped from Hyderabad lat/lng for the 680×360 viewBox
const POSITIONS = {
  'NIMS':                          { x: 420, y: 190 },
  'Gandhi Hospital':               { x: 510, y: 160 },
  'Yashoda Hospital Secunderabad': { x: 560, y: 120 },
  'Apollo Jubilee Hills':          { x: 290, y: 220 },
  'KIMS Hospital Kondapur':        { x: 150, y: 140 },
  'CARE Hospitals Banjara Hills':  { x: 370, y: 255 },
  'AIG Hospitals Gachibowli':      { x: 120, y: 265 },
  'Yashoda Somajiguda':            { x: 410, y: 215 },
}

const DEFAULT_POS = (i) => ({ x: 100 + (i % 4) * 140, y: 90 + Math.floor(i / 4) * 130 })

function pos(hospital, i) {
  return POSITIONS[hospital.name] ?? DEFAULT_POS(i)
}

const EDGES = [
  ['NIMS', 'Gandhi Hospital'],
  ['NIMS', 'Yashoda Hospital Secunderabad'],
  ['NIMS', 'CARE Hospitals Banjara Hills'],
  ['NIMS', 'Yashoda Somajiguda'],
  ['Apollo Jubilee Hills', 'KIMS Hospital Kondapur'],
  ['Apollo Jubilee Hills', 'CARE Hospitals Banjara Hills'],
  ['CARE Hospitals Banjara Hills', 'Gandhi Hospital'],
  ['Yashoda Somajiguda', 'AIG Hospitals Gachibowli'],
  ['KIMS Hospital Kondapur', 'AIG Hospitals Gachibowli'],
  ['Yashoda Hospital Secunderabad', 'Gandhi Hospital'],
]

// Active path colors (cyan neon to match HUD palette)
const ACTIVE_STROKE  = '#22d3ee'   // cyan-400
const ACTIVE_GLOW    = '#06b6d4'   // cyan-500
const INACTIVE_EDGE  = '#1e3a4a'
const INACTIVE_NODE  = '#0f2236'
const INACTIVE_RING  = '#1d4a63'

export default function MapView({ hospitals = [], activePath = [] }) {
  const byName = Object.fromEntries(
    hospitals.map((h, i) => [h.name, { ...h, _pos: pos(h, i) }])
  )
  // Build a set of active IDs for O(1) lookup
  const activeSet = new Set(activePath)

  // Build a set of active edge keys so we can highlight consecutive pairs on the path
  const activeEdgeKeys = new Set()
  for (let i = 0; i < activePath.length - 1; i++) {
    activeEdgeKeys.add(`${activePath[i]}-${activePath[i + 1]}`)
    activeEdgeKeys.add(`${activePath[i + 1]}-${activePath[i]}`)
  }

  return (
    <svg
      viewBox="0 0 680 360"
      className="w-full h-full"
      style={{ background: 'transparent' }}
    >
      <defs>
        {/* Neon glow filter for active elements */}
        <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        {/* Subtle ambient glow for inactive nodes */}
        <filter id="dim-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* ── Inactive edges (background lattice) ── */}
      {EDGES.map(([a, b]) => {
        const ha = byName[a]
        const hb = byName[b]
        if (!ha || !hb) return null
        const edgeActive =
          (activeEdgeKeys.has(`${ha.id}-${hb.id}`)) ||
          (activeEdgeKeys.has(`${hb.id}-${ha.id}`))
        if (edgeActive) return null  // rendered in active pass below
        return (
          <line
            key={`inactive-${a}-${b}`}
            x1={ha._pos.x} y1={ha._pos.y}
            x2={hb._pos.x} y2={hb._pos.y}
            stroke={INACTIVE_EDGE}
            strokeWidth={1.5}
            strokeDasharray="5 5"
            opacity={0.5}
          />
        )
      })}

      {/* ── Active edges (neon cyan with glow) ── */}
      {EDGES.map(([a, b]) => {
        const ha = byName[a]
        const hb = byName[b]
        if (!ha || !hb) return null
        const edgeActive =
          (activeEdgeKeys.has(`${ha.id}-${hb.id}`)) ||
          (activeEdgeKeys.has(`${hb.id}-${ha.id}`))
        if (!edgeActive) return null
        return (
          <g key={`active-${a}-${b}`} filter="url(#neon-glow)">
            {/* Glow halo */}
            <line
              x1={ha._pos.x} y1={ha._pos.y}
              x2={hb._pos.x} y2={hb._pos.y}
              stroke={ACTIVE_GLOW}
              strokeWidth={6}
              opacity={0.3}
            />
            {/* Core line */}
            <line
              x1={ha._pos.x} y1={ha._pos.y}
              x2={hb._pos.x} y2={hb._pos.y}
              stroke={ACTIVE_STROKE}
              strokeWidth={2.5}
              opacity={1}
            />
          </g>
        )
      })}

      {/* ── Nodes ── */}
      {hospitals.map((h, i) => {
        const p = pos(h, i)
        const isActive = activeSet.has(h.id)
        const isEndpoint =
          activePath.length > 0 &&
          (h.id === activePath[0] || h.id === activePath[activePath.length - 1])

        return (
          <g key={h.id} transform={`translate(${p.x},${p.y})`}>
            {/* Pulse ring for active node */}
            {isActive && (
              <circle r={20} fill="none" stroke={ACTIVE_STROKE} strokeWidth={1} opacity={0.25}>
                <animate attributeName="r"       from="12" to="24" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.3" to="0"  dur="1.8s" repeatCount="indefinite" />
              </circle>
            )}

            {/* Node circle */}
            <circle
              r={isEndpoint ? 11 : isActive ? 9 : 6}
              fill={isEndpoint ? ACTIVE_STROKE : isActive ? ACTIVE_GLOW : INACTIVE_NODE}
              stroke={isActive ? ACTIVE_STROKE : INACTIVE_RING}
              strokeWidth={isActive ? 2 : 1.5}
              filter={isActive ? 'url(#neon-glow)' : undefined}
              opacity={isActive ? 1 : 0.75}
            />

            {/* Label */}
            <text
              y={isActive ? -18 : -14}
              textAnchor="middle"
              fontSize={isActive ? 9.5 : 8.5}
              fontFamily="JetBrains Mono, monospace"
              fontWeight={isActive ? '600' : '400'}
              fill={isActive ? '#a5f3fc' : '#374a5a'}
            >
              {h.name.split(' ').slice(0, 2).join(' ')}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
