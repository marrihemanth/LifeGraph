/**
 * RoutePanel — displays the Dijkstra result for a given organ transfer.
 *
 * Props:
 *   route       – TransitRoute object from the API
 *   hospitals   – array of Hospital objects (for name lookups)
 */
export default function RoutePanel({ route, hospitals = [] }) {
  if (!route) return null

  const nameOf = (id) => hospitals.find(h => h.id === id)?.name ?? `Hospital #${id}`

  const feasibleColor = route.feasible ? 'text-stable border-stable/40' : 'text-critical border-critical/40'

  return (
    <div className={`card border ${feasibleColor}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="section-title">
          {route.transportMode === 'HELICOPTER' ? '🚁' : '🚑'} Optimal Route
        </h3>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${feasibleColor}`}>
          {route.feasible ? '✅ Feasible' : '⚠️ Window Exceeded'}
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <Stat label="Distance"       value={`${route.totalDistanceKm?.toFixed(1)} km`} />
        <Stat label="Est. Time"      value={`${route.estimatedMinutes?.toFixed(0)} min`} />
        <Stat label="Transport"      value={route.transportMode} />
      </div>

      {/* Path visualization */}
      <div>
        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Path</p>
        <div className="flex items-center flex-wrap gap-1.5">
          {route.path?.map((id, idx) => (
            <span key={id} className="flex items-center gap-1.5">
              <span className="bg-gray-800 border border-gray-600 text-xs px-2.5 py-1
                               rounded-lg text-gray-200 font-medium">
                {nameOf(id)}
              </span>
              {idx < route.path.length - 1 && (
                <span className="text-brand-400 text-sm">→</span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="bg-gray-800/60 rounded-xl p-3 text-center">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="data-value font-semibold">{value}</p>
    </div>
  )
}
