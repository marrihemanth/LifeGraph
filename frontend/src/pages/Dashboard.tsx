import React, { useState, useEffect } from 'react';
import { Heart, Activity, MapPin, Clock, AlertCircle, ArrowRight, Ambulance, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getPatients, getAvailableOrgans, getHospitals, getRoute, getMatches, getDashboard } from '../api/lifegraph';
import MapView from '../components/MapView';
import OrganCard from '../components/OrganCard';
import DispatchMap from '../components/DispatchMap';

export default function Dashboard() {
  const navigate = useNavigate();
  const [routeData, setRouteData] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [error, setError] = useState(null);

  const [organs, setOrgans] = useState([]);
  const [patients, setPatients] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [findingMatches, setFindingMatches] = useState(false);
  const [showDispatchMap, setShowDispatchMap] = useState(false);

  const [selectedFromHospital, setSelectedFromHospital] = useState(1);
  const [selectedToHospital, setSelectedToHospital] = useState(2);

  useEffect(() => {
    Promise.all([getAvailableOrgans(), getPatients(), getHospitals(), getDashboard()])
      .then(([o, p, h, d]) => {
        setOrgans(o);
        setPatients(p.sort((a, b) => b.urgencyScore - a.urgencyScore));
        setHospitals(h);
        setDashboardStats(d);
        if (h.length > 0) setSelectedFromHospital(h[0].id);
        if (h.length > 1) setSelectedToHospital(h[1].id);
      })
      .catch(err => console.error('Dashboard load error:', err));
  }, []);

  const calculateRoute = async () => {
    setLoadingRoute(true);
    setError(null);
    try {
      const data = await getRoute(selectedFromHospital, selectedToHospital);
      setRouteData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleFindMatches = async () => {
    if (organs.length === 0) return;
    setFindingMatches(true);
    try {
      await getMatches(organs[0].id);
    } catch (err) {
      console.error('Match engine error:', err);
    } finally {
      setFindingMatches(false);
      navigate(`/match/${organs[0].id}`);
    }
  };

  const getHospitalName = (id) => {
    const h = hospitals.find(x => x.id === id);
    return h ? h.name : `H-${id}`;
  };

  return (
    <div className="min-h-screen text-white font-sans overflow-hidden" style={{ background: '#020617' }}>

      {/* ── Header ── */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-cyan-500/20 backdrop-blur-xl bg-white/[0.02] sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-cyan-400" />
            <h1 className="text-xl font-bold tracking-tight">LifeGraph HUD</h1>
          </div>
          {dashboardStats && (
            <div className="flex items-center gap-2">
              <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono ${
                dashboardStats.hospitalGraphStatus
                  ? 'border-green-500/30 bg-green-500/10 text-green-400'
                  : 'border-red-500/30 bg-red-500/10 text-red-400'
              }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${dashboardStats.hospitalGraphStatus ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></span>
                GRAPH {dashboardStats.hospitalGraphStatus ? 'ONLINE' : 'OFFLINE'}
              </span>
              <span className="px-2.5 py-1 rounded-md border border-white/10 bg-white/5 text-xs font-mono text-gray-300">
                {dashboardStats.patientCount} PATIENTS
              </span>
              <span className="px-2.5 py-1 rounded-md border border-cyan-500/20 bg-cyan-500/10 text-xs font-mono text-cyan-400">
                {dashboardStats.activeOrgans?.length ?? 0} ACTIVE ORGANS
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm text-cyan-400 bg-cyan-400/10 px-4 py-2 rounded-full border border-cyan-500/20">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
          </span>
          System Live · Hyderabad Network
        </div>
      </header>

      {/* ── Main 3-column grid ── */}
      <div className="grid grid-cols-12 h-[calc(100vh-53px)]">

        {/* ── LEFT: Live Organ Sidebar ── */}
        <aside className="col-span-3 flex flex-col border-r border-cyan-500/20 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-cyan-500/10 bg-white/[0.01]">
            <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-2">
              <Activity className="h-3.5 w-3.5" /> Live Organs
            </h2>
            <span className="text-xs bg-cyan-500/15 text-cyan-300 px-2 py-0.5 rounded-full font-mono border border-cyan-500/20">
              {organs.length} AVAIL
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {organs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-gray-600 gap-2">
                <AlertCircle className="h-7 w-7" />
                <p className="text-xs">No available organs</p>
              </div>
            ) : (
              organs.map(organ => (
                <OrganCard
                  key={organ.id}
                  organ={organ}
                  onClick={(id) => navigate(`/match/${id}`)}
                />
              ))
            )}
          </div>

          <div className="p-3 border-t border-cyan-500/10">
            <button
              onClick={() => navigate('/new-donor')}
              className="w-full py-2.5 rounded-lg border border-cyan-500/25 bg-cyan-500/8 hover:bg-cyan-500/15 text-cyan-300 text-sm font-medium transition-colors"
            >
              + Register New Organ
            </button>
          </div>
        </aside>

        {/* ── CENTER: MapView + Route Engine ── */}
        <section className="col-span-6 flex flex-col border-r border-cyan-500/20 overflow-hidden">
          {/* Map fills remaining height */}
          <div className="flex-1 relative overflow-hidden">
            <div className="absolute inset-2 rounded-xl border border-cyan-500/20 backdrop-blur-xl bg-white/[0.015] overflow-hidden flex flex-col">
              <div className="flex items-center gap-2 px-4 py-2 border-b border-cyan-500/10 flex-shrink-0">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                  Hyderabad Hospital Network
                </span>
                {routeData && (
                  <span className={`ml-auto text-xs px-2 py-0.5 rounded font-mono border ${
                    routeData.feasible
                      ? 'bg-green-500/15 text-green-400 border-green-500/30'
                      : 'bg-red-500/15 text-red-400 border-red-500/30'
                  }`}>
                    {routeData.feasible ? '✓ FEASIBLE' : '✗ ISCHEMIC VIOLATION'}
                  </span>
                )}
              </div>
              <div className="flex-1 overflow-hidden">
                <MapView
                  hospitals={hospitals}
                  activePath={routeData?.path ?? []}
                />
              </div>
            </div>
          </div>

          {/* Route controls docked at bottom */}
          <div className="border-t border-cyan-500/20 bg-[#020617]/95 backdrop-blur-xl px-4 pt-3 pb-3 flex-shrink-0">
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wider">Origin</label>
                <select
                  className="w-full bg-black/60 border border-cyan-500/20 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-cyan-400 transition-colors"
                  value={selectedFromHospital}
                  onChange={e => setSelectedFromHospital(Number(e.target.value))}
                >
                  {hospitals.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
              </div>
              <ArrowRight className="h-4 w-4 text-cyan-600 mb-2 flex-shrink-0" />
              <div className="flex-1">
                <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wider">Destination</label>
                <select
                  className="w-full bg-black/60 border border-cyan-500/20 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-cyan-400 transition-colors"
                  value={selectedToHospital}
                  onChange={e => setSelectedToHospital(Number(e.target.value))}
                >
                  {hospitals.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
              </div>
              <button
                onClick={calculateRoute}
                disabled={loadingRoute}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-cyan-900 disabled:text-cyan-700 text-black font-bold text-sm transition-colors shadow-[0_0_20px_rgba(34,211,238,0.2)] flex-shrink-0 flex items-center gap-1.5"
              >
                {loadingRoute ? (
                  <span className="animate-spin h-4 w-4 border-2 border-black border-t-transparent rounded-full"></span>
                ) : (
                  <Activity className="h-4 w-4" />
                )}
                {loadingRoute ? 'Computing…' : 'Run Dijkstra'}
              </button>
            </div>

            {/* Route result strip */}
            {routeData && (
              <div className="mt-2.5 rounded-lg border border-cyan-500/20 bg-black/40 px-3 py-2 flex items-center gap-4">
                <div className="flex gap-5 text-xs flex-1">
                  <div>
                    <div className="text-gray-500 uppercase tracking-wider text-[10px]">Time</div>
                    <div className="font-mono text-cyan-400 font-bold text-base leading-none mt-0.5">{routeData.estimatedMinutes}m</div>
                  </div>
                  <div>
                    <div className="text-gray-500 uppercase tracking-wider text-[10px]">Distance</div>
                    <div className="font-mono text-white font-bold text-base leading-none mt-0.5">{routeData.totalDistanceKm}km</div>
                  </div>
                  <div>
                    <div className="text-gray-500 uppercase tracking-wider text-[10px]">Mode</div>
                    <div className="font-mono text-white font-semibold text-xs leading-none mt-1 flex items-center gap-1">
                      <Ambulance className="h-3.5 w-3.5 text-cyan-400" /> {routeData.transportMode}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="text-gray-500 uppercase tracking-wider text-[10px]">Path</div>
                    <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                      {routeData.path?.map((nodeId, i) => (
                        <React.Fragment key={nodeId}>
                          <span className="text-[10px] font-mono bg-white/10 px-1.5 py-0.5 rounded text-cyan-300">{getHospitalName(nodeId)}</span>
                          {i < routeData.path.length - 1 && <span className="text-cyan-700 text-xs">→</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => setRouteData(null)}
                    className="px-2.5 py-1.5 rounded border border-white/15 hover:bg-white/5 text-white text-xs transition-colors"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => setShowDispatchMap(true)}
                    className="px-2.5 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition-colors"
                  >
                    Dispatch
                  </button>
                </div>
              </div>
            )}
            {error && (
              <p className="mt-2 text-xs text-red-400 bg-red-500/10 px-3 py-1.5 rounded border border-red-500/20">
                Route error: {error}
              </p>
            )}
          </div>
        </section>

        {/* ── RIGHT: Patient Waitlist ── */}
        <aside className="col-span-3 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-cyan-500/10 bg-white/[0.01]">
            <h2 className="text-xs font-bold uppercase tracking-widest text-red-400 flex items-center gap-2">
              <Heart className="h-3.5 w-3.5" /> Waitlist
            </h2>
            <span className="text-xs bg-red-500/15 text-red-300 px-2 py-0.5 rounded-full font-mono border border-red-500/20">
              {patients.length} WAITING
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {patients.map((patient, idx) => (
              <div
                key={patient.id}
                className="bg-white/[0.025] backdrop-blur-xl border border-cyan-500/[0.07] rounded-xl p-3 flex items-center gap-3 hover:border-cyan-500/25 hover:bg-white/[0.04] transition-all cursor-pointer group"
                onClick={() => setSelectedToHospital(patient.hospitalId)}
                title="Set as route destination"
              >
                <div className={`flex flex-col items-center justify-center w-10 h-10 rounded-full border text-xs font-bold flex-shrink-0 ${
                  idx === 0 ? 'bg-red-500/20 border-red-500/50 text-red-400' :
                  idx === 1 ? 'bg-orange-500/20 border-orange-500/50 text-orange-400' :
                  'bg-white/5 border-white/15 text-gray-400'
                }`}>
                  <span className="text-[9px] opacity-60 leading-none">URG</span>
                  <span className="leading-tight">{patient.urgencyScore}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm truncate">{patient.name}</p>
                  <div className="flex gap-1.5 text-xs text-gray-500 mt-0.5">
                    <span>{patient.neededOrganType}</span>
                    <span className="bg-white/10 px-1.5 rounded text-gray-300">{patient.bloodType}</span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-700 group-hover:text-cyan-500 flex-shrink-0 transition-colors" />
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-cyan-500/10">
            <button
              onClick={handleFindMatches}
              disabled={findingMatches || organs.length === 0}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-sm transition-all shadow-[0_0_25px_rgba(34,211,238,0.12)] flex items-center justify-center gap-2"
            >
              {findingMatches ? (
                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
              ) : (
                <Search className="h-4 w-4" />
              )}
              {findingMatches ? 'Running Algorithm…' : 'Find Matches'}
            </button>
          </div>
        </aside>

      </div>

      {/* ── Dispatch Map Overlay ── */}
      {showDispatchMap && routeData && (
        <DispatchMap
          routeData={routeData}
          hospitals={hospitals}
          onClose={() => { setShowDispatchMap(false); setRouteData(null); }}
        />
      )}
    </div>
  );
}
