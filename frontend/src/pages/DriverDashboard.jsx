import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import { LogOut, Navigation, Ambulance, Activity, X, MapPin, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { getActiveTransit, completeTransit, injectChokepoint } from '../api/lifegraph';
import { maskName, maskAbha } from '../utils/masking';

// Fix leaflet default icon paths broken by bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function createDotIcon(color) {
  return L.divIcon({
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 0 10px ${color}88;"></div>`,
  });
}
const ORIGIN_ICON = createDotIcon('#22c55e');
const DEST_ICON   = createDotIcon('#ef4444');

// ── Navigation Modal ─────────────────────────────────────────────────────────
function NavigationModal({ mission, onClose }) {
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [routeError, setRouteError] = useState(null);

  const origin = {
    lat: mission?.originLat || 17.4239,
    lng: mission?.originLng || 78.4472,
    name: mission?.origin || 'NIMS, Punjagutta',
  };
  const destination = {
    lat: mission?.destinationLat || 17.4399,
    lng: mission?.destinationLng || 78.4983,
    name: mission?.destination || 'Gandhi Hospital, Secunderabad',
  };

  useEffect(() => {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.code === 'Ok' && data.routes?.[0]) {
          const r = data.routes[0];
          setRoute({
            coords:   r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
            distance: (r.distance / 1000).toFixed(1),
            duration: Math.round(r.duration / 60),
            steps: r.legs?.flatMap(leg => leg.steps?.map(s => ({
              instruction: s.maneuver?.type + (s.maneuver?.modifier ? ` ${s.maneuver.modifier}` : ''),
              name: s.name || null,
              distance: (s.distance / 1000).toFixed(2),
            }))) || [],
          });
        } else {
          setRouteError('Could not fetch road route from OSRM.');
        }
      })
      .catch(() => setRouteError('Network error fetching route.'))
      .finally(() => setLoading(false));
  }, []);

  const center = [(origin.lat + destination.lat) / 2, (origin.lng + destination.lng) / 2];

  return (
    <div className="fixed inset-0 z-[300] flex flex-col" style={{ background: '#020617' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-cyan-500/20 bg-[#020617]/95 backdrop-blur-xl flex-shrink-0">
        <div className="flex items-center gap-3">
          <Navigation className="h-5 w-5 text-cyan-400" />
          <h2 className="text-lg font-bold text-white tracking-tight">Active Navigation</h2>
          {route && (
            <div className="flex items-center gap-2 ml-3">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-cyan-500/20 bg-cyan-500/10 text-xs font-mono text-cyan-400">
                <MapPin className="h-3 w-3" /> {route.distance} km
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-cyan-500/20 bg-cyan-500/10 text-xs font-mono text-cyan-400">
                <Clock className="h-3 w-3" /> {route.duration} min ETA
              </span>
              <span className="px-3 py-1 rounded-lg border border-yellow-500/30 bg-yellow-500/10 text-xs font-mono text-yellow-400 animate-pulse">
                🚑 IN TRANSIT
              </span>
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg border border-white/15 hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Map + Sidebar */}
      <div className="flex-1 flex overflow-hidden">

        {/* Map */}
        <div className="flex-1 relative">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#020617]/80 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <span className="animate-spin h-8 w-8 border-2 border-cyan-400 border-t-transparent rounded-full" />
                <p className="text-cyan-400 text-sm font-mono">Computing road route…</p>
              </div>
            </div>
          )}
          {routeError && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs">
              ⚠️ {routeError}
            </div>
          )}

          <MapContainer
            center={center}
            zoom={13}
            className="w-full h-full"
            style={{ background: '#0a1929' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />

            {/* Origin marker */}
            <Marker position={[origin.lat, origin.lng]} icon={ORIGIN_ICON}>
              <Popup><strong>🟢 PICKUP</strong><br />{origin.name}</Popup>
            </Marker>

            {/* Destination marker */}
            <Marker position={[destination.lat, destination.lng]} icon={DEST_ICON}>
              <Popup><strong>🔴 DESTINATION</strong><br />{destination.name}</Popup>
            </Marker>

            {/* Route polylines */}
            {route && (
              <>
                <Polyline positions={route.coords} pathOptions={{ color: '#06b6d4', weight: 8, opacity: 0.3 }} />
                <Polyline positions={route.coords} pathOptions={{ color: '#22d3ee', weight: 4, opacity: 0.9 }} />
              </>
            )}
          </MapContainer>
        </div>

        {/* Directions sidebar */}
        <div className="w-72 flex-shrink-0 border-l border-cyan-500/20 bg-[#020617]/95 backdrop-blur-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-cyan-500/10">
            <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-3">Route</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500 mt-1 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-500">PICKUP</p>
                  <p className="text-white font-medium">{origin.name}</p>
                </div>
              </div>
              <div className="w-px h-4 bg-cyan-500/20 ml-1.5" />
              <div className="flex items-start gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500 mt-1 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-500">DESTINATION</p>
                  <p className="text-white font-medium">{destination.name}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Directions</h4>
            {loading ? (
              <p className="text-gray-600 text-xs">Loading…</p>
            ) : route?.steps?.length > 0 ? (
              <div className="space-y-1">
                {route.steps
                  .filter(s => s.name && s.distance > 0)
                  .map((step, i) => (
                    <div key={i} className="flex gap-2 py-1.5 border-b border-white/[0.03]">
                      <div className="w-5 h-5 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[9px] text-cyan-400 font-bold">{i + 1}</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-300 capitalize">{step.instruction.replace(/-/g, ' ')}</p>
                        <p className="text-[11px] text-gray-500">{step.name} · {step.distance} km</p>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-gray-600 text-xs">No directions available.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Driver Dashboard ─────────────────────────────────────────────────────────
export default function DriverDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showNavModal, setShowNavModal] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [chokepointToast, setChokepointToast] = useState(null); // { newEta, newDistance } | null
  const [chokepointBusy, setChokepointBusy] = useState(false);

  const [mission, setMission] = useState({
    id: null,
    status: 'STANDBY', // STANDBY, DISPATCHED, IN_TRANSIT, COMPLETED
    origin: '',
    destination: '',
    distance: '',
    eta: '',
    organType: '',
    originLat: null,
    originLng: null,
    destinationLat: null,
    destinationLng: null,
    containerTemperature: 3.0,
    sealIntact: true,
    recipientName: null,
    recipientAbhaId: null,
  });

  // Polling /api/transit/active every 3s
  useEffect(() => {
    let isMounted = true;

    const checkActiveTransit = async () => {
      try {
        const active = await getActiveTransit();
        if (!isMounted) return;
        if (active && (active.status === 'DISPATCHED' || active.status === 'IN_TRANSIT')) {
          setMission({
            id: active.id || 'TRN-ACTIVE',
            status: active.status,
            origin: active.origin || 'Origin Hospital',
            destination: active.destination || 'Destination Hospital',
            distance: active.distance || '—',
            eta: active.eta || '—',
            organType: active.organType || 'ORGAN',
            originLat: active.originLat,
            originLng: active.originLng,
            destinationLat: active.destinationLat,
            destinationLng: active.destinationLng,
            route: active.route,
            containerTemperature: active.containerTemperature ?? 3.0,
            sealIntact: active.sealIntact ?? true,
            recipientName: active.recipientName || null,
            recipientAbhaId: active.recipientAbhaId || null,
          });
        } else {
          setMission(prev => prev.status === 'STANDBY' ? prev : { ...prev, status: 'STANDBY' });
        }
      } catch (err) {
        console.error('Error fetching active transit:', err);
      }
    };

    checkActiveTransit();
    const interval = setInterval(checkActiveTransit, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCompleteMission = async () => {
    setCompleting(true);
    try {
      await completeTransit();
      setMission({
        id: null,
        status: 'STANDBY',
        origin: '',
        destination: '',
        distance: '',
        eta: '',
        organType: '',
        originLat: null,
        originLng: null,
        destinationLat: null,
        destinationLng: null,
      });
      setShowNavModal(false);
    } catch (err) {
      console.error('Failed to complete mission:', err);
    } finally {
      setCompleting(false);
    }
  };

  const handleChokepoint = async () => {
    setChokepointBusy(true);
    try {
      const result = await injectChokepoint();
      setChokepointToast({ newEta: result.newEta, newDistance: result.newDistance, oldEta: result.oldEta });
      // Auto-dismiss after 6 seconds
      setTimeout(() => setChokepointToast(null), 6000);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Chokepoint injection failed';
      setChokepointToast({ error: msg });
      setTimeout(() => setChokepointToast(null), 5000);
    } finally {
      setChokepointBusy(false);
    }
  };

  // Derived telemetry alert state
  const isCritical = mission.containerTemperature > 6.0 || mission.sealIntact === false;

  return (
    <>
      {/* CSS for flashing CRITICAL badge + toast slide-in */}
      <style>{`
        @keyframes flash-critical {
          0%, 100% { opacity: 1; box-shadow: 0 0 14px 4px rgba(239,68,68,0.75); }
          50%       { opacity: 0.35; box-shadow: 0 0 4px 1px rgba(239,68,68,0.15); }
        }
        .badge-critical { animation: flash-critical 0.8s ease-in-out infinite; }
        @keyframes chokepoint-flash {
          0%, 100% { opacity: 1; } 50% { opacity: 0.6; }
        }
        .btn-chokepoint:not(:disabled) { animation: chokepoint-flash 1.8s ease-in-out infinite; }
        @keyframes toast-slide {
          from { transform: translateY(-12px); opacity: 0; }
          to   { transform: translateY(0);     opacity: 1; }
        }
        .toast-reroute { animation: toast-slide 0.35s ease-out forwards; }
      `}</style>
      {/* Navigation Modal */}
      {showNavModal && (
        <NavigationModal mission={mission} onClose={() => setShowNavModal(false)} />
      )}

      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center py-10 px-4">
        {/* Driver Header */}
        <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl mb-6 flex items-center justify-between">
           <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-cyan-900/50 rounded-full flex items-center justify-center text-cyan-400">
               <Ambulance size={24} />
             </div>
             <div>
               <h2 className="text-xl font-bold">{user?.name || 'Ambulance Unit'}</h2>
               <span className="text-xs text-gray-400 tracking-wider">SECURE TRANSIT PORTAL</span>
             </div>
           </div>
           <button onClick={handleLogout} className="text-gray-500 hover:text-red-400 p-2 transition">
              <LogOut size={20} />
           </button>
        </div>

        {/* Active Mission Card */}
        <div className="w-full max-w-md bg-gradient-to-br from-gray-900 to-gray-800 border border-cyan-500/20 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4">
             {mission.status === 'STANDBY' ? (
               <span className="px-3 py-1 bg-gray-800 text-gray-400 rounded-full text-xs font-bold font-mono border border-gray-700">STANDBY</span>
             ) : (
               <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-bold font-mono border border-yellow-500/30 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                  ACTIVE TRANSIT
               </span>
             )}
          </div>

          <h3 className="text-sm font-semibold text-cyan-400 mb-6 flex items-center gap-2 tracking-widest uppercase">
            <Activity size={16} /> Current Mission
          </h3>

          {mission.status === 'STANDBY' ? (
            <div className="text-center py-10 opacity-70">
               <Navigation className="mx-auto mb-4 text-cyan-500 animate-pulse" size={36} />
               <p className="font-semibold text-white">No active dispatch.</p>
               <p className="text-xs text-gray-400 mt-1">Awaiting assignment from hospital network...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-black/50 p-4 rounded-xl border border-gray-700/50">
                 <div className="flex justify-between items-center mb-2">
                   <span className="text-xs text-gray-500 font-mono">ID {mission.id}</span>
                   <span className="text-xs text-cyan-500 font-bold bg-cyan-900/30 px-2 py-1 rounded">PRIORITY 1</span>
                 </div>
                 <h4 className="text-xl font-bold tracking-tight mb-1">{mission.organType} Transport</h4>
                 <p className="text-sm text-gray-400">Strict ETA adherence required.</p>
              </div>

              {/* ── ABDM Privacy Compliance Panel ── */}
              {(mission.recipientName || mission.recipientAbhaId) && (
                <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                      🛡️ ABDM Privacy Shield
                    </span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full border border-indigo-500/40 bg-indigo-500/10 text-indigo-300 font-mono font-bold tracking-wider">
                      NHDMP COMPLIANT
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-black/40 rounded-lg p-2">
                      <span className="block text-[9px] text-gray-600 uppercase tracking-wider mb-0.5">Recipient</span>
                      <span className="block text-sm font-bold font-mono text-indigo-300 tracking-wider">
                        {maskName(mission.recipientName)}
                      </span>
                    </div>
                    <div className="bg-black/40 rounded-lg p-2">
                      <span className="block text-[9px] text-gray-600 uppercase tracking-wider mb-0.5">ABHA ID</span>
                      <span className="block text-xs font-bold font-mono text-indigo-300 tracking-tight">
                        {maskAbha(mission.recipientAbhaId)}
                      </span>
                    </div>
                  </div>
                  <p className="text-[9px] text-indigo-600/60 text-center">
                    PII masked per Ayushman Bharat Digital Mission guidelines
                  </p>
                </div>
              )}

              <div className="relative pl-6 py-2 border-l-2 border-cyan-500/30 ml-3 space-y-6">
                 <div className="relative">
                   <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-green-500 border-4 border-gray-900" />
                   <span className="block text-xs text-gray-500 font-bold tracking-wider mb-1">PICKUP LOCATION</span>
                   <span className="block text-base font-semibold text-white">{mission.origin}</span>
                 </div>
                 <div className="relative">
                   <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-red-500 border-4 border-gray-900" />
                   <span className="block text-xs text-gray-500 font-bold tracking-wider mb-1">DESTINATION</span>
                   <span className="block text-base font-semibold text-white">{mission.destination}</span>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800">
                 <div className="bg-gray-800/50 p-3 rounded-xl text-center">
                    <span className="block text-xs text-gray-500 mb-1">Distance</span>
                    <span className="text-xl font-bold font-mono text-white">{mission.distance}</span>
                 </div>
                 <div className="bg-gray-800/50 p-3 rounded-xl text-center">
                    <span className="block text-xs text-gray-500 mb-1">ETA</span>
                    <span className="text-xl font-bold text-cyan-400 font-mono">{mission.eta}</span>
                 </div>
              </div>

              {/* ── IoT Telemetry Panel ── */}
              <div className="mt-4 bg-black/60 border border-gray-700/60 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-400">📡 Live IoT Telemetry</span>
                  {isCritical ? (
                    <span className="badge-critical flex items-center gap-1.5 px-3 py-1 rounded-full border border-red-500/70 bg-red-500/20 text-red-300 text-xs font-bold">
                      ⚠️ CRITICAL WARNING
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs font-bold">
                      🟢 NOMINAL
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-3 rounded-lg border text-center ${mission.containerTemperature > 6.0 ? 'border-red-500/50 bg-red-500/10' : 'border-cyan-500/20 bg-cyan-500/5'}`}>
                    <span className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Temp 🌡️</span>
                    <span className={`text-2xl font-bold font-mono ${mission.containerTemperature > 6.0 ? 'text-red-400' : 'text-cyan-300'}`}>
                      {mission.containerTemperature?.toFixed(1)}°C
                    </span>
                    <span className="block text-[10px] text-gray-600 mt-0.5">Target: ≤ 6.0°C</span>
                  </div>
                  <div className={`p-3 rounded-lg border text-center ${!mission.sealIntact ? 'border-red-500/50 bg-red-500/10' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
                    <span className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Seal 🔒</span>
                    <span className={`text-lg font-bold ${!mission.sealIntact ? 'text-red-400' : 'text-emerald-400'}`}>
                      {mission.sealIntact ? 'INTACT' : 'BREACHED'}
                    </span>
                    <span className="block text-[10px] text-gray-600 mt-0.5">
                      {mission.sealIntact ? 'Container secured' : '⚠️ Check container'}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── Open Navigation Map ── */}
              <button
                 onClick={() => setShowNavModal(true)}
                 className="w-full mt-4 py-3.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-base flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-all"
              >
                 Open Navigation Map <Navigation size={18} />
              </button>

              {/* ── Chokepoint Injection ── */}
              <button
                onClick={handleChokepoint}
                disabled={chokepointBusy}
                className="btn-chokepoint w-full mt-3 py-3.5 rounded-xl bg-gradient-to-r from-orange-700 to-red-700 hover:from-orange-600 hover:to-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm flex justify-center items-center gap-2 border border-orange-500/40 shadow-[0_0_18px_rgba(249,115,22,0.3)] transition-all"
              >
                <AlertTriangle size={16} className="flex-shrink-0" />
                {chokepointBusy ? 'Injecting Chokepoint…' : '⚠️ INJECT TRAFFIC CHOKEPOINT'}
              </button>

              {/* ── Reroute Toast ── */}
              {chokepointToast && (
                <div className={`toast-reroute mt-3 p-3 rounded-xl border text-sm font-medium flex items-start gap-2 ${
                  chokepointToast.error
                    ? 'bg-red-900/30 border-red-500/40 text-red-300'
                    : 'bg-orange-900/30 border-orange-500/40 text-orange-200'
                }`}>
                  <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                  <div>
                    {chokepointToast.error ? (
                      <span>{chokepointToast.error}</span>
                    ) : (
                      <>
                        <p className="font-bold text-orange-300">⚠️ Chokepoint detected! Rerouting Green Corridor.</p>
                        <p className="text-xs text-orange-400/80 mt-0.5">
                          ETA: <span className="line-through text-red-400">{chokepointToast.oldEta}</span>
                          {' → '}
                          <span className="text-emerald-400 font-bold">{chokepointToast.newEta}</span>
                          {' '}· Distance updated to{' '}
                          <span className="font-mono text-white">{chokepointToast.newDistance}</span>
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="text-center mt-3">
                <button
                    onClick={handleCompleteMission}
                    disabled={completing}
                    className="w-full py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold text-sm transition-all flex items-center justify-center gap-2">
                    <CheckCircle size={16} />
                    {completing ? 'Completing Mission...' : 'Complete Mission'}
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </>
  );
}

