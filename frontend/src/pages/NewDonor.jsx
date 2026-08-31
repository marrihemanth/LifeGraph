import { useState, useEffect } from 'react'
import { useNavigate }           from 'react-router-dom'
import { createDonor, registerOrgan, getHospitals } from '../api/lifegraph.js'
import { Info, Clock, Dna, Droplets, Building2, User } from 'lucide-react'

// ── Constants ─────────────────────────────────────────────────────────────────

const ORGAN_TYPES  = ['HEART', 'KIDNEY', 'LIVER', 'LUNG', 'PANCREAS']
const BLOOD_TYPES  = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const ISCHEMIC_INFO = {
  HEART:    { hours: 4,  note: '4–6 h',  urgency: 'critical', color: 'text-red-400 border-red-500/30 bg-red-500/10' },
  LUNG:     { hours: 4,  note: '4–6 h',  urgency: 'critical', color: 'text-red-400 border-red-500/30 bg-red-500/10' },
  LIVER:    { hours: 8,  note: '8–12 h', urgency: 'high',     color: 'text-orange-400 border-orange-500/30 bg-orange-500/10' },
  PANCREAS: { hours: 12, note: '12 h',   urgency: 'moderate', color: 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10' },
  KIDNEY:   { hours: 24, note: '24 h',   urgency: 'stable',   color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
}

// Validate a single HLA locus token, e.g. "A*02:01" or "A2" or "A24"
const HLA_RE = /^[A-Za-z]{1,3}[\*\d:A-Za-z]+$/

const DEFAULT_FORM = {
  // Donor fields
  donorName: '', donorAge: '', bloodType: '',
  hlaA: '',  hlaB: '',  hlaDR: '',
  sourceHospitalId: '',
  // Organ field
  organType: 'HEART',
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function NewDonor() {
  const navigate = useNavigate()
  const [form,      setForm]      = useState(DEFAULT_FORM)
  const [hospitals, setHospitals] = useState([])
  const [loading,   setLoading]   = useState(false)
  const [loadingH,  setLoadingH]  = useState(true)
  const [success,   setSuccess]   = useState(null)
  const [error,     setError]     = useState(null)
  const [hlaErrors, setHlaErrors] = useState({})

  // Load hospitals for dropdown
  useEffect(() => {
    getHospitals()
      .then(data => setHospitals(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoadingH(false))
  }, [])

  const handle = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  const validateHla = () => {
    const errs = {}
    for (const locus of ['hlaA', 'hlaB', 'hlaDR']) {
      const val = form[locus].trim()
      if (!val) { errs[locus] = 'Required'; continue; }
      const tokens = val.split(',').map(t => t.trim())
      if (tokens.some(t => !HLA_RE.test(t))) {
        errs[locus] = 'Format: e.g. A2,A24 or A*02:01,A*24:02'
      }
    }
    setHlaErrors(errs)
    return Object.keys(errs).length === 0
  }

  const buildHlaString = () =>
    [form.hlaA, form.hlaB, form.hlaDR]
      .map(s => s.trim())
      .join(',')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!validateHla()) return

    setLoading(true)
    try {
      // Step 1: create donor (POST /api/donors)
      const donor = await createDonor({
        name:       form.donorName,
        age:        Number(form.donorAge),
        bloodType:  form.bloodType,
        hlaType:    buildHlaString(),
        hospitalId: Number(form.sourceHospitalId),
      })

      // Step 2: register organ (POST /api/organs)
      const organ = await registerOrgan({
        type:                form.organType,
        bloodType:           form.bloodType,
        ischemicWindowHours: ISCHEMIC_INFO[form.organType].hours,
        donorId:             donor.id,
        sourceHospitalId:    Number(form.sourceHospitalId),
      })

      setSuccess({ organ, donor })
    } catch (err) {
      setError(err.response?.data?.message ?? err.response?.data?.error ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  // ── Success screen ────────────────────────────────────────────────────────

  if (success) {
    const { organ, donor } = success
    const info = ISCHEMIC_INFO[organ.type]
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-2xl font-bold text-white mb-2">Organ Registered</h2>
        <div className="text-left card mb-6 space-y-2 text-sm">
          <Row label="Organ"   value={`${organ.type} · ID #${organ.id}`} />
          <Row label="Donor"   value={`${donor.name} (ID #${donor.id})`} />
          <Row label="HLA"     value={donor.hlaType} mono />
          <Row label="Blood"   value={organ.bloodType} />
          <Row label="Window"  value={`${organ.ischemicWindowHours}h — ${info.note}`} />
          <Row label="Status"  value="AVAILABLE" green />
        </div>
        <div className="flex gap-3 justify-center">
          <button className="btn-primary" onClick={() => navigate(`/match/${organ.id}`)}>
            Find Matches →
          </button>
          <button className="btn-danger" onClick={() => { setSuccess(null); setForm(DEFAULT_FORM) }}>
            Register Another
          </button>
        </div>
      </div>
    )
  }

  // ── Form ─────────────────────────────────────────────────────────────────

  const ischemicInfo = ISCHEMIC_INFO[form.organType]

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between mb-1">
        <h1 className="text-3xl font-bold text-white">Register Donor &amp; Organ</h1>
      </div>
      <p className="text-gray-400 mb-8 text-sm">
        Log a new organ harvest — all fields required to start the ischemic clock.
      </p>

      <form id="donor-form" onSubmit={handleSubmit} className="flex flex-col gap-6">

        {/* ── SECTION 1: Donor info ── */}
        <Section icon={<User className="h-4 w-4" />} title="Donor Information">

          <div className="grid grid-cols-2 gap-4">
            <Field id="donorName" label="Full Name" placeholder="e.g. Rahul Sharma"
                   value={form.donorName} onChange={handle('donorName')} required />
            <Field id="donorAge"  label="Age" type="number" placeholder="e.g. 34"
                   value={form.donorAge}  onChange={handle('donorAge')}  required />
          </div>

          {/* Blood type */}
          <SelectField id="bloodType" label="Blood Type" value={form.bloodType}
                       onChange={handle('bloodType')} required>
            <option value="">Select…</option>
            {BLOOD_TYPES.map(bt => <option key={bt} value={bt}>{bt}</option>)}
          </SelectField>

        </Section>

        {/* ── SECTION 2: HLA typing ── */}
        <Section icon={<Dna className="h-4 w-4" />} title="HLA Tissue Typing">
          <p className="text-xs text-gray-500 -mt-1 mb-1">
            Enter alleles for each locus separated by comma. e.g. <code className="text-cyan-400">A2,A24</code>
          </p>

          <div className="grid grid-cols-3 gap-4">
            {[
              { key: 'hlaA',  label: 'HLA-A', ph: 'A2,A24' },
              { key: 'hlaB',  label: 'HLA-B', ph: 'B7,B44' },
              { key: 'hlaDR', label: 'HLA-DR', ph: 'DR4,DR15' },
            ].map(({ key, label, ph }) => (
              <div key={key} className="flex flex-col gap-1">
                <label htmlFor={key} className="text-sm font-medium text-gray-300 flex items-center gap-1">
                  {label} <span className="text-cyan-500">*</span>
                </label>
                <input
                  id={key}
                  value={form[key]}
                  onChange={handle(key)}
                  placeholder={ph}
                  className={`bg-gray-800 border rounded-xl px-3 py-2.5 text-white text-sm font-mono
                              placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50
                              ${hlaErrors[key] ? 'border-red-500/60' : 'border-gray-600'}`}
                />
                {hlaErrors[key] && (
                  <p className="text-[11px] text-red-400">{hlaErrors[key]}</p>
                )}
              </div>
            ))}
          </div>
        </Section>

        {/* ── SECTION 3: Organ + Hospital ── */}
        <Section icon={<Droplets className="h-4 w-4" />} title="Organ Details">

          {/* Organ type + live ischemic window tooltip */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="organType" className="text-sm font-medium text-gray-300">
              Organ Type <span className="text-cyan-500">*</span>
            </label>
            <select id="organType" value={form.organType} onChange={handle('organType')}
                    className="bg-gray-800 border border-gray-600 text-white rounded-xl px-3 py-2.5
                               focus:outline-none focus:ring-2 focus:ring-cyan-500/50">
              {ORGAN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            {/* Live ischemic window badge */}
            <div className={`mt-1 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium w-fit ${ischemicInfo.color}`}>
              <Clock className="h-3 w-3" />
              Ischemic window: <strong>{ischemicInfo.note}</strong>
              &nbsp;—&nbsp;{ischemicInfo.urgency} priority
              <span className="text-[10px] opacity-60 ml-1">
                {form.organType === 'HEART' || form.organType === 'LUNG'
                  ? '⚡ Dispatch immediately'
                  : form.organType === 'LIVER'
                  ? '⏱ Time-sensitive'
                  : '🕐 Moderate urgency'}
              </span>
            </div>
          </div>

          {/* Source hospital dropdown */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sourceHospital" className="text-sm font-medium text-gray-300 flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" /> Source Hospital <span className="text-cyan-500">*</span>
            </label>
            {loadingH ? (
              <div className="bg-gray-800 border border-gray-600 rounded-xl px-3 py-2.5 text-gray-500 text-sm animate-pulse">
                Loading hospitals…
              </div>
            ) : (
              <select
                id="sourceHospital"
                value={form.sourceHospitalId}
                onChange={handle('sourceHospitalId')}
                required
                className="bg-gray-800 border border-gray-600 text-white rounded-xl px-3 py-2.5
                           focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              >
                <option value="">Select hospital…</option>
                {hospitals.map(h => (
                  <option key={h.id} value={h.id}>
                    {h.name}{h.address ? ` (${h.address.split(',')[0]})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

        </Section>

        {/* Error */}
        {error && (
          <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-2">
            ⚠️ {error}
          </p>
        )}

        <button id="submit-donor" type="submit" disabled={loading}
                className="btn-primary justify-center py-3 text-base font-semibold">
          {loading ? (
            <><span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />Registering…</>
          ) : '🚑 Register Donor &amp; Organ'}
        </button>

      </form>
    </div>
  )
}

// ── Helper components ─────────────────────────────────────────────────────────

function Section({ icon, title, children }) {
  return (
    <div className="card flex flex-col gap-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-cyan-400 uppercase tracking-widest">
        {icon} {title}
      </h3>
      {children}
    </div>
  )
}

function Field({ id, label, type = 'text', value, onChange, placeholder, required }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-gray-300">
        {label} {required && <span className="text-cyan-500">*</span>}
      </label>
      <input id={id} type={type} value={value} onChange={onChange}
             placeholder={placeholder} required={required}
             className="bg-gray-800 border border-gray-600 text-white rounded-xl px-3 py-2.5
                        placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-sm" />
    </div>
  )
}

function SelectField({ id, label, value, onChange, required, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-gray-300">
        {label} {required && <span className="text-cyan-500">*</span>}
      </label>
      <select id={id} value={value} onChange={onChange} required={required}
              className="bg-gray-800 border border-gray-600 text-white rounded-xl px-3 py-2.5
                         focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-sm">
        {children}
      </select>
    </div>
  )
}

function Row({ label, value, mono, green }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className={`font-medium ${mono ? 'font-mono text-xs text-cyan-300' : ''} ${green ? 'text-emerald-400' : 'text-white'}`}>
        {value}
      </span>
    </div>
  )
}
