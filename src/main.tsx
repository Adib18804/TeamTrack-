import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { SuperAdminPanel, type AdminTab } from './components/SuperAdminPanel'
import { SupportReportModal } from './components/SupportReportModal'
import {
  appendAuditLog,
  loadSuperAdminState,
  saveSuperAdminState,
  subscribeSuperAdminState,
  type SuperAdminState,
} from './lib/superAdminStore'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  ArrowUp,
  Activity,
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  Compass,
  Download,
  FileText,
  FolderKanban,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LandingPage } from './components/LandingPage'
import { ProModeView } from './components/ProModeView'
import { ExploreAndClubView } from './components/ExploreAndClubView'
import { DecisionsLogCard, LeaderApprovalQueue, TaskThreadModal } from './components/CollaborationHub'
import { hasPermission, ROLE_META } from './lib/rbac'
import {
  DigestWidget,
  FocusRoomWidget,
  MeetingNotesWidget,
  WorkloadWidget,
} from './components/WorkspaceWidgets'
import { downloadPreviewBackup } from './lib/previewBackup'
import { auth, googleProvider, isFirebaseConfigured } from './lib/firebase'
import {
  createTeam,
  createWorkspaceItem,
  DEFAULT_TEAMS,
  deleteWorkspaceItem,
  saveUserProfile,
  subscribeItems,
  subscribeTeams,
  toggleWorkspaceItem,
  updateWorkspaceItem,
  type ItemKind,
  type Page,
  type Team,
  type TeamMode,
  type WorkspaceItem,
} from './lib/dataService'
import './style.css'

const ChatPage = lazy(() => import('./pages/ChatPage'))

const workspaceNav: { label: Page; slug: string; icon: React.ComponentType<{ size?: number | string }> }[] = [
  { label: 'Dashboard', slug: 'Dashboard', icon: LayoutDashboard },
  { label: 'Projects', slug: 'Projects', icon: FolderKanban },
  { label: 'Tasks', slug: 'Tasks', icon: ClipboardList },
  { label: 'Learning', slug: 'Learning', icon: GraduationCap },
  { label: 'Research', slug: 'Research', icon: BookOpen },
  { label: 'Resources', slug: 'Resources', icon: FileText },
  { label: 'ProSuite', slug: 'Pro Suite', icon: Layers3 },
  { label: 'Activity', slug: 'Activity', icon: Activity },
  { label: 'Explore', slug: 'Explore Clubs', icon: Compass },
]

function TeamTrackLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M6 11.5 18 5l12 6.5L18 18 6 11.5Z" fill="white" />
      <path d="m6 17 12 6.5L30 17v5L18 29 6 22v-5Z" fill="#BBD1FF" />
    </svg>
  )
}

const chatChannels = ['general', 'announcements', 'dev-chat']

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState<boolean>(() => !auth)
  const [enteredWorkspace, setEnteredWorkspace] = useState<boolean>(
    () => localStorage.getItem('teamtracks-entered-workspace') === 'true'
  )
  const [teams, setTeams] = useState<Team[]>(DEFAULT_TEAMS)
  const [activeTeamId, setActiveTeamId] = useState<string>(DEFAULT_TEAMS[0].id)
  const [page, setPage] = useState<Page>('Dashboard')
  const [threadItem, setThreadItem] = useState<WorkspaceItem | null>(null)
  const [activeChannel, setActiveChannel] = useState<string>('general')
  const [items, setItems] = useState<WorkspaceItem[]>([])
  const [modal, setModal] = useState<'create' | 'search' | 'team' | 'auth' | null>(null)
  const [showTeamMenu, setShowTeamMenu] = useState(false)
  const [adminTab, setAdminTab] = useState<AdminTab>('overview')
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin')
  const [authAccountType, setAuthAccountType] = useState<'personal' | 'club'>('personal')
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authUniversity, setAuthUniversity] = useState('')
  const DOMAIN_OPTIONS = [
  'AI',
  'Cybersecurity',
  'Frontend',
  'Backend',
  'Full Stack',
  'Business',
  'Business Analysis',
  'Data Science',
] as const
  const [authGoal, setAuthGoal] = useState('')
  const [authDomains, setAuthDomains] = useState<string[]>(['AI'])

  function toggleDomain(domain: string) {
    setAuthDomains((prev) => {
      if (prev.includes(domain)) return prev.filter((d) => d !== domain)
      if (prev.length >= 5) {
        setToast('You can select up to 5 domains')
        return prev
      }
      return [...prev, domain]
    })
  }
  const [authError, setAuthError] = useState('')
  const [kind, setKind] = useState<ItemKind>('Tasks')
  const [title, setTitle] = useState('')
  const [detail, setDetail] = useState('')
  const [teamNameDraft, setTeamNameDraft] = useState('')
  const [teamModeDraft, setTeamModeDraft] = useState<TeamMode>('student')
  const [query, setQuery] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [toast, setToast] = useState('')
  const [menu, setMenu] = useState(false)
  const [showMembers, setShowMembers] = useState(false)
  const [showSupportModal, setShowSupportModal] = useState(false)
  const [superAdminState, setSuperAdminState] = useState<SuperAdminState>(() =>
    loadSuperAdminState()
  )
  const updateSuperAdminState = (next: SuperAdminState) => {
    setSuperAdminState(next)
    saveSuperAdminState(next)
  }
  useEffect(() => {
    const unsub = subscribeSuperAdminState((remote) => {
      setSuperAdminState(remote)
    })
    return () => unsub()
  }, [user?.uid])
  const [showOnboarding, setShowOnboarding] = useState(
    () => localStorage.getItem('teamtracks-onboarding-dismissed') !== 'true'
  )
  const THEMES = ['crystal-dark', 'midnight-indigo', 'pure-light', 'soft-ice'] as const
  type ThemeId = (typeof THEMES)[number]
  const THEME_LABELS: Record<ThemeId, string> = {
    'crystal-dark': 'Crystal Black',
    'midnight-indigo': 'Midnight Indigo',
    'pure-light': 'Clean White',
    'soft-ice': 'Soft Ice',
  }
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('teamtrack-theme')
    if (saved === 'light') return 'pure-light'
    if (saved === 'dark') return 'crystal-dark'
    return THEMES.includes(saved as ThemeId) ? (saved as ThemeId) : 'crystal-dark'
  })
  const isDarkTheme = theme === 'crystal-dark' || theme === 'midnight-indigo'

  const adminEmail = String(import.meta.env.VITE_DEMO_ADMIN_EMAIL ?? '').trim().toLowerCase()
  const isSuperAdmin = (!isFirebaseConfigured && !user) || (Boolean(user) && Boolean(adminEmail) && user?.email?.toLowerCase() === adminEmail)
  const activeTeam = useMemo(
    () => teams.find((t) => t.id === activeTeamId) || teams[0] || DEFAULT_TEAMS[0],
    [teams, activeTeamId]
  )

  useEffect(() => {
    localStorage.setItem('teamtracks-entered-workspace', String(enteredWorkspace))
  }, [enteredWorkspace])

  useEffect(() => {
    if (!auth) {
      setAuthReady(true)
      return
    }
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      if (u) {
        setEnteredWorkspace(true)
        if (Boolean(adminEmail) && u.email?.toLowerCase() === adminEmail) {
          setPage('Admin')
        }
      } else {
        setEnteredWorkspace(false)
      }
      setAuthReady(true)
    })
  }, [adminEmail])

  useEffect(() => {
    const unsub = subscribeTeams(user?.uid ?? null, (next) => {
      setTeams(next)
      if (!next.some((t) => t.id === activeTeamId) && next[0]) {
        setActiveTeamId(next[0].id)
      }
    })
    return () => unsub()
  }, [user?.uid, activeTeamId])

  useEffect(() => {
    const unsub = subscribeItems(activeTeam.id, user?.uid ?? null, setItems)
    return () => unsub()
  }, [activeTeam.id, user?.uid])

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(query.trim().toLowerCase()), 180)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.classList.toggle('dark', isDarkTheme)
    localStorage.setItem('teamtrack-theme', theme)
  }, [theme, isDarkTheme])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuery('')
        setModal('search')
      }
      if (e.key === 'Escape') {
        setModal(null)
        setMenu(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const tasks = items.filter((i) => i.kind === 'Tasks')
  const projects = items.filter((i) => i.kind === 'Projects')
  const recent = useMemo(() => items.slice().reverse().slice(0, 8), [items])

  function navigate(next: Page) {
    setPage(next)
    setMenu(false)
    setModal(null)
  }

  function openChannel(ch: string) {
    setActiveChannel(ch)
    setPage('Chat')
    setMenu(false)
  }

  function openCreate(next: ItemKind = 'Tasks') {
    setKind(next)
    setTitle('')
    setDetail('')
    setModal('create')
  }

  async function saveItem(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    try {
      const created = await createWorkspaceItem(
        {
          teamId: activeTeam.id,
          title: title.trim(),
          detail: detail.trim(),
          kind,
          done: false,
          author: user?.displayName || 'Guest',
        },
        user?.uid ?? null
      )
      if (!user?.uid) {
        setItems((old) => [...old, created])
      }
      navigate(kind)
      setToast('Workspace item created')
    } catch {
      setToast('Could not save item')
    }
  }

  async function saveTeam(e: React.FormEvent) {
    e.preventDefault()
    if (!teamNameDraft.trim()) return
    try {
      const created = await createTeam(teamNameDraft, user?.uid ?? null, teamModeDraft)
      if (!user?.uid) {
        setTeams((old) => [...old, created])
      }
      setActiveTeamId(created.id)
      setTeamNameDraft('')
      setModal(null)
      setToast(`Switched to ${created.name}`)
    } catch {
      setToast('Could not create team')
    }
  }

  async function handleToggle(item: WorkspaceItem) {
    const nextDone = !item.done
    if (!user?.uid) {
      setItems((old) => old.map((i) => (i.id === item.id ? { ...i, done: nextDone } : i)))
    }
    await toggleWorkspaceItem(item.id, nextDone, user?.uid ?? null)
  }

  async function handleDelete(id: string) {
    if (!hasPermission(activeTeam.role, 'delete_item')) {
      setToast(
        activeTeam.role === 'co-leader'
          ? 'Co-Leaders need Leader approval to delete items'
          : 'Only Team Leaders can delete items',
      )
      return
    }
    if (!user?.uid) {
      setItems((old) => old.filter((i) => i.id !== id))
    }
    await deleteWorkspaceItem(id, user?.uid ?? null)
    setToast('Item removed')
  }

  async function handleUpvote(item: WorkspaceItem) {
    const nextVotes = (item.votes || 0) + 1
    if (!user?.uid) {
      setItems((old) => old.map((i) => (i.id === item.id ? { ...i, votes: nextVotes } : i)))
    }
    await updateWorkspaceItem(item.id, { votes: nextVotes }, user?.uid ?? null)
  }

  async function handleProgress(item: WorkspaceItem, progress: number) {
    if (!user?.uid) {
      setItems((old) => old.map((i) => (i.id === item.id ? { ...i, progress } : i)))
    }
    await updateWorkspaceItem(item.id, { progress }, user?.uid ?? null)
  }

  async function createQuickTask(taskTitle: string) {
    const created = await createWorkspaceItem(
      {
        teamId: activeTeam.id,
        title: taskTitle,
        detail: 'Created from Meeting Notes',
        kind: 'Tasks',
        done: false,
        author: user?.displayName || 'Guest',
        assignee: user?.displayName || 'Guest',
      },
      user?.uid ?? null
    )
    if (!user?.uid) setItems((old) => [...old, created])
    setToast('Action item added to Tasks')
  }

  async function handleGoogleAuth() {
    if (!auth || !googleProvider) {
      setAuthError('Cloud sign-in is not configured for this environment.')
      return
    }
    setAuthError('')
    try {
      await signInWithPopup(auth, googleProvider)
      setModal(null)
      setToast('Signed in with Google')
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider)
        return
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not authorized for Google Sign-In. Please contact the platform administrator to whitelist this domain.'
        )
        return
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in popup was closed before completing.')
        return
      }
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed')
    }
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault()
    if (!auth) {
      setAuthError('Cloud authentication is not configured for this environment.')
      return
    }
    setAuthError('')
    try {
      if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPassword)
        if (authName.trim()) {
          await updateProfile(cred.user, { displayName: authName.trim() })
        }
        await saveUserProfile({
          uid: cred.user.uid,
          name: authName.trim(),
          email: authEmail.trim(),
          university: authUniversity.trim(),
          interestedDomain: authDomains.join(', ') || 'AI',
          futureGoal: authGoal.trim(),
        })
        setToast('Account created & profile saved')
      } else {
        await signInWithEmailAndPassword(auth, authEmail.trim(), authPassword)
        setToast('Signed in')
      }
      setAuthPassword('')
      setModal(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed'
      if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
        setAuthError('Invalid email or password. Please check your credentials and try again.')
      } else if (msg.includes('auth/email-already-in-use')) {
        setAuthError('An account with this email already exists. Please switch to Sign In.')
      } else if (msg.includes('auth/weak-password')) {
        setAuthError('Password should be at least 6 characters.')
      } else {
        setAuthError(msg)
      }
    }
  }

  async function handleSignOut() {
    if (!auth) return
    await signOut(auth)
    setEnteredWorkspace(false)
    localStorage.removeItem('teamtracks-entered-workspace')
    setToast('Signed out')
  }

  function exportCsv() {
    const quote = (value: string) => '"' + value.replace(/"/g, '""') + '"'
    const csv = [
      ['Title', 'Type', 'Details', 'Completed', 'Created'],
      ...items.map((i) => [i.title, i.kind, i.detail, String(i.done), i.created]),
    ]
      .map((row) => row.map(quote).join(','))
      .join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${activeTeam.id}-workspace.csv`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast('CSV export prepared')
  }

  function renderRow(i: WorkspaceItem) {
    return (
      <div className="item-row" key={i.id}>
        {i.kind === 'Tasks' ? (
          <button
            className={'check-btn ' + (i.done ? 'checked' : '')}
            onClick={() => handleToggle(i)}
            aria-label={i.done ? 'Mark incomplete' : 'Mark complete'}
          >
            {i.done && <Check size={14} />}
          </button>
        ) : (
          <span className="row-icon">
            <Layers3 size={17} />
          </span>
        )}
        <div className="row-copy">
          <strong className={i.done ? 'done' : ''}>{i.title}</strong>
          {i.detail && <small>{i.detail}</small>}
          {i.kind === 'Learning' && (
            <div className="roadmap-progress">
              <input
                type="range"
                min={0}
                max={100}
                value={i.progress ?? 0}
                onChange={(e) => handleProgress(i, Number(e.target.value))}
                aria-label="Roadmap progress"
              />
              <small>{i.progress ?? 0}%</small>
            </div>
          )}
        </div>
        <button
          type="button"
          className="outline"
          style={{ padding: '4px 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          onClick={() => setThreadItem(i)}
          title="Open task-linked thread"
        >
          <MessageSquare size={12} /> Thread
        </button>
        {(i.kind === 'Resources' || i.kind === 'Research') && (
          <button
            type="button"
            className="upvote-btn"
            onClick={() => handleUpvote(i)}
            title="Upvote"
          >
            <ArrowUp size={13} /> {i.votes ?? 0}
          </button>
        )}
        <span className="pill">{i.kind === 'Tasks' ? (i.done ? 'Completed' : 'Open') : i.kind}</span>
        <button
          className="icon-button row-delete"
          aria-label="Delete item"
          onClick={() => handleDelete(i.id)}
        >
          <Trash2 size={15} />
        </button>
      </div>
    )
  }

  const stats = [
    { label: 'Projects', value: projects.length, icon: FolderKanban, color: 'blue' },
    { label: 'Open tasks', value: tasks.filter((i) => !i.done).length, icon: ClipboardList, color: 'violet' },
    { label: 'Completed', value: tasks.filter((i) => i.done).length, icon: CheckCircle2, color: 'green' },
    { label: 'Learning', value: items.filter((i) => i.kind === 'Learning').length, icon: GraduationCap, color: 'amber' },
  ]

  const selectedItems = items.filter((i) => i.kind === page)
  const results = searchTerm
    ? items.filter((i) => (i.title + ' ' + i.kind + ' ' + i.detail).toLowerCase().includes(searchTerm))
    : []

  const userName = user?.displayName || 'Guest User'

  if (!authReady) {
    return (
      <div
        className="loading-panel"
        role="status"
        style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}
      >
        Loading TeamTracks…
      </div>
    )
  }

  if (!user && !enteredWorkspace) {
    return (
      <>
        <LandingPage
          logo={<TeamTrackLogo size={22} />}
          onSignIn={() => {
            setAuthMode('signin')
            setAuthError('')
            setModal('auth')
          }}
          onRegister={() => {
            setAuthMode('register')
            setAuthError('')
            setModal('auth')
          }}
          onEnterDemo={() => setEnteredWorkspace(true)}
        />
        {modal === 'auth' && (
          <div className="modal-backdrop" onMouseDown={() => setModal(null)}>
            <section
              className="modal"
              role="dialog"
              aria-modal="true"
              aria-label="Authentication"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="modal-head">
                <h2>{authMode === 'signin' ? 'Sign in to TeamTrack' : 'Create your TeamTrack account'}</h2>
                <button className="icon-button" aria-label="Close dialog" onClick={() => setModal(null)}>
                  <X size={19} />
                </button>
              </div>
              <div className="auth-modal-body">
                <div className="auth-tabs">
                  <button
                    type="button"
                    className={'auth-tab ' + (authMode === 'signin' ? 'active' : '')}
                    onClick={() => {
                      setAuthMode('signin')
                      setAuthError('')
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className={'auth-tab ' + (authMode === 'register' ? 'active' : '')}
                    onClick={() => {
                      setAuthMode('register')
                      setAuthError('')
                    }}
                  >
                    Register
                  </button>
                </div>
                <form onSubmit={handleEmailAuth}>
                  {authMode === 'register' && (
                    <>
                      <div className="domain-picker-group">
                        <div className="domain-picker-label">
                          <span>Account Type</span>
                          <small>{authAccountType === 'club' ? 'Official Club Profile' : 'Personal / Student'}</small>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <button
                            type="button"
                            className={authAccountType === 'personal' ? 'primary' : 'outline'}
                            onClick={() => setAuthAccountType('personal')}
                          >
                            Student / Personal
                          </button>
                          <button
                            type="button"
                            className={authAccountType === 'club' ? 'primary' : 'outline'}
                            onClick={() => setAuthAccountType('club')}
                          >
                            University Club
                          </button>
                        </div>
                      </div>
                      <label>
                        {authAccountType === 'club' ? 'Club Name' : 'Full name'}
                        <input
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          placeholder={authAccountType === 'club' ? 'e.g. DIU Computer & Programming Club' : 'e.g. Adib Rahman'}
                        />
                      </label>
                      <label>
                        University / Institution
                        <input
                          required
                          value={authUniversity}
                          onChange={(e) => setAuthUniversity(e.target.value)}
                          placeholder="e.g. DIU, BUET, NSU, DU"
                        />
                      </label>
                      <div className="domain-picker-group">
                        <div className="domain-picker-label">
                          <span>Interested Domain</span>
                          <small>Select up to 5 ({authDomains.length}/5)</small>
                        </div>
                        <div className="domain-chips">
                          {DOMAIN_OPTIONS.map((dom) => {
                            const active = authDomains.includes(dom)
                            return (
                              <button
                                key={dom}
                                type="button"
                                className={'domain-chip ' + (active ? 'active' : '')}
                                onClick={() => toggleDomain(dom)}
                              >
                                {dom}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <label>
                        Future Goal
                        <input
                          required
                          value={authGoal}
                          onChange={(e) => setAuthGoal(e.target.value)}
                          placeholder="e.g. Software Engineer / AI Researcher"
                        />
                      </label>
                    </>
                  )}
                  <label>
                    Email
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                  </label>
                  {authError && <p className="auth-error">{authError}</p>}
                  <button className="primary" type="submit">
                    {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>
                <div className="auth-divider">
                  <span>or</span>
                </div>
                <button type="button" className="outline google-btn" onClick={handleGoogleAuth}>
                  Continue with Google
                </button>
              </div>
            </section>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="app-shell">
      {menu && <button className="scrim" aria-label="Close navigation" onClick={() => setMenu(false)} />}

      {/* 1. Single Clean Workspace Sidebar (Non-Discord) */}
      <aside className={'channel-sidebar ' + (menu ? 'is-open' : '')}>
        {isSuperAdmin && user ? (
          <div className="team-switcher-wrap">
            <div className="team-switcher-btn" style={{ cursor: 'default' }}>
              <div className="team-switcher-left">
                <div className="team-dot" style={{ background: 'var(--accent)' }}>
                  <Shield size={15} />
                </div>
                <div className="team-switcher-meta">
                  <strong>TeamTracks</strong>
                  <small>System Governance</small>
                </div>
              </div>
              <span className="sync-badge live">Admin</span>
            </div>
          </div>
        ) : (
          <div className="team-switcher-wrap">
            <button
              type="button"
              className="team-switcher-btn"
              onClick={() => setShowTeamMenu((v) => !v)}
              aria-expanded={showTeamMenu}
            >
              <div className="team-switcher-left">
                <div className="team-dot" style={{ background: activeTeam.color }}>
                  {activeTeam.initials}
                </div>
                <div className="team-switcher-meta">
                  <strong>{activeTeam.name}</strong>
                  <small>{ROLE_META[activeTeam.role].label}</small>
                </div>
              </div>
              <ChevronDown size={16} />
            </button>

            {showTeamMenu && (
              <div className="team-switcher-menu">
                {teams.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={'team-switcher-item ' + (t.id === activeTeam.id ? 'active' : '')}
                    onClick={() => {
                      setActiveTeamId(t.id)
                      setShowTeamMenu(false)
                      setMenu(false)
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="team-dot"
                        style={{ background: t.color, width: 22, height: 22, fontSize: 10 }}
                      >
                        {t.initials}
                      </span>
                      <span>{t.name}</span>
                    </span>
                    <small className="muted">{ROLE_META[t.role].label}</small>
                  </button>
                ))}
                <button
                  type="button"
                  className="team-switcher-item"
                  style={{ borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 8, color: 'var(--accent)' }}
                  onClick={() => {
                    setShowTeamMenu(false)
                    setModal('team')
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Plus size={15} /> Create / Join Workspace
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        <div className="channel-scroll">
          {!(isSuperAdmin && user) && (
            <>
              <div className="nav-label">WORKSPACE</div>
              <nav>
                {workspaceNav.map(({ label, slug, icon: Icon }) => (
                  <button
                    key={label}
                    className={'channel-item ' + (page === label ? 'active' : '')}
                    onClick={() => navigate(label)}
                  >
                    <Icon size={17} />
                    <span>{slug}</span>
                  </button>
                ))}
              </nav>

              <div className="nav-label">DISCUSSIONS</div>
              <nav>
                {chatChannels.map((ch) => (
                  <button
                    key={ch}
                    className={'channel-item ' + (page === 'Chat' && activeChannel === ch ? 'active' : '')}
                    onClick={() => openChannel(ch)}
                  >
                    <MessageSquare size={17} />
                    <span>{ch}</span>
                  </button>
                ))}
              </nav>
            </>
          )}

          {isSuperAdmin && user ? (
            <>
              <div className="nav-label">GOVERNANCE</div>
              <nav>
                {(
                  [
                    ['overview', 'Overview & Health', Activity],
                    ['clubs', 'Club Management', Shield],
                    ['teams', 'Teams', Users],
                    ['users', 'Users', Users],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    className={'channel-item ' + (page === 'Admin' && adminTab === key ? 'active' : '')}
                    onClick={() => {
                      setAdminTab(key)
                      navigate('Admin')
                    }}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>

              <div className="nav-label">MODERATION & SUPPORT</div>
              <nav>
                {(
                  [
                    ['reports', 'Reports & Support', AlertCircle],
                    ['channels', 'Channels & Feed', MessageSquare],
                    ['logs', 'Audit Logs', FileText],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    className={'channel-item ' + (page === 'Admin' && adminTab === key ? 'active' : '')}
                    onClick={() => {
                      setAdminTab(key)
                      navigate('Admin')
                    }}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>

              <div className="nav-label">OPERATIONS & BUSINESS</div>
              <nav>
                {(
                  [
                    ['billing', 'Billing & Revenue', Layers3],
                    ['operations', 'Ops & Security', Shield],
                    ['compliance', 'Compliance & Growth', Compass],
                    ['controls', 'Controls & Flags', Shield],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    className={'channel-item ' + (page === 'Admin' && adminTab === key ? 'active' : '')}
                    onClick={() => {
                      setAdminTab(key)
                      navigate('Admin')
                    }}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
            </>
          ) : (
            <div className="nav-label">SYSTEM</div>
          )}
          {!(isSuperAdmin && user) && (
          <nav>
            {isSuperAdmin && (
              <button
                className={'channel-item ' + (page === 'Admin' ? 'active' : '')}
                onClick={() => navigate('Admin')}
              >
                <Shield size={17} />
                <span>System Admin</span>
              </button>
            )}
            <button
              className="channel-item"
              onClick={() => setShowSupportModal(true)}
            >
              <AlertCircle size={17} />
              <span>Report / Support</span>
            </button>
          </nav>
          )}
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMenu(true)}
            >
              <Menu size={20} />
            </button>
            <MessageSquare size={18} className="muted-icon" />
            <strong>{page === 'Chat' ? activeChannel : page}</strong>
            {!(isSuperAdmin && user) && (
              <>
                <span className="topbar-divider" />
                <small className="topbar-sub">{activeTeam.name}</small>
              </>
            )}
          </div>
          <div className="top-actions">
            {!user && (
              <button
                type="button"
                className="outline"
                onClick={() => setEnteredWorkspace(false)}
              >
                Landing
              </button>
            )}
            <button
              className="search-trigger"
              onClick={() => {
                setQuery('')
                setModal('search')
              }}
            >
              <Search size={15} />
              <span>Search</span>
              <kbd>⌘K</kbd>
            </button>
            <button
              className="icon-button notif-btn"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => setToast('All notifications are up to date')}
            >
              <Bell size={18} />
              <span className="notif-dot" />
            </button>
            <div className="top-profile-wrap">
              <button
                type="button"
                className="top-profile-btn"
                onClick={() => setShowProfileMenu((v) => !v)}
              >
                <span className="user-avatar-sm" style={{ width: 24, height: 24, fontSize: 10 }}>
                  {userName.slice(0, 2).toUpperCase()}
                </span>
                <span>{userName.split(' ')[0]}</span>
                <ChevronDown size={13} />
              </button>
              {showProfileMenu && (
                <div className="top-profile-menu">
                  <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                    <strong style={{ display: 'block', fontSize: 13 }}>{userName}</strong>
                    <small className="muted" style={{ fontSize: 11 }}>
                      {isSuperAdmin && user ? 'System Admin' : user ? 'Online · Synced' : 'Guest · Local'}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="team-switcher-item"
                    onClick={() => {
                      setShowProfileMenu(false)
                      if (user) {
                        void handleSignOut()
                      } else {
                        setAuthError('')
                        setModal('auth')
                      }
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {user ? <LogOut size={15} /> : <LogIn size={15} />}
                      {user ? 'Sign Out' : 'Sign In / Register'}
                    </span>
                  </button>
                </div>
              )}
            </div>
            <button
              className="icon-button"
              aria-label="Toggle member list"
              title="Toggle member list"
              onClick={() => setShowMembers(!showMembers)}
            >
              <Users size={18} />
            </button>
            <button
              className="icon-button"
              aria-label={`Switch theme (${THEME_LABELS[theme]})`}
              title={`Theme: ${THEME_LABELS[theme]} (click to switch)`}
              onClick={() => {
                const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]
                setTheme(next)
              }}
            >
              {isDarkTheme ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <div className="workspace-body">
          <main>
            {superAdminState.announcement.active && superAdminState.announcement.message && (
              <div className={`sa-global-banner ${superAdminState.announcement.type}`} role="status">
                <span>
                  <strong>
                    {superAdminState.announcement.type === 'maintenance'
                      ? 'Maintenance Notice: '
                      : superAdminState.announcement.type === 'warning'
                        ? 'System Alert: '
                        : 'Announcement: '}
                  </strong>
                  {superAdminState.announcement.message}
                </span>
              </div>
            )}
            {page === 'Dashboard' ? (
              <>
                {showOnboarding && (
                  <div className="onboarding-banner animate-fade-up">
                    <div className="onboarding-header">
                      <div>
                        <strong>Welcome to TeamTracks! Quick Start Guide</strong>
                        <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                          Everything you need to run student, startup, or research teams in one place.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="outline"
                        onClick={() => {
                          setShowOnboarding(false)
                          localStorage.setItem('teamtracks-onboarding-dismissed', 'true')
                        }}
                      >
                        Dismiss
                      </button>
                    </div>
                    <div className="onboarding-steps">
                      <div className="onboarding-step">
                        <strong>1. Create or Switch Teams</strong>
                        <span className="muted">Use the left rail (+) to launch a Student (Free), Startup Pro, or Research Pro team.</span>
                      </div>
                      <div className="onboarding-step">
                        <strong>2. Track Tasks &amp; Projects</strong>
                        <span className="muted">Press ⌘K anytime or click + New task to organize milestones and workload.</span>
                      </div>
                      <div className="onboarding-step">
                        <strong>3. Focus &amp; Collaborate</strong>
                        <span className="muted">Use #channels for real-time chat, Focus Room for 25m sprints, and Pro Suite for Startup/Research tools.</span>
                      </div>
                    </div>
                  </div>
                )}
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> {activeTeam.name.toUpperCase()}
                    </div>
                    <h1>Dashboard</h1>
                    <p>Track your team’s projects, tasks, and conversations in one place.</p>
                  </div>
                  <div className="heading-actions">
                    <button className="outline" onClick={exportCsv}>
                      <Download size={15} /> CSV
                    </button>
                    <button
                      className="outline"
                      onClick={() => {
                        try {
                          downloadPreviewBackup()
                          setToast('Backup prepared')
                        } catch {
                          setToast('Could not prepare backup')
                        }
                      }}
                    >
                      Backup
                    </button>
                    <button className="primary" onClick={() => openCreate('Tasks')}>
                      <Plus size={17} /> New task
                    </button>
                  </div>
                </div>

                <section className="stats">
                  {stats.map(({ label, value, icon: Icon, color }) => (
                    <div className="stat-card" key={label}>
                      <span className={'stat-icon ' + color}>
                        <Icon size={20} />
                      </span>
                      <strong>{value}</strong>
                      <span>{label}</span>
                    </div>
                  ))}
                </section>

                <div className="lower-grid">
                  <section className="panel">
                    <div className="panel-head">
                      <div>
                        <h2>Task list</h2>
                        <p>Active tasks in {activeTeam.name}</p>
                      </div>
                      <button className="text-button" onClick={() => navigate('Tasks')}>
                        View all <ArrowRight size={15} />
                      </button>
                    </div>
                    {tasks.length ? (
                      tasks.slice().reverse().slice(0, 5).map(renderRow)
                    ) : (
                      <div className="empty">
                        <span className="empty-icon">
                          <ClipboardList size={22} />
                        </span>
                        <strong>No tasks yet</strong>
                        <p>Create a task to start tracking work.</p>
                        <button className="outline" onClick={() => openCreate('Tasks')}>
                          <Plus size={15} /> Add task
                        </button>
                      </div>
                    )}
                  </section>

                  <section className="panel">
                    <div className="panel-head">
                      <div>
                        <h2>Projects</h2>
                        <p>Initiatives in {activeTeam.name}</p>
                      </div>
                      <button className="text-button" onClick={() => navigate('Projects')}>
                        View all <ArrowRight size={15} />
                      </button>
                    </div>
                    {projects.length ? (
                      projects.slice().reverse().slice(0, 5).map(renderRow)
                    ) : (
                      <div className="empty">
                        <span className="empty-icon project-empty">
                          <FolderKanban size={22} />
                        </span>
                        <strong>No projects yet</strong>
                        <p>Add a project to organize your work.</p>
                        <button className="outline" onClick={() => openCreate('Projects')}>
                          <Plus size={15} /> Add project
                        </button>
                      </div>
                    )}
                  </section>
                </div>
                <div className="lower-grid">
                  <FocusRoomWidget />
                  <MeetingNotesWidget onCreateTask={createQuickTask} />
                  <WorkloadWidget items={items} />
                  <DigestWidget items={items} />
                </div>
              </>
            ) : page === 'Admin' ? (
              <>
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> SYSTEM ADMIN
                    </div>
                    <h1>Platform Administration</h1>
                    <p>
                      Full system governance, moderation, feature flags, and immutable audit logs.
                      Private team chats, files, and resources remain strictly isolated.
                    </p>
                  </div>
                </div>
                <SuperAdminPanel
                  adminEmail={user?.email || adminEmail || 'System Admin'}
                  activeTab={adminTab}
                  onTabChange={setAdminTab}
                  teams={teams.map((t) => ({
                    id: t.id,
                    name: t.name,
                    mode: t.mode,
                    channels: chatChannels,
                    projectsCount: items.filter((i) => String(i.kind).toLowerCase() === 'project').length,
                    tasksCount: items.filter((i) => String(i.kind).toLowerCase() === 'task').length,
                    members: superAdminState.users.map((u) => ({
                      id: u.id,
                      name: u.name,
                      email: u.email,
                      role: u.id === 'u-1' ? 'Leader' : 'Member',
                    })),
                  }))}
                  state={superAdminState}
                  onUpdateState={updateSuperAdminState}
                  onDeleteTeam={(teamId) => {
                    setTeams((prev) => prev.filter((t) => t.id !== teamId))
                    if (activeTeamId === teamId && teams[0]) {
                      setActiveTeamId(teams[0].id)
                    }
                  }}
                  onRemoveMemberFromTeam={(_teamId, memberEmailOrName) => {
                    setToast(`Removed ${memberEmailOrName} from team.`)
                  }}
                  onToast={(msg) => setToast(msg)}
                />
              </>
            ) : page === 'Chat' ? (
              <ErrorBoundary>
                <Suspense fallback={<div className="loading-panel" role="status">Loading chat…</div>}>
                  <ChatPage
                    teamId={activeTeam.id}
                    teamName={activeTeam.name}
                    channel={activeChannel}
                    userName={userName}
                    uid={user?.uid ?? null}
                    notify={setToast}
                  />
                </Suspense>
              </ErrorBoundary>
            ) : page === 'ProSuite' ? (
              <ProModeView team={activeTeam} uid={user?.uid ?? null} onToast={setToast} />
            ) : page === 'Explore' ? (
              <ExploreAndClubView userName={userName} onNotify={setToast} />
            ) : (
              <>
                <div className="page-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> {activeTeam.name.toUpperCase()}
                    </div>
                    <h1>{page}</h1>
                    <p>
                      {page === 'Activity'
                        ? 'Recent updates in this team workspace.'
                        : `Organize ${page.toLowerCase()} in ${activeTeam.name}.`}
                    </p>
                  </div>
                  {page !== 'Activity' && (
                    <button className="primary" onClick={() => openCreate(page as ItemKind)}>
                      <Plus size={17} /> Add {page === 'Projects' ? 'project' : page === 'Tasks' ? 'task' : 'item'}
                    </button>
                  )}
                </div>
                <section className="panel full-panel">
                  <div className="panel-head">
                    <div>
                      <h2>{page === 'Activity' ? 'Recent activity' : `All ${page.toLowerCase()}`}</h2>
                      <p>{page === 'Activity' ? 'Latest created items' : 'Team workspace items'}</p>
                    </div>
                  </div>
                  {(page === 'Activity' ? recent : selectedItems.slice().reverse()).length ? (
                    (page === 'Activity' ? recent : selectedItems.slice().reverse()).map(renderRow)
                  ) : (
                    <div className="empty">
                      <span className="empty-icon">
                        <Circle size={22} />
                      </span>
                      <strong>Nothing here yet</strong>
                      <p>
                        {page === 'Activity'
                          ? 'New workspace items will appear here.'
                          : `Add your first item to ${page.toLowerCase()}.`}
                      </p>
                      {page !== 'Activity' && (
                        <button className="outline" onClick={() => openCreate(page as ItemKind)}>
                          <Plus size={15} /> Add item
                        </button>
                      )}
                    </div>
                  )}
                </section>
                {page === 'Activity' && (
                  <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
                    <DecisionsLogCard teamId={activeTeam.id} uid={user?.uid ?? null} />
                    <LeaderApprovalQueue team={activeTeam} userName={user?.displayName || 'Guest'} uid={user?.uid ?? null} notify={setToast} />
                  </div>
                )}
              </>
            )}
          </main>

          {/* 4. Optional Right Member Panel */}
          {showMembers && (
            <aside className="member-panel" aria-label="Team members">
              <div className="nav-label">LEADERSHIP</div>
              <div className="member-row">
                <div className="user-avatar-sm online">{userName.slice(0, 2).toUpperCase()}</div>
                <div>
                  <strong>{userName}</strong>
                  <small>{ROLE_META[activeTeam.role].label}</small>
                </div>
              </div>
              <div className="nav-label">TEAM MEMBERS — 2</div>
              <div className="member-row">
                <div className="user-avatar-sm online">AR</div>
                <div>
                  <strong>Alex Rivera</strong>
                  <small>Co-Leader</small>
                </div>
              </div>
              <div className="member-row">
                <div className="user-avatar-sm">MK</div>
                <div>
                  <strong>Maya Khan</strong>
                  <small>Member</small>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onMouseDown={() => setModal(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={modal === 'create' ? 'Add workspace item' : modal === 'team' ? 'Create team' : 'Search workspace'}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h2>
                {modal === 'create'
                  ? 'Add workspace item'
                  : modal === 'team'
                    ? 'Create a new team'
                    : modal === 'auth'
                      ? authMode === 'signin'
                        ? 'Sign in to TeamTrack'
                        : 'Create your TeamTrack account'
                      : 'Search workspace'}
              </h2>
              <button className="icon-button" aria-label="Close dialog" onClick={() => setModal(null)}>
                <X size={19} />
              </button>
            </div>
            {modal === 'auth' ? (
              <div className="auth-modal-body">
                <div className="auth-tabs">
                  <button
                    type="button"
                    className={'auth-tab ' + (authMode === 'signin' ? 'active' : '')}
                    onClick={() => {
                      setAuthMode('signin')
                      setAuthError('')
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className={'auth-tab ' + (authMode === 'register' ? 'active' : '')}
                    onClick={() => {
                      setAuthMode('register')
                      setAuthError('')
                    }}
                  >
                    Register
                  </button>
                </div>
                <form onSubmit={handleEmailAuth}>
                  {authMode === 'register' && (
                    <>
                      <div className="domain-picker-group">
                        <div className="domain-picker-label">
                          <span>Account Type</span>
                          <small>{authAccountType === 'club' ? 'Official Club Profile' : 'Personal / Student'}</small>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <button
                            type="button"
                            className={authAccountType === 'personal' ? 'primary' : 'outline'}
                            onClick={() => setAuthAccountType('personal')}
                          >
                            Student / Personal
                          </button>
                          <button
                            type="button"
                            className={authAccountType === 'club' ? 'primary' : 'outline'}
                            onClick={() => setAuthAccountType('club')}
                          >
                            University Club
                          </button>
                        </div>
                      </div>
                      <label>
                        {authAccountType === 'club' ? 'Club Name' : 'Full name'}
                        <input
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          placeholder={authAccountType === 'club' ? 'e.g. DIU Computer & Programming Club' : 'e.g. Adib Rahman'}
                        />
                      </label>
                      <label>
                        University / Institution
                        <input
                          required
                          value={authUniversity}
                          onChange={(e) => setAuthUniversity(e.target.value)}
                          placeholder="e.g. DIU, BUET, NSU, DU"
                        />
                      </label>
                      <div className="domain-picker-group">
                        <div className="domain-picker-label">
                          <span>Interested Domain</span>
                          <small>Select up to 5 ({authDomains.length}/5)</small>
                        </div>
                        <div className="domain-chips">
                          {DOMAIN_OPTIONS.map((dom) => {
                            const active = authDomains.includes(dom)
                            return (
                              <button
                                key={dom}
                                type="button"
                                className={'domain-chip ' + (active ? 'active' : '')}
                                onClick={() => toggleDomain(dom)}
                              >
                                {dom}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <label>
                        Future Goal
                        <input
                          required
                          value={authGoal}
                          onChange={(e) => setAuthGoal(e.target.value)}
                          placeholder="e.g. Software Engineer / AI Researcher"
                        />
                      </label>
                    </>
                  )}
                  <label>
                    Email
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                  </label>
                  {authError && <p className="auth-error">{authError}</p>}
                  <button className="primary" type="submit">
                    {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>
                <div className="auth-divider">
                  <span>or</span>
                </div>
                <button type="button" className="outline google-btn" onClick={handleGoogleAuth}>
                  Continue with Google
                </button>
              </div>
            ) : modal === 'create' ? (
              <form onSubmit={saveItem}>
                <label>
                  Type
                  <select value={kind} onChange={(e) => setKind(e.target.value as ItemKind)}>
                    {workspaceNav
                      .filter((n) => n.label !== 'Dashboard' && n.label !== 'Activity')
                      .map((n) => (
                        <option key={n.label}>{n.label}</option>
                      ))}
                  </select>
                </label>
                <label>
                  Title
                  <input
                    autoFocus
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter a title"
                  />
                </label>
                <label>
                  Details
                  <textarea
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    placeholder="Add a description"
                    rows={3}
                  />
                </label>
                <button className="primary" type="submit">
                  <Plus size={17} /> Create item
                </button>
              </form>
            ) : modal === 'team' ? (
              <form onSubmit={saveTeam}>
                <label>
                  Team name
                  <input
                    autoFocus
                    required
                    value={teamNameDraft}
                    onChange={(e) => setTeamNameDraft(e.target.value)}
                    placeholder="e.g. Robotics Club"
                  />
                </label>
                <label>
                  Workspace Mode
                  <select
                    value={teamModeDraft}
                    onChange={(e) => setTeamModeDraft(e.target.value as TeamMode)}
                  >
                    <option value="student">Student / Club (Free Forever)</option>
                    <option value="startup">Startup Operations (Pro)</option>
                    <option value="research">Professional Research Lab (Pro)</option>
                  </select>
                </label>
                <button className="primary" type="submit">
                  <Plus size={17} /> Create team
                </button>
              </form>
            ) : (
              <>
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title, type, or details"
                />
                {results.map((i) => (
                  <button className="search-result" key={i.id} onClick={() => navigate(i.kind)}>
                    <ArrowDownLeft size={16} />
                    {i.title}
                    <small>{i.kind}</small>
                  </button>
                ))}
                {query && !results.length && <p className="muted">No matching items.</p>}
              </>
            )}
          </section>
        </div>
      )}
      {threadItem && (
        <TaskThreadModal
          item={threadItem}
          userName={user?.displayName || 'Guest'}
          uid={user?.uid ?? null}
          onClose={() => setThreadItem(null)}
          notify={setToast}
        />
      )}
      <SupportReportModal
        open={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        reporterName={user?.displayName || 'Guest'}
        reporterEmail={user?.email || 'guest@teamtracks.app'}
        activeTeamName={activeTeam?.name}
        onSubmit={(payload) => {
          const ticket = {
            id: `rep-${Date.now().toString().slice(-5)}`,
            ...payload,
            reporterName: user?.displayName || 'Guest',
            reporterEmail: user?.email || 'guest@teamtracks.app',
            status: 'Open' as const,
            createdAt: new Date().toISOString(),
          }
          let next: SuperAdminState = {
            ...superAdminState,
            reports: [ticket, ...superAdminState.reports],
          }
          next = appendAuditLog(
            next,
            ticket.reporterEmail,
            'TICKET_SUBMITTED',
            `${ticket.category} (${ticket.id})`,
            ticket.description
          )
          updateSuperAdminState(next)
          setToast('Report / Support ticket submitted to System Admin.')
        }}
      />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
