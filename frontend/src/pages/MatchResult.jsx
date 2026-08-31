import { useEffect, useState } from 'react'
import { Dna, HeartPulse, Timer, TrendingUp } from 'lucide-react'
import { useParams, useNavigate } from 'react-router-dom'
import { getMatches, getOrgan, getHospitals, confirmMatch } from '../api/lifegraph.js'
import PatientList from '../components/PatientList.jsx'
import RoutePanel  from '../components/RoutePanel.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

const ORGAN_ICONS = {
  HEART: '❤️', KIDNEY: '🫘', LIVER: '🫁', LUNG: '🫁', PANCREAS: '🫀',
}

export default function MatchResult() {
  const { organId } = useParams()
  const navigate    = useNavigate()

  const [organ,     setOrgan]     = useState(null)
  const [matches,   setMatches]   = useState([])
  const [hospitals, setHospitals] = useState([])
  const [selected,  setSelected]  = useState(null)   // selected match for route preview
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    Promise.all([getOrgan(organId), getMatches(organId), getHospitals()])
      .then(([o, m, h]) => {
        setOrgan(o)
        setMatches(m)
        setHospitals(h)
        if (m.length > 0) setSelected(m[0])
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [organId])

  const handleConfirm = async (oId, pId) => {
    try {
      await confirmMatch(oId, pId)
      setConfirmed(true)
    } catch (err) {
      alert('Confirmation failed: ' + err.message)
    }
  }

  if (loading) return (
    <div className="text-center py-24 text-gray-500 animate-pulse">Crunching Dijkstra…</div>
  )
  if (error) return (
    <div className="max-w-lg mx-auto py-16 px-4 card border-critical/40 text-critical">{error}</div>
  )

  if (confirmed) return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center">
      <div className="text-6xl mb-4">🏥</div>
      <h2 className="text-2xl font-bold text-white mb-2">Match Confirmed</h2>
      <p className="text-gray-400 mb-6">
        Organ #{organId} has been matched. Transit is now underway.
      </p>
      <button className="btn-primary" onClick={() => navigate('/')}>← Back to Dashboard</button>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">

      {/* Organ header */}
      {organ && (
        <div className="flex items-center gap-4 mb-6">
          <span className="text-4xl">{ORGAN_ICONS[organ.type] ?? '🫀'}</span>
          <div>
            <h1 className="text-2xl font-bold text-white">
              {organ.type} — Match Candidates
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge status={organ.status} />
              <span className="text-gray-400 text-sm">
                Blood: {organ.bloodType} ·
                Window: {organ.ischemicWindowHours}h ·
                {organ.remainingWindowMinutes !== undefined
                  ? ` ~${organ.remainingWindowMinutes} min left`
                  : ''}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Left: ranked patient list */}
        <div className="lg:col-span-3">
          <h2 className="section-title mb-3">Ranked Patients</h2>
          <PatientList
            matches={matches}
            onConfirm={handleConfirm}
          />
        </div>

        {/* Right: route preview for top/hovered match */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {selected && (
            <>
              <h2 className="section-title">Fastest Route</h2>
              <RoutePanel route={selected.route} hospitals={hospitals} />

              {/* Compatibility breakdown */}
              <div className="card space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-300">Compatibility Breakdown</h3>
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                    {((selected.compatibilityScore ?? 0) * 100).toFixed(1)}% overall
                  </span>
                </div>

                <div className="space-y-3">
                  <ScoreLine
                    icon={<Dna className="h-3.5 w-3.5" />}
                    label="HLA Match"
                    pct={(selected.hlaScore ?? 0) * 100}
                    gradient="from-emerald-500 to-emerald-400"
                    weight="40%"
                  />
                  <ScoreLine
                    icon={<HeartPulse className="h-3.5 w-3.5" />}
                    label="Medical Urgency"
                    pct={(selected.urgencyScore ?? 0) * 100}
                    gradient="from-amber-500 to-amber-400"
                    weight="40%"
                  />
                  <ScoreLine
                    icon={<Timer className="h-3.5 w-3.5" />}
                    label="Transit Proximity"
                    pct={(selected.transitProximityScore ?? 0) * 100}
                    gradient="from-cyan-500 to-cyan-400"
                    weight="20%"
                  />

                  <div className="border-t border-gray-700/60 pt-3">
                    <ScoreLine
                      icon={<TrendingUp className="h-3.5 w-3.5" />}
                      label="Composite Score"
                      pct={(selected.compatibilityScore ?? 0) * 100}
                      gradient="from-violet-500 to-indigo-400"
                      weight="final"
                    />
                  </div>
                </div>

                {/* Transit time chip */}
                <div className="flex items-center gap-2 pt-1">
                  <Timer className="h-3 w-3 text-cyan-500" />
                  <span className="text-xs text-gray-400">
                    Dijkstra route: <span className="font-mono text-cyan-400">
                      {selected.route?.estimatedMinutes?.toFixed(0) ?? '?'} min
                    </span> · {selected.route?.totalDistanceKm?.toFixed(1) ?? '?'} km · {selected.route?.transportMode}
                  </span>
                </div>

                <p className="text-[10px] text-gray-600 border-t border-gray-800 pt-2">
                  Weights: HLA 40 % · Urgency 40 % · Transit Proximity 20 % · ABO hard filter
                </p>
              </div>
            </>
          )}
          {matches.length === 0 && !loading && (
            <div className="card text-gray-500 text-sm text-center py-8">
              No compatible patients in the network.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ScoreLine({ icon, label, pct, gradient, weight }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="flex items-center gap-1.5 text-gray-400">
          <span className="text-gray-500">{icon}</span>
          {label}
          {weight && (
            <span className="text-[10px] text-gray-600 font-mono">({weight})</span>
          )}
        </span>
        <span className="font-mono text-gray-300">{pct.toFixed(1)}%</span>
      </div>
      <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  )
}
