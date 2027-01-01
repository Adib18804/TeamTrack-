import { useEffect, useState } from 'react'
import {
  BookOpen,
  CheckSquare,
  Clock,
  Copy,
  ExternalLink,
  GraduationCap,
  Link2,
  PieChart,
  Plus,
  Rocket,
  Square,
  Users,
} from 'lucide-react'
import { saveTeamModule, subscribeTeamModule } from '../lib/dataService'

interface CapRow {
  id: string
  holder: string
  role: string
  equity: number
}

interface StartupExtraState {
  capTable: CapRow[]
  cashBalance: number
  monthlyBurn: number
}

interface CitationItem {
  id: string
  identifier: string
  title: string
  authors: string
  year: string
  note: string
}

interface HackathonCheck {
  id: string
  label: string
  done: boolean
}

interface HackathonState {
  targetDate: string
  checks: HackathonCheck[]
}

const DEFAULT_STARTUP_EXTRA: StartupExtraState = {
  capTable: [
    { id: 'c1', holder: 'Founder 1 (CEO)', role: 'Common', equity: 55 },
    { id: 'c2', holder: 'Founder 2 (CTO)', role: 'Common', equity: 35 },
    { id: 'c3', holder: 'ESOP Pool', role: 'Options', equity: 10 },
  ],
  cashBalance: 24000,
  monthlyBurn: 2000,
}

const DEFAULT_CITATIONS: CitationItem[] = [
  {
    id: 'cit-1',
    identifier: '10.1038/s41586-021-03819-2',
    title: 'Highly accurate protein structure prediction with AlphaFold',
    authors: 'Jumper et al.',
    year: '2021',
    note: 'Core architecture reference for our benchmark.',
  },
]

function defaultTargetDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 3)
  return d.toISOString().slice(0, 16)
}

const DEFAULT_HACKATHON: HackathonState = {
  targetDate: defaultTargetDate(),
  checks: [
    { id: 'repo', label: 'GitHub Repo & README', done: true },
    { id: 'slides', label: 'Pitch Slides', done: false },
    { id: 'video', label: '2-Min Demo Video', done: false },
    { id: 'docs', label: 'Architecture Docs', done: true },
  ],
}

export function StartupExtraSuite({
  teamId,
  teamName,
  uid,
  onToast,
}: {
  teamId: string
  teamName: string
  uid: string | null
  onToast: (msg: string) => void
}) {
  const [state, setState] = useState<StartupExtraState>(DEFAULT_STARTUP_EXTRA)
  const [holder, setHolder] = useState('')
  const [equity, setEquity] = useState('5')
  const [portalOpen, setPortalOpen] = useState(false)

  useEffect(() => {
    const unsub = subscribeTeamModule<StartupExtraState>(
      teamId,
      'startup_extra',
      uid,
      DEFAULT_STARTUP_EXTRA,
      setState
    )
    return () => unsub()
  }, [teamId, uid])

  function updateState(next: StartupExtraState) {
    setState(next)
    saveTeamModule(teamId, 'startup_extra', next, uid).catch(() => onToast('Could not sync Cap-Table'))
  }

  const runwayMonths = state.monthlyBurn > 0 ? (state.cashBalance / state.monthlyBurn).toFixed(1) : '∞'
  const portalUrl = `${window.location.origin}/?portal=${encodeURIComponent(teamName)}`

  return (
    <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
      <section className="panel-card">
        <div className="card-head">
          <h3>
            <PieChart size={16} /> Equity / Cap-Table &amp; Runway Tracker
          </h3>
          <span className="pill">Runway: {runwayMonths} mo</span>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
          <label style={{ fontSize: 12 }}>
            Cash Balance ($)
            <input
              type="number"
              value={state.cashBalance}
              onChange={(e) => updateState({ ...state, cashBalance: Number(e.target.value) || 0 })}
              style={{ display: 'block', marginTop: 4, width: 140 }}
            />
          </label>
          <label style={{ fontSize: 12 }}>
            Monthly Burn ($)
            <input
              type="number"
              value={state.monthlyBurn}
              onChange={(e) => updateState({ ...state, monthlyBurn: Number(e.target.value) || 0 })}
              style={{ display: 'block', marginTop: 4, width: 140 }}
            />
          </label>
        </div>

        <div className="pro-form" style={{ marginBottom: 10 }}>
          <input
            value={holder}
            onChange={(e) => setHolder(e.target.value)}
            placeholder="Stakeholder name..."
          />
          <input
            type="number"
            value={equity}
            onChange={(e) => setEquity(e.target.value)}
            placeholder="%"
            style={{ width: 80 }}
          />
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (!holder.trim()) return
              updateState({
                ...state,
                capTable: [
                  ...state.capTable,
                  { id: `c-${Date.now()}`, holder: holder.trim(), role: 'Stakeholder', equity: Number(equity) || 0 },
                ],
              })
              setHolder('')
              onToast('Added to Cap-Table')
            }}
          >
            <Plus size={14} /> Add
          </button>
        </div>

        <div className="pro-list">
          {state.capTable.map((c) => (
            <div key={c.id} className="pro-row">
              <div>
                <strong>{c.holder}</strong>
                <small>{c.role}</small>
              </div>
              <span className="pill">{c.equity}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <div className="card-head">
          <h3>
            <Link2 size={16} /> Client / Investor Read-Only Portal
          </h3>
          <span className="pill">Zero Chat Exposure</span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--muted)', margin: '0 0 10px' }}>
          Share live project milestones and runway metrics with investors or clients without exposing internal team chat.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input readOnly value={portalUrl} style={{ flex: 1, minWidth: 220, fontSize: 12 }} />
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              navigator.clipboard?.writeText(portalUrl)
              onToast('Read-only portal link copied')
            }}
          >
            <Copy size={14} /> Copy Link
          </button>
          <button type="button" className="btn-ghost" onClick={() => setPortalOpen((v) => !v)}>
            <ExternalLink size={14} /> {portalOpen ? 'Hide Preview' : 'Preview Portal'}
          </button>
        </div>
        {portalOpen && (
          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-soft)',
              fontSize: 13,
            }}
          >
            <strong>{teamName} — Investor &amp; Client Snapshot</strong>
            <div style={{ marginTop: 6, color: 'var(--muted)', fontSize: 12 }}>
              • Runway: {runwayMonths} months · Cash: ${state.cashBalance.toLocaleString()}
              <br />• Active Milestone: MVP Launch &amp; Beta Onboarding (On Track)
              <br />• Internal chats &amp; private files: Hidden (Read-Only)
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export function ResearchCitationSuite({
  teamId,
  uid,
  onToast,
}: {
  teamId: string
  uid: string | null
  onToast: (msg: string) => void
}) {
  const [doiInput, setDoiInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [citations, setCitations] = useState<CitationItem[]>(DEFAULT_CITATIONS)

  useEffect(() => {
    const unsub = subscribeTeamModule<CitationItem[]>(
      teamId,
      'research_citations',
      uid,
      DEFAULT_CITATIONS,
      setCitations
    )
    return () => unsub()
  }, [teamId, uid])

  function updateCitations(next: CitationItem[]) {
    setCitations(next)
    saveTeamModule(teamId, 'research_citations', next, uid).catch(() => onToast('Could not sync citations'))
  }

  async function fetchPaper() {
    const id = doiInput.trim()
    if (!id) return
    setLoading(true)
    try {
      const cleanDoi = id.replace(/^https?:\/\/doi\.org\//i, '')
      const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`)
      if (res.ok) {
        const data = await res.json()
        const msg = data.message
        const title = Array.isArray(msg.title) ? msg.title[0] : cleanDoi
        const firstAuthor = msg.author?.[0]?.family ? `${msg.author[0].family} et al.` : 'Unknown Author'
        const year = String(msg.published?.['date-parts']?.[0]?.[0] || new Date().getFullYear())
        updateCitations([
          { id: `cit-${Date.now()}`, identifier: cleanDoi, title, authors: firstAuthor, year, note: 'Added via DOI lookup' },
          ...citations,
        ])
        setDoiInput('')
        onToast('Paper metadata fetched & synced')
      } else {
        updateCitations([
          { id: `cit-${Date.now()}`, identifier: id, title: `Paper (${id})`, authors: 'Team Entry', year: String(new Date().getFullYear()), note: 'Saved to workspace' },
          ...citations,
        ])
        setDoiInput('')
        onToast('Saved citation entry')
      }
    } catch {
      updateCitations([
        { id: `cit-${Date.now()}`, identifier: id, title: `Paper (${id})`, authors: 'Team Entry', year: String(new Date().getFullYear()), note: 'Saved offline' },
        ...citations,
      ])
      setDoiInput('')
      onToast('Could not reach Crossref; saved citation')
    } finally {
      setLoading(false)
    }
  }

  function copyBibtex(c: CitationItem) {
    const bib = `@article{${c.authors.split(' ')[0].toLowerCase()}${c.year},\n  title={${c.title}},\n  author={${c.authors}},\n  year={${c.year}},\n  doi={${c.identifier}}\n}`
    navigator.clipboard?.writeText(bib)
    onToast('BibTeX copied to clipboard')
  }

  return (
    <section className="panel-card" style={{ marginTop: 16 }}>
      <div className="card-head">
        <h3>
          <BookOpen size={16} /> Literature &amp; Citation Manager
        </h3>
        <span className="pill">{citations.length} Papers</span>
      </div>
      <div className="pro-form" style={{ marginBottom: 12 }}>
        <input
          value={doiInput}
          onChange={(e) => setDoiInput(e.target.value)}
          placeholder="Paste DOI (e.g. 10.1038/...) or arXiv ID..."
          style={{ flex: 1 }}
        />
        <button type="button" className="btn-primary" onClick={fetchPaper} disabled={loading}>
          <Plus size={14} /> {loading ? 'Fetching...' : 'Fetch & Add'}
        </button>
      </div>
      <div className="pro-list">
        {citations.map((c) => (
          <div key={c.id} className="pro-row" style={{ alignItems: 'flex-start' }}>
            <div>
              <strong>{c.title}</strong>
              <small>
                {c.authors} ({c.year}) · {c.identifier}
              </small>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Note: {c.note}</div>
            </div>
            <button type="button" className="btn-ghost" onClick={() => copyBibtex(c)}>
              <Copy size={12} /> BibTeX
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export function StudentHackathonSuite({
  teamId,
  uid,
  onToast,
}: {
  teamId: string
  uid: string | null
  onToast: (msg: string) => void
}) {
  const [state, setState] = useState<HackathonState>(DEFAULT_HACKATHON)
  const [now, setNow] = useState(() => Date.now())
  const [domainFilter, setDomainFilter] = useState('All')

  useEffect(() => {
    const unsub = subscribeTeamModule<HackathonState>(
      teamId,
      'student_hackathon',
      uid,
      DEFAULT_HACKATHON,
      setState
    )
    return () => unsub()
  }, [teamId, uid])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])

  function updateState(next: HackathonState) {
    setState(next)
    saveTeamModule(teamId, 'student_hackathon', next, uid).catch(() => onToast('Could not sync checklist'))
  }

  const diffMs = Math.max(0, new Date(state.targetDate).getTime() - now)
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24)
  const mins = Math.floor((diffMs / (1000 * 60)) % 60)

  const peers = [
    { name: 'Sara Ahmed', uni: 'BUET', domain: 'AI / ML', goal: 'Hackathon & Research' },
    { name: 'Rafiul Islam', uni: 'NSU', domain: 'Frontend / UI', goal: 'SaaS MVP' },
    { name: 'Nadia Karim', uni: 'DU', domain: 'Backend / Cloud', goal: 'ICPC & Systems' },
  ].filter((p) => domainFilter === 'All' || p.domain.includes(domainFilter))

  return (
    <div className="pro-grid">
      <section className="panel-card">
        <div className="card-head">
          <h3>
            <Rocket size={16} /> Hackathon &amp; Submission Countdown
          </h3>
          <span className="pill">
            <Clock size={12} /> {days}d {hours}h {mins}m
          </span>
        </div>
        <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 10 }}>
          Submission Deadline:
          <input
            type="datetime-local"
            value={state.targetDate}
            onChange={(e) => updateState({ ...state, targetDate: e.target.value })}
            style={{ marginLeft: 8, fontSize: 12 }}
          />
        </label>
        <div className="pro-list">
          {state.checks.map((c) => (
            <button
              key={c.id}
              type="button"
              className="pro-row"
              style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
              onClick={() =>
                updateState({
                  ...state,
                  checks: state.checks.map((item) => (item.id === c.id ? { ...item, done: !item.done } : item)),
                })
              }
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {c.done ? <CheckSquare size={15} /> : <Square size={15} />}
                <span style={{ textDecoration: c.done ? 'line-through' : 'none' }}>{c.label}</span>
              </span>
              <span className="pill">{c.done ? 'Ready' : 'Pending'}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <div className="card-head">
          <h3>
            <GraduationCap size={16} /> University &amp; Domain Matching
          </h3>
          <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} style={{ fontSize: 12 }}>
            <option value="All">All Domains</option>
            <option value="AI">AI / ML</option>
            <option value="Frontend">Frontend / UI</option>
            <option value="Backend">Backend / Cloud</option>
          </select>
        </div>
        <div className="pro-list">
          {peers.map((p) => (
            <div key={p.name} className="pro-row">
              <div>
                <strong>{p.name}</strong>
                <small>
                  {p.uni} · {p.domain} · {p.goal}
                </small>
              </div>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onToast(`Invite sent to ${p.name}`)}
              >
                <Users size={13} /> Connect
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
