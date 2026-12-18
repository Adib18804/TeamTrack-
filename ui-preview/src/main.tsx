import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, ArrowDownLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Circle, ClipboardList, Download, FileText, FolderKanban, GraduationCap, Layers3, LayoutDashboard, Menu, MessageSquare, Moon, Plus, Search, Sparkles, Sun, X } from 'lucide-react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { downloadPreviewBackup } from './lib/previewBackup'
import './style.css'

const ChatPage = lazy(() => import('./pages/ChatPage'))

type Page = 'Dashboard' | 'Projects' | 'Tasks' | 'Learning' | 'Research' | 'Resources' | 'Chat' | 'Activity'
type Item = { id: string; title: string; kind: Exclude<Page, 'Dashboard' | 'Activity'>; done: boolean; created: string; detail: string }
const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard }, { label: 'Projects', icon: FolderKanban },
  { label: 'Tasks', icon: ClipboardList }, { label: 'Learning', icon: GraduationCap },
  { label: 'Research', icon: BookOpen }, { label: 'Resources', icon: FileText },
  { label: 'Chat', icon: MessageSquare }, { label: 'Activity', icon: Activity },
] as const
const storageKey = 'teamtrack-workspace-preview-v1'
function readItems(): Item[] {
  try { const value = JSON.parse(localStorage.getItem(storageKey) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] }
}
export function Brand() {
  return <div className="brand"><span className="brand-mark"><svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M6 11.5 18 5l12 6.5L18 18 6 11.5Z" fill="white"/><path d="m6 17 12 6.5L30 17v5L18 29 6 22v-5Z" fill="#BBD1FF"/></svg></span><span>TeamTrack<span className="brand-dot">.</span></span></div>
}
export function HeroArt() {
  return <svg className="hero-art" viewBox="0 0 360 210" fill="none" aria-hidden="true">
    <defs><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#658EFF"/><stop offset="1" stopColor="#3159C7"/></linearGradient><pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#A9C4FF" opacity=".35"/></pattern></defs>
    <rect width="360" height="210" fill="url(#dots)"/><g transform="translate(58 22) rotate(-7 120 80)"><rect x="4" y="8" width="238" height="152" rx="15" fill="#122D75" opacity=".45"/><rect width="238" height="152" rx="15" fill="url(#panel)" stroke="#91ACFF" strokeWidth="1.5"/><rect x="15" y="17" width="42" height="7" rx="3.5" fill="#DCE8FF"/><circle cx="214" cy="20" r="5" fill="#BDD0FF"/><path d="M16 37h206" stroke="#A7BEFF" opacity=".5"/><rect x="16" y="50" width="86" height="85" rx="8" fill="#244AAA" opacity=".65"/><path d="m27 112 17-19 15 8 23-29 10 7" stroke="#C5DAFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><rect x="115" y="52" width="88" height="8" rx="4" fill="#DAE7FF"/><rect x="115" y="70" width="68" height="5" rx="2.5" fill="#A9C2FF"/><rect x="115" y="84" width="82" height="5" rx="2.5" fill="#A9C2FF"/><rect x="115" y="105" width="95" height="25" rx="6" fill="#80A0FF" opacity=".7"/></g>
    <g transform="translate(235 132) rotate(8)"><rect x="2" y="4" width="85" height="53" rx="10" fill="#17347B" opacity=".5"/><rect width="85" height="53" rx="10" fill="#E4EDFF"/><circle cx="17" cy="17" r="8" fill="#3968E8"/><path d="m13 17 3 3 5-6" stroke="white" strokeWidth="2" strokeLinecap="round"/><rect x="30" y="13" width="42" height="5" rx="2.5" fill="#6582C1"/><rect x="12" y="32" width="60" height="5" rx="2.5" fill="#B2C7F5"/></g>
  </svg>
}
export function App() {
  const [page, setPage] = useState<Page>('Dashboard')
  const [items, setItems] = useState<Item[]>(readItems)
  const [modal, setModal] = useState<'create' | 'search' | null>(null)
  const [kind, setKind] = useState<Item['kind']>('Tasks')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [query, setQuery] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [toast, setToast] = useState('')
  const [menu, setMenu] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('teamtrack-theme') === 'dark')
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(items)) } catch { window.setTimeout(() => setToast('Local storage is unavailable'), 0) } }, [items])
  useEffect(() => {
    const sync = (event: StorageEvent) => { if (event.key === storageKey) setItems(readItems()) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => { const timer = window.setTimeout(() => setSearchTerm(query.trim().toLowerCase()), 200); return () => window.clearTimeout(timer) }, [query])
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 3500); return () => window.clearTimeout(timer) }, [toast])
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('teamtrack-theme', dark ? 'dark' : 'light') }, [dark])
  useEffect(() => { const handler = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setQuery(''); setModal('search') } if (e.key === 'Escape') { setModal(null); setMenu(false) } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [])
  const tasks = items.filter(i => i.kind === 'Tasks')
  const projects = items.filter(i => i.kind === 'Projects')
  const recent = useMemo(() => items.slice().reverse().slice(0, 5), [items])
  function navigate(next: Page) { setPage(next); setMenu(false); setModal(null); window.scrollTo(0, 0) }
  function create(next: Item['kind'] = 'Tasks') { setKind(next); setTitle(''); setDetail(''); setModal('create') }
  function save(e: React.FormEvent) { e.preventDefault(); if (!title.trim()) return; setItems(old => [...old, { id: window.crypto.randomUUID(), title: title.trim(), detail: detail.trim(), kind, done: false, created: new Date().toISOString() }]); navigate(kind); setToast('Workspace item created') }
  function exportCsv() {
    const quote = (value: string) => '"' + value.replace(/"/g, '""') + '"'
    const csv = [['Title', 'Type', 'Details', 'Completed', 'Created'], ...items.map(i => [i.title, i.kind, i.detail, String(i.done), i.created])].map(row => row.map(quote).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'teamtrack-workspace.csv'; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setToast('CSV export prepared')
  }
  function toggle(id: string) { setItems(old => old.map(i => i.id === id ? { ...i, done: !i.done } : i)) }
  function row(i: Item) { return <div className="item-row" key={i.id}>{i.kind === 'Tasks' ? <button className={'check-btn ' + (i.done ? 'checked' : '')} onClick={() => toggle(i.id)} aria-label={i.done ? 'Mark incomplete' : 'Mark complete'}>{i.done && <Check size={14}/>}</button> : <span className="row-icon"><Layers3 size={17}/></span>}<div className="row-copy"><strong className={i.done ? 'done' : ''}>{i.title}</strong>{i.detail && <small>{i.detail}</small>}</div><span className="pill">{i.kind === 'Tasks' ? (i.done ? 'Completed' : 'Open') : i.kind}</span></div> }
  const stats = [
    { label: 'Projects', value: projects.length, icon: FolderKanban, color: 'blue' },
    { label: 'Open tasks', value: tasks.filter(i => !i.done).length, icon: ClipboardList, color: 'violet' },
    { label: 'Completed tasks', value: tasks.filter(i => i.done).length, icon: CheckCircle2, color: 'green' },
    { label: 'Learning items', value: items.filter(i => i.kind === 'Learning').length, icon: GraduationCap, color: 'amber' },
  ]
  const selectedItems = items.filter(i => i.kind === page)
  const results = searchTerm ? items.filter(i => (i.title + ' ' + i.kind).toLowerCase().includes(searchTerm)) : []
  return <div className="app-shell">
    {menu && <button className="scrim" aria-label="Close navigation" onClick={() => setMenu(false)}/>}
    <aside className={'sidebar ' + (menu ? 'is-open' : '')}>
      <Brand/><div className="workspace"><span className="workspace-icon"><Layers3 size={18}/></span><span><strong>Workspace</strong><small>Team workspace</small></span></div>
      <div className="nav-label">WORKSPACE</div><nav>{navigation.map(({label, icon: Icon}) => <button key={label} className={'nav-item ' + (page === label ? 'active' : '')} onClick={() => navigate(label)}><Icon size={19} strokeWidth={1.8}/><span>{label}</span>{page === label && <span className="active-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><span className="preview-dot"/> Local workspace preview</div>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumbs"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMenu(true)}><Menu size={21}/></button><span>Workspace</span><ChevronRight size={15}/><strong>{page}</strong></div><div className="top-actions"><button className="search-trigger" onClick={() => { setQuery(''); setModal('search') }}><Search size={17}/><span>Search workspace</span><kbd>⌘ K</kbd></button><button className="icon-button" aria-label="Toggle color theme" onClick={() => setDark(!dark)}>{dark ? <Sun size={19}/> : <Moon size={19}/>}</button></div></header>
    <main>
      {page === 'Dashboard' ? <>
        <div className="page-heading"><div><div className="eyebrow"><span/> WORKSPACE OVERVIEW</div><h1>Dashboard</h1><p>Track your team’s work in one place.</p></div><div className="heading-actions"><button className="outline" onClick={exportCsv}><Download size={16}/> CSV</button><button className="outline" onClick={() => window.print()}>Print / PDF</button><button className="outline" onClick={() => { try { downloadPreviewBackup(); setToast('Local backup prepared') } catch { setToast('Could not prepare the backup') } }}>Backup</button><button className="primary" onClick={() => create()}><Plus size={18}/> New task</button></div></div>
        <section className="hero"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={15}/> TEAMTRACK WORKSPACE</div><h2>Bring your work together.</h2><p>Plan projects, organize tasks, and keep your team moving.</p><button className="hero-button" onClick={() => navigate('Projects')}>Explore projects <ArrowRight size={16}/></button></div><HeroArt/></section>
        <div className="section-heading"><div><div className="eyebrow">AT A GLANCE</div><h2>Workspace summary</h2></div></div>
        <section className="stats">{stats.map(({label,value,icon: Icon,color}) => <div className="stat-card" key={label}><span className={'stat-icon ' + color}><Icon size={21}/></span><strong>{value}</strong><span>{label}</span></div>)}</section>
        <div className="lower-grid"><section className="panel"><div className="panel-head"><div><h2>Task list</h2><p>Your workspace tasks</p></div><button className="text-button" onClick={() => navigate('Tasks')}>View all <ArrowRight size={15}/></button></div>{tasks.length ? tasks.slice().reverse().slice(0,4).map(row) : <div className="empty"><span className="empty-icon"><ClipboardList size={23}/></span><strong>No tasks yet</strong><p>Create a task to start tracking work.</p><button className="outline" onClick={() => create('Tasks')}><Plus size={15}/> Add task</button></div>}</section>
        <section className="panel"><div className="panel-head"><div><h2>Projects</h2><p>Work in your workspace</p></div><button className="text-button" onClick={() => navigate('Projects')}>View all <ArrowRight size={15}/></button></div>{projects.length ? projects.slice().reverse().slice(0,4).map(row) : <div className="empty"><span className="empty-icon project-empty"><FolderKanban size={23}/></span><strong>No projects yet</strong><p>Add a project to organize your work.</p><button className="outline" onClick={() => create('Projects')}><Plus size={15}/> Add project</button></div>}</section></div>
      </> : page === 'Chat' ? <ErrorBoundary><Suspense fallback={<div className="loading-panel" role="status">Loading chat…</div>}><ChatPage notify={setToast}/></Suspense></ErrorBoundary> : <><div className="page-heading"><div><div className="eyebrow"><span/> WORKSPACE</div><h1>{page}</h1><p>{page === 'Activity' ? 'Recent changes in this local workspace.' : `Organize ${page.toLowerCase()} in your workspace.`}</p></div>{page !== 'Activity' && <button className="primary" onClick={() => create(page as Item['kind'])}><Plus size={18}/> {'Add ' + (page === 'Projects' ? 'project' : page === 'Tasks' ? 'task' : 'item')}</button>}</div>
      <section className="panel full-panel"><div className="panel-head"><div><h2>{page === 'Activity' ? 'Recent activity' : `All ${page.toLowerCase()}`}</h2><p>{page === 'Activity' ? 'Latest created items' : 'Local workspace items'}</p></div></div>{(page === 'Activity' ? recent : selectedItems.slice().reverse()).length ? (page === 'Activity' ? recent : selectedItems.slice().reverse()).map(row) : <div className="empty"><span className="empty-icon"><Circle size={23}/></span><strong>Nothing here yet</strong><p>{page === 'Activity' ? 'New workspace items will appear here.' : `Add your first item to ${page.toLowerCase()}.`}</p>{page !== 'Activity' && <button className="outline" onClick={() => create(page as Item['kind'])}><Plus size={15}/> Add item</button>}</div>}</section></>}
      <footer><span>TeamTrack workspace</span><span>Local preview</span></footer>
    </main></div>
    {toast && <div className="toast" role="status">{toast}</div>}
    {modal && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><section className="modal" role="dialog" aria-modal="true" aria-label={modal === 'create' ? 'Add workspace item' : 'Search workspace'} onMouseDown={e => e.stopPropagation()}><div className="modal-head"><h2>{modal === 'create' ? 'Add workspace item' : 'Search workspace'}</h2><button className="icon-button" aria-label="Close dialog" onClick={() => setModal(null)}><X size={19}/></button></div>
      {modal === 'create' ? <form onSubmit={save}><label>Type<select value={kind} onChange={e => setKind(e.target.value as Item['kind'])}>{navigation.filter(n => n.label !== 'Dashboard' && n.label !== 'Activity').map(n => <option key={n.label}>{n.label}</option>)}</select></label><label>Title<input autoFocus required value={title} onChange={e => setTitle(e.target.value)} placeholder="Enter a title"/></label><label>Details<textarea value={detail} onChange={e => setDetail(e.target.value)} placeholder="Add a description" rows={3}/></label><button className="primary" type="submit"><Plus size={17}/> Create item</button></form> : <><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by title or type"/>{results.map(i => <button className="search-result" key={i.id} onClick={() => navigate(i.kind)}><ArrowDownLeft size={16}/>{i.title}<small>{i.kind}</small></button>)}{query && !results.length && <p className="muted">No matching items.</p>}</>}
    </section></div>}
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><ErrorBoundary><App/></ErrorBoundary></React.StrictMode>)

