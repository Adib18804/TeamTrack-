import { arrayUnion, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'

export type TeamStatus = 'Active' | 'Suspended'
export type TeamPlan = 'Free (Student)' | 'Pro (Startup/Research)'
export type UserModStatus = 'Active' | 'Warned' | 'Suspended' | 'Banned'
export type ReportCategory = 'Harassment / Abuse' | 'Profanity / Hate Speech' | 'Spam / Fake Team' | 'Bug Report' | 'Feature Request'
export type ReportStatus = 'Open' | 'In Progress' | 'Resolved' | 'Dismissed'

export interface AdminUserRecord {
  id: string
  name: string
  email: string
  university: string
  status: UserModStatus
  warnings: number
  lastWarningReason?: string
  cooldownUntil?: string
  appealNote?: string
}

export interface AdminReportTicket {
  id: string
  type: 'violation' | 'support'
  category: ReportCategory
  reporterName: string
  reporterEmail: string
  targetUserEmail?: string
  targetTeamId?: string
  targetTeamName?: string
  description: string
  status: ReportStatus
  createdAt: string
  resolutionNote?: string
}

export interface AdminAuditLog {
  id: string
  timestamp: string
  actor: string
  action: string
  target: string
  reason: string
}

export interface GlobalAnnouncement {
  active: boolean
  type: 'info' | 'warning' | 'maintenance'
  message: string
  updatedAt: string
}

export interface FeatureFlags {
  allowRegistrations: boolean
  startupModeEnabled: boolean
  githubIntegrationEnabled: boolean
  fileSharingEnabled: boolean
}

export interface DomainRules {
  allowlist: string[]
  blocklist: string[]
}

export interface TeamAdminMeta {
  status: TeamStatus
  plan: TeamPlan
  storageUsedMb: number
  storageLimitMb: number
  memberLimit: number
  suspendedReason?: string
}

export interface ManagedClub {
  id: string
  name: string
  university: string
  presidentEmail: string
  status: 'verified' | 'pending' | 'frozen'
  badges: string[]
  issueNote?: string
}

export const INITIAL_MANAGED_CLUBS: ManagedClub[] = [
  {
    id: 'club-diu-cpc',
    name: 'DIU Computer & Programming Club',
    university: 'DIU',
    presidentEmail: 'president@diucpc.org',
    status: 'verified',
    badges: ['🏆 Hackathon Champion', '💻 Coding Contest Host', '🌟 500+ Members'],
  },
  {
    id: 'club-buet-robotics',
    name: 'BUET Robotics Society',
    university: 'BUET',
    presidentEmail: 'lead@buetrobotics.org',
    status: 'verified',
    badges: ['🔬 Top Research Club'],
  },
  {
    id: 'club-nsu-esports',
    name: 'NSU Esports & Gaming Guild',
    university: 'NSU',
    presidentEmail: 'captain@nsuesports.org',
    status: 'pending',
    badges: ['🎮 Esports Winner'],
    issueNote: 'Pending official university domain verification',
  },
]

export interface SuperAdminState {
  clubs?: ManagedClub[]
  teamMeta: Record<string, TeamAdminMeta>
  users: AdminUserRecord[]
  reports: AdminReportTicket[]
  auditLogs: AdminAuditLog[]
  announcement: GlobalAnnouncement
  featureFlags: FeatureFlags
  domainRules: DomainRules
  subscriptions?: Array<{
    id: string
    teamName: string
    plan: 'Startup Pro' | 'Pro Research'
    status: 'Active' | 'Trial' | 'Past Due' | 'Refunded'
    expiresAt: string
    amountUsd: number
    method: 'Stripe' | 'SSLCommerz' | 'bKash'
    invoiceId: string
  }>
  promoCodes?: Array<{
    id: string
    code: string
    discountPercent: number
    maxUses: number
    usedCount: number
    expiresAt: string
    active: boolean
  }>
  storageQuotas?: Array<{
    teamId: string
    teamName: string
    usedMb: number
    limitMb: number
    apiCallsToday: number
    apiLimit: number
  }>
  adminStaff?: Array<{
    id: string
    email: string
    role: 'System Owner' | 'Support Agent' | 'Moderator' | 'Billing Admin'
    twoFactorEnabled: boolean
    lastActive: string
  }>
  adminSessions?: Array<{
    id: string
    device: string
    ip: string
    active: boolean
    lastSeen: string
  }>
  spamAlerts?: Array<{
    id: string
    targetEmail: string
    reason: string
    severity: 'high' | 'medium'
    createdAt: string
    status: 'open' | 'resolved'
  }>
  templates?: Array<{
    id: string
    name: string
    trigger: string
    subject: string
    body: string
  }>
  gdprRequests?: Array<{
    id: string
    userEmail: string
    requestedAt: string
    scheduledPurgeAt: string
    status: 'pending' | 'completed'
  }>
  takedownLogs?: Array<{
    id: string
    teamName: string
    reason: string
    referenceId: string
    createdAt: string
    status: 'frozen' | 'cleared'
  }>
  errorLogs?: Array<{
    id: string
    source: 'Frontend' | 'Auth' | 'Firestore'
    message: string
    count: number
    lastSeen: string
    status: 'open' | 'resolved'
  }>
  maintenanceSchedule?: {
    enabled: boolean
    windowStart: string
    windowEnd: string
    notice: string
  }
  integrations?: Array<{
    name: string
    status: 'operational' | 'degraded'
    latencyMs: number
  }>
}

const STORAGE_KEY = 'teamtracks-super-admin-state-v1'

const DEFAULT_STATE: SuperAdminState = {
  teamMeta: {},
  users: [
    {
      id: 'u-1',
      name: 'Mohammad Adib Abtahi',
      email: 'adib@diu.edu.bd',
      university: 'DIU',
      status: 'Active',
      warnings: 0,
    },
    {
      id: 'u-2',
      name: 'Alex Rivera',
      email: 'alex@buet.ac.bd',
      university: 'BUET',
      status: 'Active',
      warnings: 0,
    },
    {
      id: 'u-3',
      name: 'Maya Khan',
      email: 'maya@nsu.edu',
      university: 'NSU',
      status: 'Active',
      warnings: 0,
    },
  ],
  reports: [
    {
      id: 'rep-101',
      type: 'violation',
      category: 'Spam / Fake Team',
      reporterName: 'Alex Rivera',
      reporterEmail: 'alex@buet.ac.bd',
      targetUserEmail: 'spammer@tempmail.com',
      targetTeamName: 'Free Crypto Signals',
      description: 'Creating repeated promotional teams and spamming invites.',
      status: 'Open',
      createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    },
    {
      id: 'rep-102',
      type: 'support',
      category: 'Feature Request',
      reporterName: 'Maya Khan',
      reporterEmail: 'maya@nsu.edu',
      description: 'Please add BibTeX export for Research Paper Tracker.',
      status: 'In Progress',
      createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
    },
  ],
  auditLogs: [
    {
      id: 'log-1',
      timestamp: new Date(Date.now() - 3600 * 1000 * 12).toISOString(),
      actor: 'Super Admin',
      action: 'SYSTEM_INIT',
      target: 'Platform Governance',
      reason: 'Initialized immutable audit log & strict team privacy boundary.',
    },
  ],
  announcement: {
    active: false,
    type: 'info',
    message: '',
    updatedAt: new Date().toISOString(),
  },
  featureFlags: {
    allowRegistrations: true,
    startupModeEnabled: true,
    githubIntegrationEnabled: true,
    fileSharingEnabled: true,
  },
  domainRules: {
    allowlist: ['.edu', '.ac.bd', '.edu.bd'],
    blocklist: ['tempmail.com', 'throwaway.email', 'mailinator.com'],
  },
}

export function loadSuperAdminState(): SuperAdminState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<SuperAdminState>
    return {
      ...DEFAULT_STATE,
      ...parsed,
      announcement: { ...DEFAULT_STATE.announcement, ...(parsed.announcement || {}) },
      featureFlags: { ...DEFAULT_STATE.featureFlags, ...(parsed.featureFlags || {}) },
      domainRules: { ...DEFAULT_STATE.domainRules, ...(parsed.domainRules || {}) },
    }
  } catch {
    return DEFAULT_STATE
  }
}

export async function saveSuperAdminState(state: SuperAdminState): Promise<void> {
  const cleanState = JSON.parse(JSON.stringify(state))
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'platformGovernance', 'state'), cleanState, { merge: true })
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanState))
  }
}

export async function submitSupportReport(ticket: AdminReportTicket, entry: AdminAuditLog): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Cloud reporting is unavailable')
  await setDoc(doc(db, 'platformGovernance', 'state'), {
    reports: arrayUnion(ticket),
    auditLogs: arrayUnion(entry),
  }, { merge: true })
}

export function subscribeSuperAdminState(
  onUpdate: (state: SuperAdminState) => void
): () => void {
  if (!isFirebaseConfigured || !db) return () => {}
  return onSnapshot(
    doc(db, 'platformGovernance', 'state'),
    (snap) => {
      if (!snap.exists()) return
      const parsed = snap.data() as Partial<SuperAdminState>
      const merged: SuperAdminState = {
        ...DEFAULT_STATE,
        ...parsed,
        announcement: { ...DEFAULT_STATE.announcement, ...(parsed.announcement || {}) },
        featureFlags: { ...DEFAULT_STATE.featureFlags, ...(parsed.featureFlags || {}) },
        domainRules: { ...DEFAULT_STATE.domainRules, ...(parsed.domainRules || {}) },
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
      } catch {
        // ignore storage quota errors
      }
      onUpdate(merged)
    },
    () => {
      window.dispatchEvent(new CustomEvent('teamtrack-load-error', { detail: 'Could not load platform settings. Please refresh to retry.' }))
    }
  )
}

export function getTeamMeta(state: SuperAdminState, teamId: string, mode?: string): TeamAdminMeta {
  if (state.teamMeta[teamId]) return state.teamMeta[teamId]
  const isPro = mode === 'startup' || mode === 'research'
  return {
    status: 'Active',
    plan: isPro ? 'Pro (Startup/Research)' : 'Free (Student)',
    storageUsedMb: 12,
    storageLimitMb: isPro ? 5120 : 500,
    memberLimit: isPro ? 50 : 15,
  }
}

export function appendAuditLog(
  state: SuperAdminState,
  actor: string,
  action: string,
  target: string,
  reason: string
): SuperAdminState {
  const entry: AdminAuditLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    target,
    reason,
  }
  return {
    ...state,
    auditLogs: [entry, ...state.auditLogs].slice(0, 500),
  }
}
