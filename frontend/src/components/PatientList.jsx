import { useState } from 'react'
import { Dna, HeartPulse, Timer, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import StatusBadge from './StatusBadge.jsx'
import { maskAbha } from '../utils/masking.js'

/**
 * PatientList — ranked match candidates for a given organ.
 *
 * Props:
 *   matches    – MatchResult array from backend (includes hlaScore, urgencyScore, transitProximityScore)
 *   onConfirm  – (organId, patientId) => void
 *
 * NHDMP Compliance (ABDM):
 *   ABHA IDs are masked by default → "ABHA-****-****-8801".
 *   Clinical staff may click the 👁️ eye icon to reveal the full identifier for
 *   a specific patient row. The revealed state is local and ephemeral — it
 *   does not persist across page refreshes or navigations.
 */
export default function PatientList({ matches = [], onConfirm }) {
  // Tracks which patient rows have the ABHA ID revealed.
  // Key: patientId  Value: boolean (true = revealed)
  const [revealedAbha, setRevealedAbha] = useState({})

  const toggleAbha = (patientId) => {
    setRevealedAbha(prev => ({ ...prev, [patientId]: !prev[patientId] }))
  }

  if (matches.length === 0) {
    return (
      <div className="card text-center text-gray-500 py-10">
        No compatible patients found for this organ.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {matches.map((m, i) => {
        const hlaPct      = ((m.hlaScore            ?? 0) * 100).toFixed(0)
        const urgencyPct  = ((m.urgencyScore         ?? 0) * 10).toFixed(1)   // [0,1] → [0,10] MELD display
        const transitMins = (m.route?.estimatedMinutes ?? 0).toFixed(0)

        const isRevealed  = !!revealedAbha[m.patientId]
        const displayAbha = m.abhaId
          ? (isRevealed ? m.abhaId : maskAbha(m.abhaId))
          : null

        return (
          <div
            key={`${m.organId}-${m.patientId}`}
            className={`card flex flex-col gap-3 transition-all duration-200
              ${m.withinIschemicWindow
                ? 'border-emerald-500/30 hover:border-emerald-500/60 hover:shadow-[0_0_16px_rgba(16,185,129,0.08)]'
                : 'border-gray-700/40 opacity-60'}`}
          >
            {/* ── Top row: rank + patient ID + overall score + feasibility ── */}
            <div className="flex items-center gap-3">

              {/* Rank badge */}
              <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center
                               font-bold text-sm
                               ${i === 0
                                 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                                 : 'bg-gray-700/50 text-gray-400 border border-gray-600/40'}`}>
                #{i + 1}
              </div>

              {/* Patient name + ABHA + score bar */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm leading-tight">
                      {m.patientName || `Patient #${m.patientId}`}
                    </p>

                    {/* ── ABHA ID row: masked by default, eye-icon reveals ── */}
                    {displayAbha && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p
                          className={`text-[10px] font-mono leading-tight transition-all duration-300
                            ${isRevealed
                              ? 'text-amber-400/90'           // revealed → amber warning tint
                              : 'text-cyan-500/70'}`}          // masked   → muted cyan
                        >
                          🪪 {displayAbha}
                        </p>

                        {/* Eye toggle button */}
                        <button
                          id={`abha-toggle-${m.patientId}`}
                          onClick={() => toggleAbha(m.patientId)}
                          title={isRevealed ? 'Hide ABHA ID' : 'Reveal full ABHA ID (clinical access)'}
                          aria-pressed={isRevealed}
                          aria-label={isRevealed ? 'Hide ABHA ID' : 'Reveal ABHA ID'}
                          className={`flex-shrink-0 rounded p-0.5 transition-all duration-200
                            focus:outline-none focus:ring-1 focus:ring-cyan-500/50
                            ${isRevealed
                              ? 'text-amber-400 hover:text-amber-300 hover:bg-amber-500/10'
                              : 'text-gray-600 hover:text-cyan-400 hover:bg-cyan-500/10'}`}
                        >
                          {isRevealed
                            ? <EyeOff className="h-3 w-3" />
                            : <Eye    className="h-3 w-3" />}
                        </button>

                        {/* Clinical-access warning badge when revealed */}
                        {isRevealed && (
                          <span className="text-[9px] font-mono text-amber-500/70 uppercase tracking-wide">
                            Clinical Access
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <span className="font-mono text-xs text-emerald-400 flex-shrink-0 ml-2">
                    {((m.compatibilityScore ?? 0) * 100).toFixed(1)}%
                  </span>
                </div>

                {/* Score progress bar */}
                <div className="h-1.5 rounded-full bg-gray-700/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-700"
                    style={{ width: `${(m.compatibilityScore ?? 0) * 100}%` }}
                  />
                </div>
              </div>

              <StatusBadge status={m.withinIschemicWindow ? 'STABLE' : 'CRITICAL'} />
            </div>

            {/* ── Score breakdown chips ── */}
            <div className="flex flex-wrap gap-2 pl-12">

              {/* HLA match chip */}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border
                               border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-medium">
                <Dna className="h-3 w-3" />
                HLA {hlaPct}%
              </span>

              {/* Urgency chip */}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border
                               border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-medium">
                <HeartPulse className="h-3 w-3" />
                Urgency {urgencyPct}/10
              </span>

              {/* Transit time chip */}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border
                               border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs font-medium">
                <Timer className="h-3 w-3" />
                {transitMins} min · {m.route?.transportMode ?? '—'}
              </span>

              {/* Feasibility indicator */}
              {m.withinIschemicWindow && (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400/70 font-mono">
                  <CheckCircle2 className="h-3 w-3" /> within window
                </span>
              )}
            </div>

            {/* ── Confirm button ── */}
            {m.withinIschemicWindow && (
              <div className="flex justify-end pl-12">
                <button
                  id={`confirm-match-${m.organId}-${m.patientId}`}
                  className="btn-primary text-xs py-1.5 px-4 flex-shrink-0"
                  onClick={() => onConfirm?.(m.organId, m.patientId)}
                >
                  Confirm Match
                </button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
