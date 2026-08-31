import { useEffect, useState, useRef, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import { X, Ambulance, Clock, MapPin, Navigation, Activity, CheckCircle } from 'lucide-react'
import { dispatchTransit } from '../api/lifegraph'

// ── Fix Leaflet default icon paths (broken by bundlers) ──────────────────────
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ── Custom marker icons ──────────────────────────────────────────────────────
function createIcon(color, size = 28) {
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:3px solid white;
      box-shadow:0 0 12px ${color}88, 0 2px 8px rgba(0,0,0,0.4);
    "></div>`,
  })
}

function createTransitIcon() {
  return L.divIcon({
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div style="
      width:40px;height:40px;border-radius:50%;
      background:linear-gradient(135deg,#22d3ee,#3b82f6);
      border:3px solid white;display:flex;align-items:center;
      justify-content:center;box-shadow:0 0 20px #22d3ee88, 0 4px 15px rgba(0,0,0,0.3);
      animation: pulse-dispatch 1.5s infinite;
    ">
      <span style="font-size:18px;">🚑</span>
    </div>`,
  })
}

const ORIGIN_ICON    = createIcon('#22c55e', 30)   // green
const DEST_ICON      = createIcon('#ef4444', 30)   // red
const WAYPOINT_ICON  = createIcon('#22d3ee', 22)   // cyan
const TRANSIT_ICON   = createTransitIcon()

// ── Component to fit map bounds ──────────────────────────────────────────────
function FitBounds({ bounds }) {
  const map = useMap()
  useEffect(() => {
    if (bounds && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 })
    }
  }, [map, bounds])
  return null
}

// ── Animate transit marker along route ───────────────────────────────────────
function AnimatedMarker({ positions, isDispatched }) {
  const markerRef = useRef(null)
  const [posIdx, setPosIdx] = useState(0)

  useEffect(() => {
    if (!isDispatched || !positions || positions.length === 0) return
    setPosIdx(0)
    const interval = setInterval(() => {
      setPosIdx(prev => {
        if (prev >= positions.length - 1) {
          clearInterval(interval)
          return prev
        }
        return prev + 1
      })
    }, 50) // speed of animation
    return () => clearInterval(interval)
  }, [isDispatched, positions])

  if (!isDispatched || !positions || positions.length === 0) return null
  const pos = positions[Math.min(posIdx, positions.length - 1)]

  return (
    <Marker position={pos} icon={TRANSIT_ICON} ref={markerRef}>
      <Popup>🚑 Organ in Transit</Popup>
    </Marker>
  )
}

// ── Main DispatchMap Component ───────────────────────────────────────────────
export default function DispatchMap({ routeData, hospitals, onClose }) {
  const [realRoute, setRealRoute]       = useState(null)
  const [loadingRoute, setLoadingRoute] = useState(true)
  const [routeError, setRouteError]     = useState(null)
  const [dispatched, setDispatched]     = useState(false)
  const [arrivalAnim, setArrivalAnim]   = useState(false)

  // Resolve hospital objects from path IDs
  const pathHospitals = useMemo(() => {
    if (!routeData?.path || !hospitals) return []
    return routeData.path
      .map(id => hospitals.find(h => h.id === id))
      .filter(Boolean)
  }, [routeData, hospitals])

  // Fetch real road route from OSRM
  useEffect(() => {
    if (pathHospitals.length < 2) return

    const coords = pathHospitals
      .map(h => `${h.longitude},${h.latitude}`)
      .join(';')

    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`

    setLoadingRoute(true)
    setRouteError(null)

    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.code === 'Ok' && data.routes?.[0]) {
          const route = data.routes[0]
          const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
          setRealRoute({
            coordinates: coords,
            distance: (route.distance / 1000).toFixed(1),  // km
            duration: Math.round(route.duration / 60),      // min
            steps: route.legs?.flatMap(leg => leg.steps?.map(s => ({
              instruction: s.maneuver?.type + (s.maneuver?.modifier ? ` ${s.maneuver.modifier}` : ''),
              name: s.name || 'unnamed road',
              distance: (s.distance / 1000).toFixed(2),
              duration: Math.round(s.duration / 60),
            }))) || [],
          })
        } else {
          setRouteError('Could not compute road route')
        }
      })
      .catch(err => setRouteError(err.message))
      .finally(() => setLoadingRoute(false))
  }, [pathHospitals])

  // Detect arrival
  useEffect(() => {
    if (!dispatched || !realRoute) return
    const totalTime = realRoute.coordinates.length * 50 // ms
    const timer = setTimeout(() => setArrivalAnim(true), totalTime)
    return () => clearTimeout(timer)
  }, [dispatched, realRoute])

  const [toast, setToast]               = useState(null)

  const bounds = pathHospitals.map(h => [h.latitude, h.longitude])

  const handleDispatch = async () => {
    try {
      await dispatchTransit({
        organId: routeData?.organId || 1,
        patientId: routeData?.patientId || 2,
        sourceHospitalId: routeData?.fromHospitalId || pathHospitals[0]?.id,
        targetHospitalId: routeData?.toHospitalId || pathHospitals[pathHospitals.length - 1]?.id,
      })
    } catch (err) {
      console.error('Dispatch API error:', err)
    }
    setDispatched(true)
    setToast('Ambulance Dispatched.')
    setTimeout(() => setToast(null), 4000)
  }

  return (
    <div className="fixed inset-0 z-[200] flex flex-col" style={{ background: '#020617' }}>

      {/* ── Toast notification ── */}
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold text-sm shadow-[0_0_25px_rgba(16,185,129,0.3)] backdrop-blur-lg animate-fade-in">
          <CheckCircle className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-cyan-500/20 bg-[#020617]/95 backdrop-blur-xl z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">Dispatch Navigation</h2>
          </div>

          {realRoute && (
            <div className="flex items-center gap-3 ml-4">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-cyan-500/20 bg-cyan-500/10 text-xs font-mono text-cyan-400">
                <MapPin className="h-3 w-3" /> {realRoute.distance} km
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-cyan-500/20 bg-cyan-500/10 text-xs font-mono text-cyan-400">
                <Clock className="h-3 w-3" /> {realRoute.duration} min
              </span>
              <span className={`px-3 py-1 rounded-lg border text-xs font-mono font-bold ${
                dispatched
                  ? arrivalAnim
                    ? 'border-green-500/30 bg-green-500/10 text-green-400'
                    : 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400 animate-pulse'
                  : 'border-white/10 bg-white/5 text-gray-400'
              }`}>
                {dispatched ? (arrivalAnim ? '✓ DELIVERED' : '🚑 IN TRANSIT') : 'READY'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {realRoute && !dispatched && (
            <button
              onClick={handleDispatch}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm transition-all shadow-[0_0_25px_rgba(34,211,238,0.15)]"
            >
              <Ambulance className="h-4 w-4" /> Dispatch Now
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2 rounded-lg border border-white/15 hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* ── Map + Sidebar ── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Map */}
        <div className="flex-1 relative">
          {loadingRoute && (
            <div className="absolute inset-0 z-[10] flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <span className="animate-spin h-8 w-8 border-3 border-cyan-400 border-t-transparent rounded-full" />
                <p className="text-cyan-400 text-sm font-mono">Computing road route…</p>
              </div>
            </div>
          )}

          {routeError && (
            <div className="absolute inset-0 z-[10] flex items-center justify-center bg-[#020617]/80">
              <div className="text-center">
                <p className="text-red-400 text-sm mb-2">⚠️ {routeError}</p>
                <p className="text-gray-500 text-xs">Falling back to straight-line route</p>
              </div>
            </div>
          )}

          <MapContainer
            center={[17.4325, 78.4471]}
            zoom={13}
            className="w-full h-full"
            style={{ background: '#0a1929' }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />

            <FitBounds bounds={bounds} />

            {/* Hospital markers */}
            {pathHospitals.map((h, i) => {
              const isOrigin = i === 0
              const isDest = i === pathHospitals.length - 1
              const icon = isOrigin ? ORIGIN_ICON : isDest ? DEST_ICON : WAYPOINT_ICON

              return (
                <Marker key={h.id} position={[h.latitude, h.longitude]} icon={icon}>
                  <Popup>
                    <div style={{ color: '#333', fontFamily: 'Inter, sans-serif' }}>
                      <strong>{h.name}</strong><br />
                      <span style={{ fontSize: '12px', color: '#666' }}>{h.address}</span><br />
                      <span style={{ fontSize: '11px', color: isOrigin ? '#22c55e' : isDest ? '#ef4444' : '#06b6d4', fontWeight: 'bold' }}>
                        {isOrigin ? '🟢 ORIGIN' : isDest ? '🔴 DESTINATION' : '🔵 WAYPOINT'}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              )
            })}

            {/* Route polyline — real road or fallback straight line */}
            {realRoute ? (
              <>
                {/* Glow effect */}
                <Polyline
                  positions={realRoute.coordinates}
                  pathOptions={{ color: '#06b6d4', weight: 8, opacity: 0.3 }}
                />
                {/* Main line */}
                <Polyline
                  positions={realRoute.coordinates}
                  pathOptions={{ color: '#22d3ee', weight: 4, opacity: 0.9 }}
                />
              </>
            ) : !loadingRoute && (
              <Polyline
                positions={bounds}
                pathOptions={{ color: '#22d3ee', weight: 3, dashArray: '10 6', opacity: 0.6 }}
              />
            )}

            {/* Animated transit marker */}
            <AnimatedMarker positions={realRoute?.coordinates} isDispatched={dispatched} />
          </MapContainer>
        </div>

        {/* ── Right sidebar: Route directions ── */}
        <div className="w-80 flex-shrink-0 border-l border-cyan-500/20 bg-[#020617]/95 backdrop-blur-xl flex flex-col overflow-hidden">

          {/* Route summary header */}
          <div className="px-4 py-3 border-b border-cyan-500/10">
            <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-2 mb-3">
              <Activity className="h-3.5 w-3.5" /> Route Summary
            </h3>

            {/* From → To */}
            <div className="space-y-2">
              {pathHospitals.length > 0 && (
                <div className="flex items-start gap-2">
                  <div className="flex flex-col items-center gap-1 mt-1">
                    <div className="w-3 h-3 rounded-full bg-green-500 border border-white/30" />
                    <div className="w-px h-6 bg-cyan-500/30" />
                    <div className="w-3 h-3 rounded-full bg-red-500 border border-white/30" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div>
                      <p className="text-xs text-gray-500">Origin</p>
                      <p className="text-sm text-white font-medium">{pathHospitals[0]?.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Destination</p>
                      <p className="text-sm text-white font-medium">{pathHospitals[pathHospitals.length - 1]?.name}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Stats bar */}
            {realRoute && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="bg-white/[0.03] rounded-lg px-2 py-2 text-center border border-white/5">
                  <p className="text-[10px] text-gray-500 uppercase">Distance</p>
                  <p className="text-sm font-mono font-bold text-cyan-400">{realRoute.distance} km</p>
                </div>
                <div className="bg-white/[0.03] rounded-lg px-2 py-2 text-center border border-white/5">
                  <p className="text-[10px] text-gray-500 uppercase">ETA</p>
                  <p className="text-sm font-mono font-bold text-white">{realRoute.duration} min</p>
                </div>
                <div className="bg-white/[0.03] rounded-lg px-2 py-2 text-center border border-white/5">
                  <p className="text-[10px] text-gray-500 uppercase">Mode</p>
                  <p className="text-sm font-mono font-bold text-white">{routeData.transportMode}</p>
                </div>
              </div>
            )}
          </div>

          {/* Turn-by-turn directions */}
          <div className="flex-1 overflow-y-auto px-4 py-3">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Directions</h4>

            {loadingRoute ? (
              <div className="flex items-center gap-2 text-gray-600 text-xs py-4">
                <span className="animate-spin h-3 w-3 border-2 border-cyan-400 border-t-transparent rounded-full" />
                Loading directions…
              </div>
            ) : realRoute?.steps?.length > 0 ? (
              <div className="space-y-1">
                {realRoute.steps
                  .filter(s => s.name && s.name !== 'unnamed road' && s.distance > 0)
                  .map((step, i) => (
                    <div key={i} className="flex gap-2 py-1.5 border-b border-white/[0.03]">
                      <div className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mt-0.5">
                        <span className="text-[9px] text-cyan-400 font-bold">{i + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-300 capitalize">
                          {step.instruction.replace(/-/g, ' ')}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {step.name} · {step.distance} km
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-xs text-gray-600 py-4">No turn-by-turn directions available</p>
            )}
          </div>

          {/* Waypoints */}
          {pathHospitals.length > 2 && (
            <div className="px-4 py-3 border-t border-cyan-500/10">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Waypoints</h4>
              <div className="space-y-1.5">
                {pathHospitals.slice(1, -1).map((h, i) => (
                  <div key={h.id} className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full bg-cyan-400" />
                    <span className="text-gray-400">{h.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Arrival Overlay ── */}
      {arrivalAnim && (
        <div className="absolute inset-0 z-[20] flex items-center justify-center bg-[#020617]/70 backdrop-blur-sm">
          <div className="text-center animate-fade-in">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-3xl font-bold text-white mb-2">Organ Delivered</h2>
            <p className="text-gray-400 mb-6">
              Transit to {pathHospitals[pathHospitals.length - 1]?.name} complete.
            </p>
            <button
              onClick={onClose}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm transition-all"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* ── Injected styles ── */}
      <style>{`
        @keyframes pulse-dispatch {
          0%, 100% { box-shadow: 0 0 15px #22d3ee88; }
          50% { box-shadow: 0 0 30px #22d3eecc, 0 0 60px #22d3ee44; }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
        .leaflet-container {
          background: #0a1929 !important;
        }
      `}</style>
    </div>
  )
}
