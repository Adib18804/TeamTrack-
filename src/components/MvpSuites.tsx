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

interface CapRow {
  id: string
  holder: string
  role: string
  equity: number
}

interface CitationItem {
  id: string
  identifier: string
  title: string
  authors: string
  year: string
  note: string
}

export function StartupExtraSuite({
  teamName,
  onToast,
}: {
  teamName: string
  onToast: (msg: string) => void
}) {
  const [capTable, setCapTable] = useState<CapRow[]>([
    { id: 'c1', holder: 'Founder 1 (CEO)', role: 'Common', equity: 55 },
    { id: 'c2', holder: 'Founder 2 (CTO)', role: 'Common', equity: 35 },
    { id: 'c3', holder: 'ESOP Pool', role: 'Options', equity: 10 },
  ])
  const [holder, setHolder] = useState('')
  const [equity, setEquity] = useState('5')
  const [cashBalance, setCashBalance] = useState(24000)
  const [monthlyBurn, setMonthlyBurn] = useState(2000)
  const [portalOpen, setPortalOpen] = useState(false)

  const runwayMonths = monthlyBurn > 0 ? (cashBalance / monthlyBurn).toFixed(1) : '∞'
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
              value={cashBalance}
              onChange={(e) => setCashBalance(Number(e.target.value) || 0)}
              style={{ display: 'block', marginTop: 4, width: 140 }}
            />
          </label>
          <label style={{ fontSize: 12 }}>
            Monthly Burn ($)
            <input
              type="number"
              value={monthlyBurn}
              onChange={(e) => setMonthlyBurn(Number(e.target.value) || 0)}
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
              setCapTable((prev) => [
                ...prev,
                { id: `c-${Date.now()}`, holder: holder.trim(), role: 'Stakeholder', equity: Number(equity) || 0 },
              ])
              setHolder('')
              onToast('Added to Cap-Table')
            }}
          >
            <Plus size={14} /> Add
          </button>
        </div>

        <div className="pro-list">
          {capTable.map((c) => (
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
              • Runway: {runwayMonths} months · Cash: ${cashBalance.toLocaleString()}
              <br />• Active Milestone: MVP Launch &amp; Beta Onboarding (On Track)
              <br />• Internal chats &amp; private files: Hidden (Read-Only)
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export function ResearchCitationSuite({ onToast }: { onToast: (msg: string) => void }) {
  const [doiInput, setDoiInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [citations, setCitations] = useState<CitationItem[]>([
    {
      id: 'cit-1',
      identifier: '10.1038/s41586-021-03819-2',
      title: 'Highly accurate protein structure prediction with AlphaFold',
      authors: 'Jumper et al.',
      year: '2021',
      note: 'Core architecture reference for our benchmark.',
    },
  ])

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
        setCitations((prev) => [
          { id: `cit-${Date.now()}`, identifier: cleanDoi, title, authors: firstAuthor, year, note: 'Added via DOI lookup' },
          ...prev,
        ])
        setDoiInput('')
        onToast('Paper metadata fetched')
      } else {
        setCitations((prev) => [
          { id: `cit-${Date.now()}`, identifier: id, title: `Paper (${id})`, authors: 'Team Entry', year: '2025', note: 'Saved locally' },
          ...prev,
        ])
        setDoiInput('')
        onToast('Saved citation entry')
      }
    } catch {
      onToast('Could not reach Crossref; saved locally')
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

export function StudentHackathonSuite({ onToast }: { onToast: (msg: string) => void }) {
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 3)
    return d.toISOString().slice(0, 16)
  })
  const [now, setNow] = useState(() => Date.now())
  const [checks, setChecks] = useState([
    { id: 'repo', label: 'GitHub Repo & README', done: true },
    { id: 'slides', label: 'Pitch Slides', done: false },
    { id: 'video', label: '2-Min Demo Video', done: false },
    { id: 'docs', label: 'Architecture Docs', done: true },
  ])
  const [domainFilter, setDomainFilter] = useState('All')

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])

  const diffMs = Math.max(0, new Date(targetDate).getTime() - now)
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
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            style={{ marginLeft: 8, fontSize: 12 }}
          />
        </label>
        <div className="pro-list">
          {checks.map((c) => (
            <button
              key={c.id}
              type="button"
              className="pro-row"
              style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
              onClick={() =>
                setChecks((prev) => prev.map((item) => (item.id === c.id ? { ...item, done: !item.done } : item)))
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
