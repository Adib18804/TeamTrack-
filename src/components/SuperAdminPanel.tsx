import { useEffect } from 'react'
import { subscribeAllUsersForAdmin, subscribeAllTeamsForAdmin, type AdminLiveUser, type AdminLiveTeam } from '../lib/dataService'
import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Download,
  EyeOff,
  Flag,
  Globe,
  Hash,
  Lock,
  Megaphone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  UserMinus,
  Users,
  X,
} from 'lucide-react'
import {
  appendAuditLog,
  getTeamMeta,
  INITIAL_MANAGED_CLUBS,
  ManagedClub,
  ReportStatus,
  SuperAdminState,
  TeamPlan,
} from '../lib/superAdminStore'
import '../styles/superAdmin.css'

export interface AdminTeamSummary {
  id: string
  name: string
  mode?: string
  createdAt?: string
  projectsCount: number
  tasksCount: number
  channels?: string[]
  members: Array<{ id?: string; name: string; email?: string; role: string }>
}

interface SuperAdminPanelProps {
  adminEmail: string
  teams: AdminTeamSummary[]
  state: SuperAdminState
  onUpdateState: (next: SuperAdminState) => void
  onDeleteTeam: (teamId: string) => void
  onRemoveMemberFromTeam: (teamId: string, memberEmailOrName: string) => void
  onToast: (msg: string) => void
  activeTab?: AdminTab
  onTabChange?: (tab: AdminTab) => void
}

export type AdminTab =
  | 'overview'
  | 'clubs'
  | 'teams'
  | 'channels'
  | 'users'
  | 'reports'
  | 'billing'
  | 'operations'
  | 'compliance'
  | 'controls'
  | 'logs'

const AVAILABLE_CLUB_BADGES = [
  '🏆 Hackathon Champion',
  '💻 Coding Contest Host',
  '🔬 Top Research Club',
  '🎮 Esports Winner',
  '🌟 500+ Members',
]

function createPromoCode() {
  return { code: `HACK-${Math.floor(1000 + Math.random() * 9000)}`, id: `p-${Date.now()}` }
}

export function SuperAdminPanel({
  adminEmail,
  teams,
  state,
  onUpdateState,
  onDeleteTeam,
  onRemoveMemberFromTeam,
  onToast,
  activeTab,
  onTabChange,
}: SuperAdminPanelProps) {
  const [internalTab, setInternalTab] = useState<AdminTab>('overview')
  const tab = activeTab ?? internalTab
  const setTab = (next: AdminTab) => {
    setInternalTab(next)
    onTabChange?.(next)
  }
  const managedClubs = state.clubs ?? INITIAL_MANAGED_CLUBS
  const updateClubs = (
    updater: (prev: ManagedClub[]) => ManagedClub[],
    action: string,
    target: string,
    reason: string
  ) => {
    const nextClubs = updater(managedClubs)
    const nextState = appendAuditLog({ ...state, clubs: nextClubs }, actor, action, target, reason)
    onUpdateState(nextState)
  }
  const [clubSearch, setClubSearch] = useState('')
  const [search, setSearch] = useState('')
  const [liveUsers, setLiveUsers] = useState<AdminLiveUser[]>([])
  const [liveTeams, setLiveTeams] = useState<AdminLiveTeam[]>([])
  const [modalTeam, setModalTeam] = useState<AdminLiveTeam | null>(null)
  const [modalUser, setModalUser] = useState<AdminLiveUser | null>(null)
  const [teamFilter, setTeamFilter] = useState<'all' | 'active' | 'suspended' | 'pro'>('all')
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'suspended'>('all')
  const [liveErrors, setLiveErrors] = useState<Array<{ id: string; message: string; source: string; url: string }>>([])
  useEffect(() => {
    const u1 = subscribeAllUsersForAdmin(setLiveUsers)
    const u2 = subscribeAllTeamsForAdmin(setLiveTeams)
    let u3: (() => void) | null = null
    import('firebase/firestore').then(async ({ collection, onSnapshot }) => {
      const { db } = await import('../lib/firebase')
      if (!db) return
      u3 = onSnapshot(collection(db, 'clientErrors'), (snap) => {
        setLiveErrors(snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>
          return { id: d.id, message: String(data.message || ''), source: String(data.source || ''), url: String(data.url || '') }
        }))
      }, () => {})
    })
    return () => { u1(); u2(); if (u3) u3() }
  }, [])
  const [inspectTeamId, setInspectTeamId] = useState<string | null>(null)
  const [announcementEdit, setAnnouncementEdit] = useState<{
    source: SuperAdminState['announcement']
    message: string
    type: 'info' | 'warning' | 'maintenance'
  } | null>(null)
  const currentEdit = announcementEdit?.source.message === state.announcement.message &&
    announcementEdit.source.type === state.announcement.type ? announcementEdit : null
  const announcementDraft = currentEdit?.message ?? state.announcement.message
  const announcementType = currentEdit?.type ?? state.announcement.type
  const setAnnouncementDraft = (message: string) => setAnnouncementEdit({
    source: state.announcement, message, type: announcementType,
  })
  const setAnnouncementType = (type: 'info' | 'warning' | 'maintenance') => setAnnouncementEdit({
    source: state.announcement, message: announcementDraft, type,
  })
  const [newAllowDomain, setNewAllowDomain] = useState('')
  const [newBlockDomain, setNewBlockDomain] = useState('')

  const actor = adminEmail || 'System Admin'

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return teams
    return teams.filter((t) => t.name.toLowerCase().includes(q) || t.id.toLowerCase().includes(q))
  }, [teams, search])

  const allChannels = useMemo(() => {
    const defaultChannels = ['general', 'announcements', 'dev-chat']
    return teams.flatMap((t) => {
      const chList = t.channels && t.channels.length > 0 ? t.channels : defaultChannels
      const meta = getTeamMeta(state, t.id, t.mode)
      return chList.map((ch) => ({
        id: `${t.id}-${ch}`,
        name: ch,
        teamId: t.id,
        teamName: t.name,
        teamMode: t.mode || 'student',
        status: meta.status,
      }))
    })
  }, [teams, state])

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allChannels
    return allChannels.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.teamName.toLowerCase().includes(q) ||
        c.teamId.toLowerCase().includes(q)
    )
  }, [allChannels, search])

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return state.users
    return state.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.university.toLowerCase().includes(q)
    )
  }, [state.users, search])

  const openReportsCount = useMemo(
    () => state.reports.filter((r) => r.status === 'Open' || r.status === 'In Progress').length,
    [state.reports]
  )

  const universityStats = useMemo(() => {
    const counts: Record<string, number> = {}
    state.users.forEach((u) => {
      const key = u.university || 'Other'
      counts[key] = (counts[key] || 0) + 1
    })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [state.users])

  const inspectedTeam = useMemo(
    () => teams.find((t) => t.id === inspectTeamId) || null,
    [teams, inspectTeamId]
  )

  const toggleTeamSuspend = (team: AdminTeamSummary) => {
    const meta = getTeamMeta(state, team.id, team.mode)
    const nextStatus = meta.status === 'Active' ? 'Suspended' : 'Active'
    const reason =
      nextStatus === 'Suspended'
        ? window.prompt(`Reason for suspending "${team.name}":`, 'Policy / Spam violation') ||
          'Policy violation'
        : 'Team reinstated after review'

    let next: SuperAdminState = {
      ...state,
      teamMeta: {
        ...state.teamMeta,
        [team.id]: {
          ...meta,
          status: nextStatus,
          suspendedReason: nextStatus === 'Suspended' ? reason : undefined,
        },
      },
    }
    next = appendAuditLog(
      next,
      actor,
      nextStatus === 'Suspended' ? 'TEAM_SUSPENDED' : 'TEAM_REINSTATED',
      team.name,
      reason
    )
    onUpdateState(next)
    onToast(`Team "${team.name}" marked ${nextStatus}.`)
  }

  const toggleTeamPlan = (team: AdminTeamSummary) => {
    const meta = getTeamMeta(state, team.id, team.mode)
    const nextPlan: TeamPlan =
      meta.plan === 'Free (Student)' ? 'Pro (Startup/Research)' : 'Free (Student)'
    const isPro = nextPlan === 'Pro (Startup/Research)'
    let next: SuperAdminState = {
      ...state,
      teamMeta: {
        ...state.teamMeta,
        [team.id]: {
          ...meta,
          plan: nextPlan,
          storageLimitMb: isPro ? 5120 : 500,
          memberLimit: isPro ? 50 : 15,
        },
      },
    }
    next = appendAuditLog(
      next,
      actor,
      'PLAN_UPDATED',
      team.name,
      `Changed plan to ${nextPlan}`
    )
    onUpdateState(next)
    onToast(`Updated "${team.name}" to ${nextPlan}.`)
  }

  const handleDeleteTeam = (team: AdminTeamSummary) => {
    const reason = window.prompt(`Confirm DELETE "${team.name}"? Enter reason:`, 'Spam / Abuse')
    if (!reason) return
    const next = appendAuditLog(state, actor, 'TEAM_DELETED', team.name, reason)
    onUpdateState(next)
    onDeleteTeam(team.id)
    onToast(`Team "${team.name}" deleted.`)
  }

  const warnUser = (userId: string) => {
    const user = state.users.find((u) => u.id === userId)
    if (!user) return
    const reason = window.prompt(`Warning reason for ${user.name}:`, 'Inappropriate conduct')
    if (!reason) return
    let next: SuperAdminState = {
      ...state,
      users: state.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              warnings: u.warnings + 1,
              status: u.status === 'Active' ? 'Warned' : u.status,
              lastWarningReason: reason,
            }
          : u
      ),
    }
    next = appendAuditLog(next, actor, 'USER_WARNED', user.email, reason)
    onUpdateState(next)
    onToast(`Official warning sent to ${user.name}.`)
  }

  const toggleBanUser = (userId: string, targetStatus: 'Suspended' | 'Banned' | 'Active') => {
    const user = state.users.find((u) => u.id === userId)
    if (!user) return
    const reason =
      targetStatus === 'Active'
        ? 'Appeal approved / reinstated'
        : window.prompt(`Reason to ${targetStatus.toLowerCase()} ${user.email}:`, 'Terms violation')
    if (!reason) return
    let next: SuperAdminState = {
      ...state,
      users: state.users.map((u) =>
        u.id === userId ? { ...u, status: targetStatus, appealNote: undefined } : u
      ),
    }
    next = appendAuditLog(
      next,
      actor,
      `USER_${targetStatus.toUpperCase()}`,
      user.email,
      reason
    )
    onUpdateState(next)
    onToast(`${user.email} is now ${targetStatus}.`)
  }

  const updateReportStatus = (reportId: string, status: ReportStatus, note?: string) => {
    const rep = state.reports.find((r) => r.id === reportId)
    if (!rep) return
    let next: SuperAdminState = {
      ...state,
      reports: state.reports.map((r) =>
        r.id === reportId ? { ...r, status, resolutionNote: note || r.resolutionNote } : r
      ),
    }
    next = appendAuditLog(
      next,
      actor,
      `REPORT_${status.toUpperCase().replace(' ', '_')}`,
      `${rep.category} (${rep.id})`,
      note || `Marked as ${status}`
    )
    onUpdateState(next)
    onToast(`Ticket ${rep.id} marked ${status}.`)
  }

  const publishAnnouncement = (active: boolean) => {
    const msg = announcementDraft.trim()
    if (active && !msg) {
      onToast('Enter an announcement message first.')
      return
    }
    let next: SuperAdminState = {
      ...state,
      announcement: {
        active,
        type: announcementType,
        message: active ? msg : '',
        updatedAt: new Date().toISOString(),
      },
    }
    next = appendAuditLog(
      next,
      actor,
      active ? 'ANNOUNCEMENT_PUBLISHED' : 'ANNOUNCEMENT_CLEARED',
      'Global Banner',
      active ? msg : 'Cleared global banner'
    )
    onUpdateState(next)
    onToast(active ? 'Global announcement published.' : 'Global announcement cleared.')
  }

  const toggleFlag = (key: keyof SuperAdminState['featureFlags'], label: string) => {
    const nextVal = !state.featureFlags[key]
    let next: SuperAdminState = {
      ...state,
      featureFlags: { ...state.featureFlags, [key]: nextVal },
    }
    next = appendAuditLog(
      next,
      actor,
      'FEATURE_FLAG_TOGGLED',
      label,
      `Set to ${nextVal ? 'ENABLED' : 'DISABLED'}`
    )
    onUpdateState(next)
    onToast(`${label} ${nextVal ? 'enabled' : 'disabled'}.`)
  }

  const exportMetadata = (format: 'json' | 'csv') => {
    const payload = {
      exportedAt: new Date().toISOString(),
      privacyNote: 'Metadata only. Private team chats, files, and resources are excluded.',
      teams: teams.map((t) => ({
        id: t.id,
        name: t.name,
        mode: t.mode || 'student',
        membersCount: t.members.length,
        projectsCount: t.projectsCount,
        tasksCount: t.tasksCount,
        ...getTeamMeta(state, t.id, t.mode),
      })),
      users: state.users,
      reports: state.reports,
      auditLogs: state.auditLogs,
    }

    const content =
      format === 'json'
        ? JSON.stringify(payload, null, 2)
        : [
            'Type,ID,Name/Category,Status,Details',
            ...payload.teams.map(
              (t) => `Team,${t.id},"${t.name}",${t.status},"Members:${t.membersCount} Plan:${t.plan}"`
            ),
            ...payload.users.map(
              (u) => `User,${u.id},"${u.name}",${u.status},"${u.email} Warnings:${u.warnings}"`
            ),
            ...payload.reports.map(
              (r) => `Report,${r.id},"${r.category}",${r.status},"${r.reporterEmail}"`
            ),
          ].join('\n')

    const blob = new Blob([content], {
      type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `teamtracks-admin-metadata.${format}`
    a.click()
    URL.revokeObjectURL(url)
    onToast(`Exported metadata backup (${format.toUpperCase()}).`)
  }

  return (
    <div className="sa-wrap">
      {/* Strict Privacy & Transparency Banner */}
      <div className="sa-privacy-banner">
        <div className="sa-privacy-left">
          <div className="sa-privacy-icon">
            <EyeOff size={18} />
          </div>
          <div>
            <div className="sa-privacy-title">
              Strict Privacy & Transparency Boundary Active
              <span className="sa-badge-green">ZERO CHAT / FILE ACCESS</span>
            </div>
            <p className="sa-privacy-desc">
              System Admins cannot view any team&apos;s #channel chats, messages, files, or private
              resources. Every admin action is recorded in the Immutable Audit Log.
            </p>
          </div>
        </div>
        <div className="sa-actions-row">
          <button onClick={() => exportMetadata('json')} className="sa-btn">
            <Download size={14} /> Export JSON
          </button>
          <button onClick={() => exportMetadata('csv')} className="sa-btn">
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Navigation Tabs (shown only when not controlled by sidebar) */}
      {!activeTab && (
      <div className="sa-tabs-bar">
        <div className="sa-tabs">
          {(
            [
              ['overview', 'Overview & Health', Activity],
              ['clubs', `Club Management (${managedClubs.length})`, ShieldCheck],
              ['teams', `Teams (${teams.length})`, Users],
              ['channels', `Channels (${allChannels.length})`, Hash],
              ['users', `Users (${state.users.length})`, ShieldAlert],
              ['reports', `Reports & Support (${openReportsCount})`, Flag],
              ['billing', 'Billing & Revenue', Activity],
              ['operations', 'Ops & Security', ShieldCheck],
              ['compliance', 'Compliance & Growth', Globe],
              ['controls', 'Controls & Flags', Sliders],
              ['logs', `Audit Logs (${state.auditLogs.length})`, Lock],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`sa-tab ${tab === id ? 'active' : ''}`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {(tab === 'teams' || tab === 'channels' || tab === 'users') && (
          <div className="sa-search-box">
            <Search size={14} className="sa-search-icon" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${tab}...`}
              className="sa-input with-icon"
            />
          </div>
        )}
      </div>
      )}

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="sa-wrap">
          {/* Quick Action Queue */}
          <div className="sa-panel" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h3 className="sa-panel-title" style={{ marginBottom: 4 }}>Quick Action Queue</h3>
              <p className="sa-panel-sub">
                {managedClubs.filter((c) => c.status === 'pending').length} pending club verification(s) · {openReportsCount} open report(s) · {state.users.filter((u) => u.status === 'Suspended' || u.status === 'Banned').length} restricted user(s)
              </p>
            </div>
            <div className="sa-actions-row">
              <button className="sa-btn primary" onClick={() => setTab('clubs')}>
                <ShieldCheck size={14} /> Review Clubs ({managedClubs.filter((c) => c.status === 'pending').length})
              </button>
              <button className="sa-btn" onClick={() => setTab('reports')}>
                <Flag size={14} /> Open Reports ({openReportsCount})
              </button>
            </div>
          </div>
          <div className="sa-stats-grid">
            <div className="sa-card">
              <div className="sa-card-label">Total Teams</div>
              <div className="sa-card-value">{teams.length}</div>
              <div className="sa-card-sub" style={{ color: '#34d399' }}>
                Metadata-only tracking
              </div>
            </div>
            <div className="sa-card">
              <div className="sa-card-label">Registered Users</div>
              <div className="sa-card-value">{state.users.length}</div>
              <div className="sa-card-sub">
                {state.users.filter((u) => u.status === 'Suspended' || u.status === 'Banned').length}{' '}
                suspended/banned
              </div>
            </div>
            <div className="sa-card">
              <div className="sa-card-label">Open Reports & Support</div>
              <div className="sa-card-value" style={{ color: '#fbbf24' }}>
                {openReportsCount}
              </div>
              <div className="sa-card-sub">{state.reports.length} total tickets</div>
            </div>
            <div className="sa-card">
              <div className="sa-card-label">Immutable Audit Logs</div>
              <div className="sa-card-value" style={{ color: '#818cf8' }}>
                {state.auditLogs.length}
              </div>
              <div className="sa-card-sub">100% action transparency</div>
            </div>
          </div>

          <div className="sa-card">
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff' }}>
              University & Domain Distribution
            </h3>
            <div style={{ marginTop: 10 }}>
              {universityStats.map(([uni, count]) => (
                <div key={uni} className="sa-uni-row">
                  <span style={{ width: 80, fontWeight: 600, color: '#cbd5e1' }}>{uni}</span>
                  <div className="sa-uni-bar-bg">
                    <div
                      className="sa-uni-bar-fill"
                      style={{
                        width: `${Math.min(100, Math.round((count / Math.max(1, state.users.length)) * 100))}%`,
                      }}
                    />
                  </div>
                  <span style={{ width: 28, textAlign: 'right', color: '#94a3b8' }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BILLING & REVENUE TAB */}
      {tab === 'billing' && (
        <div className="sa-wrap">
          <div className="sa-stats-grid">
            <div className="sa-card">
              <div className="sa-card-label">Monthly Recurring Revenue (MRR)</div>
              <div className="sa-card-value" style={{ color: '#34d399' }}>$1,480</div>
              <div className="sa-card-sub">ARR: $17,760 · +14.2% MoM</div>
            </div>
            <div className="sa-card">
              <div className="sa-card-label">Free → Pro Conversion</div>
              <div className="sa-card-value">8.4%</div>
              <div className="sa-card-sub">Churn Rate: 1.9% monthly</div>
            </div>
            <div className="sa-card">
              <div className="sa-card-label">Active Paid / Trial Teams</div>
              <div className="sa-card-value">
                {(state.subscriptions ?? [
                  { id: 'sub-1', teamName: 'Nova AI Labs', plan: 'Startup Pro', status: 'Active', expiresAt: '2027-02-01', amountUsd: 49, method: 'Stripe', invoiceId: 'INV-2027-011' },
                  { id: 'sub-2', teamName: 'BUET BioResearch', plan: 'Pro Research', status: 'Trial', expiresAt: '2027-01-15', amountUsd: 29, method: 'SSLCommerz', invoiceId: 'INV-2027-012' },
                ]).length}
              </div>
              <div className="sa-card-sub">Stripe · SSLCommerz · bKash</div>
            </div>
          </div>

          <div className="sa-card">
            <div className="sa-card-label" style={{ marginBottom: 10 }}>
              Subscriptions, Invoices & Manual Trial Control
            </div>
            <div className="sa-list">
              {(state.subscriptions ?? [
                { id: 'sub-1', teamName: 'Nova AI Labs', plan: 'Startup Pro' as const, status: 'Active' as const, expiresAt: '2027-02-01', amountUsd: 49, method: 'Stripe' as const, invoiceId: 'INV-2027-011' },
                { id: 'sub-2', teamName: 'BUET BioResearch', plan: 'Pro Research' as const, status: 'Trial' as const, expiresAt: '2027-01-15', amountUsd: 29, method: 'SSLCommerz' as const, invoiceId: 'INV-2027-012' },
              ]).map((sub) => (
                <div key={sub.id} className="sa-list-item">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {sub.teamName} <span className="sa-badge-indigo">{sub.plan}</span>{' '}
                      <span className={sub.status === 'Active' ? 'sa-badge-green' : 'sa-badge-amber'}>
                        {sub.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted, #94a3b8)', marginTop: 4 }}>
                      Invoice: {sub.invoiceId} · ${sub.amountUsd}/mo via {sub.method} · Expires: {sub.expiresAt}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      onClick={async () => {
                        const next = appendAuditLog(state, actor, 'TRIAL_EXTENDED_30D', sub.teamName, `Extended ${sub.plan} by 30 days`)
                        onUpdateState(next)
                        onToast(`Extended ${sub.teamName} trial by 30 days`)
                      }}
                      className="sa-btn sa-btn-green"
                    >
                      +30d Trial
                    </button>
                    <button
                      onClick={async () => {
                        const next = appendAuditLog(state, actor, 'INVOICE_REFUNDED', sub.invoiceId, `Refunded $${sub.amountUsd} for ${sub.teamName}`)
                        onUpdateState(next)
                        onToast(`Refund logged for ${sub.invoiceId}`)
                      }}
                      className="sa-btn sa-btn-amber"
                    >
                      Refund
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sa-card">
            <div className="sa-card-label" style={{ marginBottom: 10 }}>
              Promo Codes & University / Hackathon Coupons
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <button
                onClick={async () => {
                  const { code, id } = createPromoCode()
                  const next = appendAuditLog(state, actor, 'PROMO_CODE_CREATED', code, '100% Pro Trial Hackathon Coupon')
                  onUpdateState({
                    ...next,
                    promoCodes: [
                      { id, code, discountPercent: 100, maxUses: 50, usedCount: 0, expiresAt: '2027-03-01', active: true },
                      ...(state.promoCodes ?? []),
                    ],
                  })
                  onToast(`Generated coupon ${code}`)
                }}
                className="sa-btn sa-btn-indigo"
              >
                + Generate Hackathon Coupon
              </button>
            </div>
            <div className="sa-list">
              {(state.promoCodes ?? [
                { id: 'p-1', code: 'DIU-PRO-100', discountPercent: 100, maxUses: 100, usedCount: 24, expiresAt: '2027-04-01', active: true },
              ]).map((p) => (
                <div key={p.id} className="sa-list-item">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {p.code} <span className="sa-badge-green">{p.discountPercent}% OFF</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted, #94a3b8)' }}>
                      Used: {p.usedCount}/{p.maxUses} · Expires: {p.expiresAt}
                    </div>
                  </div>
                  <span className="sa-badge-neutral">{p.active ? 'Active' : 'Disabled'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* OPS, STORAGE & SECURITY TAB */}
      {tab === 'operations' && (
        <div className="sa-wrap">
          <div className="sa-controls-grid">
            <div className="sa-card">
              <div className="sa-card-label" style={{ marginBottom: 10 }}>
                Storage & API Quota Monitor (Metadata Only)
              </div>
              {teams.map((t) => (
                <div key={t.id} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>{t.name}</span>
                    <span style={{ color: 'var(--muted, #94a3b8)' }}>142 MB / 1,024 MB · 1.2k API calls</span>
                  </div>
                  <div className="sa-uni-bar-bg" style={{ marginTop: 4 }}>
                    <div className="sa-uni-bar-fill" style={{ width: '18%' }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="sa-card">
              <div className="sa-card-label" style={{ marginBottom: 10 }}>
                Integration & Service Health
              </div>
              {[
                { name: 'Firebase Auth & Google OAuth', status: 'operational', latency: '42ms' },
                { name: 'Cloud Firestore Realtime', status: 'operational', latency: '58ms' },
                { name: 'GitHub OAuth & Webhooks', status: 'operational', latency: '115ms' },
              ].map((svc) => (
                <div key={svc.name} className="sa-list-item" style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{svc.name}</span>
                  <span className="sa-badge-green">Operational · {svc.latency}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sa-card">
            <div className="sa-card-label" style={{ marginBottom: 10 }}>
              Automated Spam / Rate-Limit Alerts & Live Error Monitor
            </div>
            <div className="sa-list">
              {(state.spamAlerts ?? [
                { id: 'sp-1', targetEmail: 'bot-invites@tempmail.com', reason: 'Rapid team creation (5 teams in 2 mins)', severity: 'high' as const, createdAt: '10m ago', status: 'open' as const },
              ]).map((al) => (
                <div key={al.id} className="sa-list-item">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {al.targetEmail} <span className="sa-badge-red">{al.severity.toUpperCase()}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted, #94a3b8)' }}>{al.reason} · {al.createdAt}</div>
                  </div>
                  <button
                    onClick={async () => {
                      const next = appendAuditLog(state, actor, 'SPAM_ALERT_RESOLVED', al.targetEmail, al.reason)
                      onUpdateState(next)
                      onToast(`Resolved spam alert for ${al.targetEmail}`)
                    }}
                    className="sa-btn sa-btn-green"
                  >
                    <CheckCircle2 size={12} /> Resolve
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="sa-card">
            <div className="sa-card-label" style={{ marginBottom: 10 }}>
              Multi-Admin Role Delegation & 2FA / Active Sessions
            </div>
            <div className="sa-list">
              {[
                { email: actor, role: 'System Owner', twoFa: true, session: 'Current Browser · Active' },
                { email: 'support@teamtracks.app', role: 'Support Agent', twoFa: true, session: 'Chrome Windows · 2h ago' },
                { email: 'mod@teamtracks.app', role: 'Moderator', twoFa: true, session: 'Idle' },
              ].map((st) => (
                <div key={st.email} className="sa-list-item">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {st.email} <span className="sa-badge-indigo">{st.role}</span>{' '}
                      <span className="sa-badge-green">{st.twoFa ? '2FA Enabled' : '2FA Off'}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted, #94a3b8)' }}>{st.session}</div>
                  </div>
                  <button
                    onClick={async () => {
                      const next = appendAuditLog(state, actor, 'ADMIN_SESSION_REVOKED', st.email, 'Revoked active admin session')
                      onUpdateState(next)
                      onToast(`Session revoked for ${st.email}`)
                    }}
                    className="sa-btn sa-btn-red"
                  >
                    Revoke Session
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* COMPLIANCE & GROWTH TAB */}
      {tab === 'compliance' && (
        <div className="sa-wrap">
          <div className="sa-stats-grid">
            <div className="sa-card">
              <div className="sa-card-label">DAU / WAU / MAU</div>
              <div className="sa-card-value">312 / 890 / 2.4k</div>
              <div className="sa-card-sub">Top: Tasks (44%), Research (31%), Chat (25%)</div>
            </div>
            <div className="sa-card">
              <div className="sa-card-label">Onboarding Funnel</div>
              <div className="sa-card-value">76%</div>
              <div className="sa-card-sub">Registered → Created First Team</div>
            </div>
          </div>

          <div className="sa-controls-grid">
            <div className="sa-card">
              <div className="sa-card-label" style={{ marginBottom: 10 }}>
                GDPR / 30-Day Data Deletion Requests
              </div>
              <div className="sa-list">
                <div className="sa-list-item">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>former.user@nsu.edu</div>
                    <div style={{ fontSize: 11, color: 'var(--muted, #94a3b8)' }}>30-day grace period · Scheduled purge: 2027-02-01</div>
                  </div>
                  <button
                    onClick={async () => {
                      const next = appendAuditLog(state, actor, 'GDPR_ERASURE_PROCESSED', 'former.user@nsu.edu', 'Verified 30-day deletion schedule')
                      onUpdateState(next)
                      onToast('GDPR deletion request logged')
                    }}
                    className="sa-btn sa-btn-indigo"
                  >
                    Process
                  </button>
                </div>
              </div>
            </div>

            <div className="sa-card">
              <div className="sa-card-label" style={{ marginBottom: 10 }}>
                DMCA / Legal Takedown Log & Notification Templates
              </div>
              <div className="sa-list">
                {[
                  { name: 'Official Warning Notice', trigger: 'On User Warn' },
                  { name: 'Account Suspension Notice', trigger: 'On User Suspend' },
                  { name: 'Pro Trial Activated', trigger: 'On Trial Grant' },
                ].map((tpl) => (
                  <div key={tpl.name} className="sa-list-item">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{tpl.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted, #94a3b8)' }}>Trigger: {tpl.trigger}</div>
                    </div>
                    <button
                      onClick={() => onToast(`Template "${tpl.name}" ready`)}
                      className="sa-btn"
                    >
                      Preview
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLUB MANAGEMENT TAB */}
      {tab === 'clubs' && (
        <div className="sa-wrap">
          <div className="sa-panel">
            <div className="sa-row-between" style={{ marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 className="sa-panel-title">University Club Management</h3>
                <p className="sa-panel-sub">
                  Verify official campus clubs, assign or revoke achievement badges, resolve club disputes, and freeze spam clubs.
                </p>
              </div>
              <div className="sa-search-box" style={{ minWidth: 240 }}>
                <Search size={14} className="sa-search-icon" />
                <input
                  value={clubSearch}
                  onChange={(e) => setClubSearch(e.target.value)}
                  placeholder="Search club or university..."
                  className="sa-input with-icon"
                />
              </div>
            </div>

            <div className="sa-list">
              {managedClubs
                .filter(
                  (c) =>
                    !clubSearch.trim() ||
                    c.name.toLowerCase().includes(clubSearch.toLowerCase()) ||
                    c.university.toLowerCase().includes(clubSearch.toLowerCase())
                )
                .map((club) => (
                  <div key={club.id} className="sa-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
                    <div className="sa-row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 15 }}>{club.name}</strong>
                          <span className="sa-badge">{club.university}</span>
                          <span
                            className="sa-badge"
                            style={{
                              background:
                                club.status === 'verified'
                                  ? 'rgba(16,185,129,0.15)'
                                  : club.status === 'pending'
                                  ? 'rgba(245,158,11,0.15)'
                                  : 'rgba(239,68,68,0.15)',
                              color:
                                club.status === 'verified'
                                  ? '#34d399'
                                  : club.status === 'pending'
                                  ? '#fbbf24'
                                  : '#f87171',
                            }}
                          >
                            {club.status.toUpperCase()}
                          </span>
                        </div>
                        <small style={{ color: 'var(--text-muted)' }}>
                          President / Lead: {club.presidentEmail}
                          {club.issueNote ? ` · Note: ${club.issueNote}` : ''}
                        </small>
                      </div>

                      <div className="sa-actions-row">
                        {club.status !== 'verified' && (
                          <button
                            className="sa-btn primary"
                            onClick={async () => {
                              updateClubs(
                                (prev) =>
                                  prev.map((item) =>
                                    item.id === club.id
                                      ? { ...item, status: 'verified', issueNote: undefined }
                                      : item
                                  ),
                                'CLUB_VERIFIED',
                                club.name,
                                `Verified club ${club.name}`
                              )
                              onToast(`Verified ${club.name}`)
                            }}
                          >
                            <CheckCircle2 size={14} /> Verify Club
                          </button>
                        )}
                        {club.status !== 'frozen' ? (
                          <button
                            className="sa-btn danger"
                            onClick={async () => {
                              updateClubs(
                                (prev) =>
                                  prev.map((item) =>
                                    item.id === club.id
                                      ? { ...item, status: 'frozen', issueNote: 'Frozen by System Admin' }
                                      : item
                                  ),
                                'CLUB_FROZEN',
                                club.name,
                                `Froze club ${club.name}`
                              )
                              onToast(`Froze ${club.name}`)
                            }}
                          >
                            <Ban size={14} /> Freeze
                          </button>
                        ) : (
                          <button
                            className="sa-btn"
                            onClick={async () => {
                              updateClubs(
                                (prev) =>
                                  prev.map((item) =>
                                    item.id === club.id
                                      ? { ...item, status: 'verified', issueNote: undefined }
                                      : item
                                  ),
                                'CLUB_UNFROZEN',
                                club.name,
                                `Unfroze club ${club.name}`
                              )
                              onToast(`Unfroze ${club.name}`)
                            }}
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Badges Assignment */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <small style={{ color: 'var(--text-muted)', marginRight: 4 }}>Badges:</small>
                      {AVAILABLE_CLUB_BADGES.map((badge) => {
                        const hasBadge = club.badges.includes(badge)
                        return (
                          <button
                            key={badge}
                            type="button"
                            className={'sa-btn ' + (hasBadge ? 'primary' : '')}
                            style={{ padding: '4px 10px', fontSize: 12 }}
                            onClick={async () => {
                              updateClubs(
                                (prev) =>
                                  prev.map((item) =>
                                    item.id === club.id
                                      ? {
                                          ...item,
                                          badges: hasBadge
                                            ? item.badges.filter((b) => b !== badge)
                                            : [...item.badges, badge],
                                        }
                                      : item
                                  ),
                                hasBadge ? 'CLUB_BADGE_REVOKED' : 'CLUB_BADGE_GRANTED',
                                club.name,
                                `${hasBadge ? 'Revoked' : 'Granted'} "${badge}" for ${club.name}`
                              )
                              onToast(`${hasBadge ? 'Removed' : 'Added'} ${badge}`)
                            }}
                          >
                            {badge} {hasBadge ? '✓' : '+'}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TEAMS TAB */}
      {tab === 'teams' && liveTeams.length > 0 && (
        <section className="card" style={{ padding: 18, marginBottom: 16, display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ margin: 0 }}>Live Workspaces ({liveTeams.length})</h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {(['all', 'active', 'suspended', 'pro'] as const).map((f) => (
                <button key={f} type="button" className={teamFilter === f ? 'primary' : 'outline'} style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTeamFilter(f)}>
                  {f.toUpperCase()}
                </button>
              ))}
              <button
                type="button"
                className="outline"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={async () => {
                  const csv = ['id,name,mode,members'].concat(liveTeams.map((t) => `${t.id},"${t.name}",${t.mode},${t.members.length}`)).join('\n')
                  const blob = new Blob([csv], { type: 'text/csv' })
                  const a = document.createElement('a')
                  a.href = URL.createObjectURL(blob)
                  a.download = 'teamtracks-teams.csv'
                  a.click()
                }}
              >
                Export CSV
              </button>
            </div>
          </div>
          {liveTeams
            .filter((lt) => !search.trim() || lt.name.toLowerCase().includes(search.toLowerCase()) || lt.id.toLowerCase().includes(search.toLowerCase()))
            .filter((lt) => teamFilter === 'all' || (teamFilter === 'pro' ? lt.mode === 'startup' || lt.mode === 'research' : true))
            .map((lt) => {
              const userMap = new Map(liveUsers.map((u) => [u.uid, u]))
              const fmtUser = (uid: string) => {
                const u = userMap.get(uid)
                return u ? `${u.name} (${u.email || u.uid})` : uid
              }
              const leaders = Object.entries(lt.roles).filter(([, r]) => r === 'leader').map(([uid]) => uid)
              if (lt.createdBy && !leaders.includes(lt.createdBy)) leaders.unshift(lt.createdBy)
              return (
                <div
                  key={lt.id}
                  onClick={() => setModalTeam(lt)}
                  style={{ cursor: 'pointer', padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
                >
                  <div>
                    <strong style={{ fontSize: 15 }}>{lt.name}</strong>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      Leader: {leaders.length ? leaders.map(fmtUser).join(', ') : '—'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="pill">{lt.mode} | {lt.members.length} members</span>
                    <button className="outline" type="button" onClick={(e) => { e.stopPropagation(); setModalTeam(lt) }}>Inspect</button>
                  </div>
                </div>
              )
            })}
        </section>
      )}
            {tab === 'teams' && liveTeams.length === 0 && (
        <div className="sa-list-panel">
          {filteredTeams.map((team) => {
            const meta = getTeamMeta(state, team.id, team.mode)
            return (
              <div key={team.id} className="sa-list-row">
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>{team.name}</span>
                    <span className={meta.status === 'Active' ? 'sa-badge-green' : 'sa-badge-red'}>
                      {meta.status}
                    </span>
                    <span className="sa-badge-indigo">{meta.plan}</span>
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#94a3b8' }}>
                    {team.members.length}/{meta.memberLimit} members · {team.projectsCount} projects ·{' '}
                    {team.tasksCount} tasks · Storage: {meta.storageUsedMb}/{meta.storageLimitMb} MB
                  </div>
                </div>

                <div className="sa-actions-row">
                  <button onClick={() => setInspectTeamId(team.id)} className="sa-btn">
                    Members ({team.members.length})
                  </button>
                  <button onClick={() => toggleTeamPlan(team)} className="sa-btn">
                    {meta.plan === 'Free (Student)' ? 'Grant Pro' : 'Set Free'}
                  </button>
                  <button onClick={() => toggleTeamSuspend(team)} className="sa-btn sa-btn-amber">
                    {meta.status === 'Active' ? 'Suspend' : 'Unsuspend'}
                  </button>
                  <button onClick={() => handleDeleteTeam(team)} className="sa-btn sa-btn-red">
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            )
          })}
          {filteredTeams.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>
              No teams match your search.
            </div>
          )}
        </div>
      )}

      {/* CHANNELS TAB (Metadata Only) */}
      {tab === 'channels' && (
        <div className="sa-list-panel sa-scroll-list">
          {filteredChannels.map((ch) => (
            <div key={ch.id} className="sa-list-row">
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, color: '#ffffff', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Hash size={14} style={{ color: '#818cf8' }} />
                    {ch.name}
                  </span>
                  <span className="sa-badge-indigo">{ch.teamName}</span>
                  <span className="sa-badge-neutral">{ch.teamMode}</span>
                  <span className={ch.status === 'Active' ? 'sa-badge-green' : 'sa-badge-red'}>
                    {ch.status}
                  </span>
                </div>
                <div className="sa-muted" style={{ marginTop: 4 }}>
                  Team ID: {ch.teamId} · Metadata only (private messages &amp; files hidden)
                </div>
              </div>
              <div className="sa-actions-row">
                <span className="sa-badge-green">
                  <EyeOff size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Zero Content Access
                </span>
              </div>
            </div>
          ))}
          {filteredChannels.length === 0 && (
            <div className="sa-muted" style={{ padding: 28, textAlign: 'center' }}>
              No channels match your search.
            </div>
          )}
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && liveUsers.length > 0 && (
        <section className="card" style={{ padding: 18, marginBottom: 16, display: 'grid', gap: 10 }}>
          <h3 style={{ margin: 0 }}>Live Registered Users ({liveUsers.length})</h3>
          {liveUsers.map((lu) => (
            <div key={lu.uid} className="sa-user-row" style={{ position: 'relative', padding: 12, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong>{lu.name}</strong> {lu.username && <span className="pill">@{lu.username}</span>}
                <div className="muted" style={{ fontSize: 12 }}>{lu.email} {lu.university ? '| ' + lu.university : ''} | UID: {lu.uid}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    className="outline"
                    type="button"
                    onClick={() => setModalUser(lu)}
                  >
                    Info
                  </button>
                  <button
                    className="outline"
                    type="button"
                    onClick={async () => {
                      const reason = window.prompt(`Official warning reason for ${lu.name} (${lu.email}):`, 'Policy violation')
                      if (reason) { const { doc, setDoc } = await import('firebase/firestore'); const { db } = await import('../lib/firebase'); if (db) await setDoc(doc(db, 'users', lu.uid), { lastWarningReason: reason, status: 'warned' }, { merge: true }); window.alert(`Warned ${lu.name}: ${reason}`) }
                    }}
                  >
                    Warn
                  </button>
                  <button
                    className="outline"
                    type="button"
                    style={{ color: '#fda4af', borderColor: 'rgba(244,63,94,0.35)' }}
                    onClick={async () => {
                      const reason = window.prompt(`Suspend / Ban reason for ${lu.name} (${lu.email}):`, 'Severe violation')
                      if (reason) { const { doc, setDoc } = await import('firebase/firestore'); const { db } = await import('../lib/firebase'); if (db) await setDoc(doc(db, 'users', lu.uid), { status: 'suspended', banReason: reason }, { merge: true }); window.alert(`Suspended/Banned ${lu.name}: ${reason}`) }
                    }}
                  >
                    Suspend / Ban
                  </button>
                </div>
                <div className="sa-hover-card" role="tooltip">
                  <strong>{lu.name}</strong>
                  <span>@{lu.username || 'no-username'}</span>
                  <span>{lu.email || 'No email'}</span>
                  <span>{lu.university || 'No university'}</span>
                  <span style={{ fontSize: 11, opacity: 0.7 }}>UID: {lu.uid}</span>
                </div>
            </div>
          ))}
        </section>
      )}
      {tab === 'users' && liveUsers.length === 0 && (
        <div className="sa-list-panel">
          {filteredUsers.map((u) => (
            <div key={u.id} className="sa-list-row">
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>{u.name}</span>
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>({u.email})</span>
                  <span className="sa-badge-neutral">{u.university}</span>
                  <span
                    className={
                      u.status === 'Active'
                        ? 'sa-badge-green'
                        : u.status === 'Warned'
                        ? 'sa-badge-amber'
                        : 'sa-badge-red'
                    }
                  >
                    {u.status}
                  </span>
                </div>
                <div style={{ marginTop: 4, fontSize: 12, color: '#94a3b8' }}>
                  Warnings/Strikes: <strong style={{ color: '#fff' }}>{u.warnings}</strong>
                  {u.lastWarningReason && ` · Last: ${u.lastWarningReason}`}
                </div>
              </div>

              <div className="sa-actions-row">
                <button onClick={() => warnUser(u.id)} className="sa-btn sa-btn-amber">
                  <AlertTriangle size={13} /> Warn
                </button>
                {u.status === 'Suspended' || u.status === 'Banned' ? (
                  <button
                    onClick={() => toggleBanUser(u.id, 'Active')}
                    className="sa-btn sa-btn-green"
                  >
                    <CheckCircle2 size={13} /> Unban / Reinstate
                  </button>
                ) : (
                  <button
                    onClick={() => toggleBanUser(u.id, 'Banned')}
                    className="sa-btn sa-btn-red"
                  >
                    <Ban size={13} /> Suspend / Ban
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS & SUPPORT TAB */}
      {tab === 'reports' && (
        <div className="sa-list-panel">
          {state.reports.map((rep) => (
            <div key={rep.id} className="sa-list-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <span className={rep.type === 'violation' ? 'sa-badge-red' : 'sa-badge-indigo'}>
                    {rep.category}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>{rep.id}</span>
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>
                    by {rep.reporterName} ({rep.reporterEmail})
                  </span>
                </div>
                <span className="sa-badge-neutral">{rep.status}</span>
              </div>

              <p style={{ margin: 0, fontSize: 12, color: '#cbd5e1' }}>{rep.description}</p>
              {(rep.targetUserEmail || rep.targetTeamName) && (
                <div style={{ fontSize: 11, color: '#fcd34d' }}>
                  Target: {rep.targetUserEmail || 'N/A'} · Team: {rep.targetTeamName || 'N/A'}
                </div>
              )}

              <div className="sa-actions-row">
                {rep.status !== 'In Progress' && (
                  <button
                    onClick={() => updateReportStatus(rep.id, 'In Progress')}
                    className="sa-btn"
                  >
                    Mark In Progress
                  </button>
                )}
                {rep.status !== 'Resolved' && (
                  <button
                    onClick={() => updateReportStatus(rep.id, 'Resolved', 'Action taken by admin')}
                    className="sa-btn sa-btn-green"
                  >
                    Resolve
                  </button>
                )}
                {rep.status !== 'Dismissed' && (
                  <button
                    onClick={() => updateReportStatus(rep.id, 'Dismissed', 'Dismissed by admin')}
                    className="sa-btn"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONTROLS & FLAGS TAB */}
      {tab === 'controls' && (
        <div className="sa-controls-grid">
          <div className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: '#fff' }}>
              <Megaphone size={16} color="#818cf8" />
              Global Announcement & Maintenance Banner
            </div>
            <div className="sa-actions-row">
              {(['info', 'warning', 'maintenance'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setAnnouncementType(t)}
                  className={`sa-btn ${announcementType === t ? 'sa-btn-primary' : ''}`}
                  style={{ textTransform: 'capitalize' }}
                >
                  {t}
                </button>
              ))}
            </div>
            <textarea
              value={announcementDraft}
              onChange={(e) => setAnnouncementDraft(e.target.value)}
              rows={2}
              placeholder="e.g. Scheduled maintenance tonight at 11:00 PM..."
              className="sa-textarea"
            />
            <div className="sa-actions-row">
              <button onClick={() => publishAnnouncement(true)} className="sa-btn sa-btn-primary">
                Publish Banner
              </button>
              <button onClick={() => publishAnnouncement(false)} className="sa-btn">
                Clear Banner
              </button>
            </div>
          </div>

          <div className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: '#fff' }}>
              <Sliders size={16} color="#818cf8" />
              Feature Flags & Emergency Kill-Switches
            </div>
            {(
              [
                ['allowRegistrations', 'Allow New User Registrations'],
                ['startupModeEnabled', 'Startup & Pro Research Mode'],
                ['githubIntegrationEnabled', 'GitHub / GitLab Integration'],
                ['fileSharingEnabled', 'Team File Sharing'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}
              >
                <span style={{ color: '#cbd5e1' }}>{label}</span>
                <button
                  onClick={() => toggleFlag(key, label)}
                  className={`sa-btn ${state.featureFlags[key] ? 'sa-btn-green' : 'sa-btn-red'}`}
                >
                  {state.featureFlags[key] ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            ))}
          </div>

          <div className="sa-card" style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: '#fff' }}>
              <Globe size={16} color="#818cf8" />
              Email / Domain Allowlist & Blocklist
            </div>
            <div className="sa-controls-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6ee7b7' }}>
                  Verified University Allowlist
                </div>
                <div className="sa-actions-row">
                  {state.domainRules.allowlist.map((d) => (
                    <span key={d} className="sa-badge-green">
                      {d}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={newAllowDomain}
                    onChange={(e) => setNewAllowDomain(e.target.value)}
                    placeholder="e.g. .edu.au"
                    className="sa-input"
                  />
                  <button
                    onClick={async () => {
                      const d = newAllowDomain.trim().toLowerCase()
                      if (!d) return
                      const next = appendAuditLog(
                        {
                          ...state,
                          domainRules: {
                            ...state.domainRules,
                            allowlist: [...state.domainRules.allowlist, d],
                          },
                        },
                        actor,
                        'DOMAIN_ALLOWLIST_ADDED',
                        d,
                        'Added verified domain'
                      )
                      onUpdateState(next)
                      setNewAllowDomain('')
                    }}
                    className="sa-btn"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#fda4af' }}>
                  Spam / Disposable Blocklist
                </div>
                <div className="sa-actions-row">
                  {state.domainRules.blocklist.map((d) => (
                    <span key={d} className="sa-badge-red">
                      {d}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={newBlockDomain}
                    onChange={(e) => setNewBlockDomain(e.target.value)}
                    placeholder="e.g. spammail.org"
                    className="sa-input"
                  />
                  <button
                    onClick={async () => {
                      const d = newBlockDomain.trim().toLowerCase()
                      if (!d) return
                      const next = appendAuditLog(
                        {
                          ...state,
                          domainRules: {
                            ...state.domainRules,
                            blocklist: [...state.domainRules.blocklist, d],
                          },
                        },
                        actor,
                        'DOMAIN_BLOCKLIST_ADDED',
                        d,
                        'Blocked disposable domain'
                      )
                      onUpdateState(next)
                      setNewBlockDomain('')
                    }}
                    className="sa-btn"
                  >
                    Block
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {tab === 'logs' && (
        <div className="sa-list-panel">
          {state.auditLogs.map((log) => (
            <div key={log.id} className="sa-list-row">
              <div style={{ fontSize: 12 }}>
                <span className="sa-badge-indigo" style={{ fontFamily: 'monospace' }}>
                  {log.action}
                </span>{' '}
                <strong style={{ color: '#fff' }}>{log.target}</strong>
                <span style={{ color: '#94a3b8' }}> — {log.reason}</span>
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                {log.actor} · {new Date(log.timestamp).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TEAM MEMBERS MODAL (PRIVACY-SAFE: NO CHAT/FILES) */}
      {modalTeam && (
        <div className="sa-modal-backdrop" onClick={() => setInspectTeamId(null)}>
          <div className="sa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sa-modal-head">
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#fff' }}>
                  {modalTeam.name} — Member Directory
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 11, color: '#34d399' }}>
                  <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                  Metadata only: Team chats, files, and private resources are hidden.
                </p>
              </div>
              <button onClick={() => setInspectTeamId(null)} className="sa-modal-close">
                <X size={16} />
              </button>
            </div>

            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {(inspectedTeam?.members || []).map((m, idx) => (
                <div key={`${m.name}-${idx}`} className="sa-list-row" style={{ padding: '10px 0' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{m.name}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      {m.email || 'No email'} · Role:{' '}
                      <span style={{ color: '#a5b4fc' }}>{m.role}</span>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      onRemoveMemberFromTeam(modalTeam.id, m.email || m.name)
                      const next = appendAuditLog(
                        state,
                        actor,
                        'MEMBER_REMOVED_FROM_TEAM',
                        `${m.name} (${modalTeam.name})`,
                        'Removed by System Admin'
                      )
                      onUpdateState(next)
                    }}
                    className="sa-btn sa-btn-red"
                  >
                    <UserMinus size={12} /> Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {String(tab) === 'ops_security' && liveErrors.length > 0 && (
        <section className="card" style={{ padding: 18, marginTop: 16, display: 'grid', gap: 10 }}>
          <h3 style={{ margin: 0 }}>Live Client Error Monitor ({liveErrors.length})</h3>
          {liveErrors.slice(0, 10).map((err) => (
            <div key={err.id} style={{ padding: 10, borderRadius: 10, border: '1px solid rgba(244,63,94,0.25)', fontSize: 12.5 }}>
              <strong>{err.source || 'app'}:</strong> {err.message}
              <div className="muted" style={{ fontSize: 11 }}>{err.url}</div>
            </div>
          ))}
        </section>
      )}
      {modalTeam && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.68)', backdropFilter: 'blur(6px)', zIndex: 1300, display: 'grid', placeItems: 'center', padding: 20 }} onClick={() => setModalTeam(null)}>
          <div className="card modal-card" style={{ width: 'min(100%, 640px)', maxHeight: '88vh', overflowY: 'auto', padding: 24, display: 'grid', gap: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: 20 }}>{modalTeam.name}</h2>
                  <span className="pill">{modalTeam.mode}</span>
                  {(modalTeam as any).plan === 'pro' && <span className="pill" style={{ background: 'rgba(59,130,246,0.2)', color: '#93c5fd', borderColor: 'rgba(59,130,246,0.4)' }}>PRO</span>}
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>ID: <code>{modalTeam.id}</code></div>
              </div>
              <button className="outline" type="button" onClick={() => setModalTeam(null)}>Close</button>
            </div>

            <div style={{ display: 'grid', gap: 12, padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ fontSize: 13.5 }}>Team Leader</strong>
                <span className="pill" style={{ background: 'rgba(16,185,129,0.16)', color: '#6ee7b7', borderColor: 'rgba(16,185,129,0.35)' }}>
                  {(() => {
                    const u = liveUsers.find((x) => x.uid === modalTeam.createdBy)
                    return u ? `${u.name} (${u.email})` : (modalTeam.createdBy || 'None')
                  })()}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  id="sa-assign-leader-select"
                  defaultValue={modalTeam.createdBy || ''}
                  style={{ flex: 1, minWidth: 200, padding: '7px 10px', borderRadius: 8, background: 'rgba(15,23,42,0.85)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.12)', fontSize: 12.5 }}
                >
                  <option value="" disabled>Select user to assign as Team Leader...</option>
                  {liveUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>{u.name} ({u.email})</option>
                  ))}
                </select>
                <button
                  className="primary"
                  type="button"
                  style={{ padding: '7px 12px', fontSize: 12.5 }}
                  onClick={async () => {
                    const sel = document.getElementById('sa-assign-leader-select') as HTMLSelectElement | null
                    const newLeaderUid = sel?.value
                    if (!newLeaderUid || newLeaderUid === modalTeam.createdBy) return
                    const { arrayUnion, doc, updateDoc } = await import('firebase/firestore')
                    const { db } = await import('../lib/firebase')
                    if (!db) return
                    const updatedRoles: Record<string, string> = { ...(modalTeam.roles || {}) }
                    if (modalTeam.createdBy) updatedRoles[modalTeam.createdBy] = 'member'
                    updatedRoles[newLeaderUid] = 'leader'
                    await updateDoc(doc(db, 'teams', modalTeam.id), {
                      createdBy: newLeaderUid,
                      roles: updatedRoles,
                      members: arrayUnion(newLeaderUid),
                    })
                    const nextMembers = (modalTeam.members || []).includes(newLeaderUid)
                      ? (modalTeam.members || [])
                      : [...(modalTeam.members || []), newLeaderUid]
                    setModalTeam({ ...modalTeam, createdBy: newLeaderUid, roles: updatedRoles, members: nextMembers })
                  }}
                >
                  Change Leader
                </button>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 13.5 }}>Members & Roles ({(modalTeam.members || []).length})</strong>
                <span className="muted" style={{ fontSize: 11.5 }}>Promote to Leader / Co-Leader or Remove</span>
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                {(modalTeam.members || []).length === 0 ? (
                  <span className="muted" style={{ fontSize: 12.5, padding: '8px 0' }}>No members in this workspace yet.</span>
                ) : (
                  (modalTeam.members || []).map((uid) => {
                    const u = liveUsers.find((x) => x.uid === uid)
                    const role = (modalTeam.roles && modalTeam.roles[uid]) || (uid === modalTeam.createdBy ? 'leader' : 'member')
                    const isLeader = uid === modalTeam.createdBy || role === 'leader'
                    const isCoLeader = role === 'co-leader'
                    return (
                      <div key={uid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 13, fontWeight: 500 }}>{u ? `${u.name} (${u.email})` : uid}</span>
                          <span
                            className="pill"
                            style={{
                              fontSize: 11,
                              background: isLeader ? 'rgba(16,185,129,0.16)' : isCoLeader ? 'rgba(59,130,246,0.18)' : 'rgba(255,255,255,0.06)',
                              color: isLeader ? '#6ee7b7' : isCoLeader ? '#93c5fd' : '#cbd5e1',
                              borderColor: isLeader ? 'rgba(16,185,129,0.35)' : isCoLeader ? 'rgba(59,130,246,0.35)' : 'rgba(255,255,255,0.1)',
                            }}
                          >
                            {role}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {!isLeader && (
                            <button
                              className="outline"
                              type="button"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              onClick={async () => {
                                const { doc, updateDoc } = await import('firebase/firestore')
                                const { db } = await import('../lib/firebase')
                                if (!db) return
                                const updatedRoles: Record<string, string> = { ...(modalTeam.roles || {}) }
                                if (modalTeam.createdBy) updatedRoles[modalTeam.createdBy] = 'member'
                                updatedRoles[uid] = 'leader'
                                await updateDoc(doc(db, 'teams', modalTeam.id), { createdBy: uid, roles: updatedRoles })
                                setModalTeam({ ...modalTeam, createdBy: uid, roles: updatedRoles })
                              }}
                            >
                              Make Leader
                            </button>
                          )}
                          {!isLeader && (
                            <button
                              className="outline"
                              type="button"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              onClick={async () => {
                                const { doc, updateDoc } = await import('firebase/firestore')
                                const { db } = await import('../lib/firebase')
                                if (!db) return
                                const nextRole = isCoLeader ? 'member' : 'co-leader'
                                const updatedRoles: Record<string, string> = { ...(modalTeam.roles || {}), [uid]: nextRole }
                                await updateDoc(doc(db, 'teams', modalTeam.id), { [`roles.${uid}`]: nextRole })
                                setModalTeam({ ...modalTeam, roles: updatedRoles })
                              }}
                            >
                              {isCoLeader ? 'Set Member' : 'Make Co-Leader'}
                            </button>
                          )}
                          {!isLeader && (
                            <button
                              className="outline"
                              type="button"
                              style={{ padding: '3px 8px', fontSize: 11, color: '#fda4af', borderColor: 'rgba(244,63,94,0.3)' }}
                              onClick={async () => {
                                const { arrayRemove, doc, updateDoc } = await import('firebase/firestore')
                                const { db } = await import('../lib/firebase')
                                if (!db) return
                                await updateDoc(doc(db, 'teams', modalTeam.id), { members: arrayRemove(uid) })
                                setModalTeam({ ...modalTeam, members: (modalTeam.members || []).filter((m) => m !== uid) })
                              }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                <select
                  id="sa-add-member-select"
                  defaultValue=""
                  style={{ flex: 1, minWidth: 200, padding: '7px 10px', borderRadius: 8, background: 'rgba(15,23,42,0.85)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.12)', fontSize: 12.5 }}
                >
                  <option value="" disabled>Add a user to this team...</option>
                  {liveUsers
                    .filter((u) => !(modalTeam.members || []).includes(u.uid))
                    .map((u) => (
                      <option key={u.uid} value={u.uid}>{u.name} ({u.email})</option>
                    ))}
                </select>
                <button
                  className="outline"
                  type="button"
                  style={{ padding: '7px 12px', fontSize: 12.5 }}
                  onClick={async () => {
                    const sel = document.getElementById('sa-add-member-select') as HTMLSelectElement | null
                    const newUid = sel?.value
                    if (!newUid) return
                    const { arrayUnion, doc, updateDoc } = await import('firebase/firestore')
                    const { db } = await import('../lib/firebase')
                    if (!db) return
                    const updatedRoles: Record<string, string> = { ...(modalTeam.roles || {}), [newUid]: 'member' }
                    await updateDoc(doc(db, 'teams', modalTeam.id), {
                      members: arrayUnion(newUid),
                      [`roles.${newUid}`]: 'member',
                    })
                    setModalTeam({
                      ...modalTeam,
                      members: [...(modalTeam.members || []), newUid],
                      roles: updatedRoles,
                    })
                  }}
                >
                  + Add Member
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
              <button className="primary" type="button" onClick={async () => {
                const { doc, updateDoc } = await import('firebase/firestore')
                const { db } = await import('../lib/firebase')
                if (db) await updateDoc(doc(db, 'teams', modalTeam.id), { mode: 'startup', plan: 'pro' })
                window.alert(`Upgraded ${modalTeam.name} to Pro!`)
                setModalTeam(null)
              }}>Upgrade to Pro</button>
              <button className="outline" type="button" onClick={async () => {
                const { doc, updateDoc } = await import('firebase/firestore')
                const { db } = await import('../lib/firebase')
                if (db) await updateDoc(doc(db, 'teams', modalTeam.id), { status: 'suspended' })
                window.alert(`Suspended ${modalTeam.name}`)
                setModalTeam(null)
              }}>Suspend Team</button>
              <button className="outline" type="button" style={{ color: '#fda4af', borderColor: 'rgba(244,63,94,0.35)' }} onClick={async () => {
                if (!window.confirm(`Permanently delete ${modalTeam.name}?`)) return
                const { deleteDoc, doc } = await import('firebase/firestore')
                const { db } = await import('../lib/firebase')
                if (db) await deleteDoc(doc(db, 'teams', modalTeam.id))
                setModalTeam(null)
              }}>Delete Team</button>
            </div>
          </div>
        </div>
      )}
      {modalUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.68)', backdropFilter: 'blur(6px)', zIndex: 1300, display: 'grid', placeItems: 'center', padding: 20 }} onClick={() => setModalUser(null)}>
          <div className="card" style={{ width: 'min(100%, 520px)', padding: 24, display: 'grid', gap: 14 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19 }}>{modalUser.name}</h2>
                <div className="muted" style={{ fontSize: 12 }}>@{modalUser.username || 'no-username'} | {modalUser.email}</div>
              </div>
              <button className="outline" type="button" onClick={() => setModalUser(null)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              <div><strong>University:</strong> {modalUser.university || 'Not set'}</div>
              <div><strong>UID:</strong> <code>{modalUser.uid}</code></div>
              <div><strong>Workspaces:</strong> {liveTeams.filter((t) => t.members.includes(modalUser.uid) || t.createdBy === modalUser.uid).map((t) => t.name).join(', ') || 'None'}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
              <button className="outline" type="button" onClick={async () => {
                const msg = window.prompt(`Send official notice to ${modalUser.name}:`)
                if (!msg) return
                const { doc, setDoc } = await import('firebase/firestore')
                const { db } = await import('../lib/firebase')
                if (db) await setDoc(doc(db, 'users', modalUser.uid), { adminNotice: msg }, { merge: true })
                window.alert('Notice sent!')
              }}>Send Notice</button>
              <button className="outline" type="button" onClick={async () => {
                const { doc, setDoc } = await import('firebase/firestore')
                const { db } = await import('../lib/firebase')
                if (db) await setDoc(doc(db, 'users', modalUser.uid), { status: 'active' }, { merge: true })
                window.alert(`${modalUser.name} set to Active!`)
              }}>Unban / Activate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
