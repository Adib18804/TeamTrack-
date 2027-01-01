import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from './firebase'

export type Page =
  | 'Dashboard'
  | 'Projects'
  | 'Tasks'
  | 'Learning'
  | 'Research'
  | 'Resources'
  | 'Chat'
  | 'Activity'
  | 'ProSuite'
  | 'Admin'

export type TeamMode = 'student' | 'startup' | 'research'
export type TeamPlan = 'free' | 'pro'

export type ItemKind = Exclude<Page, 'Dashboard' | 'Activity' | 'Admin' | 'ProSuite'>

export interface Team {
  id: string
  name: string
  initials: string
  color: string
  role: 'leader' | 'co-leader' | 'member'
  mode?: TeamMode
  plan?: TeamPlan
}

export interface WorkspaceItem {
  id: string
  teamId: string
  title: string
  kind: ItemKind
  done: boolean
  created: string
  detail: string
  author?: string
  assignee?: string
  deadline?: string
  tags?: string[]
  votes?: number
  progress?: number
  isDecision?: boolean
}

export interface PollOption {
  id: string
  text: string
  votes: string[]
}

export interface ChatAttachment {
  name: string
  size: number
  type: string
  dataUrl: string
}

export interface ChatMessage {
  id: string
  teamId: string
  channel: string
  author: string
  avatar: string
  text: string
  createdAt: string
  pinned?: boolean
  isDecision?: boolean
  attachment?: ChatAttachment
  poll?: {
    question: string
    options: PollOption[]
  }
}

const TEAMS_KEY = 'teamtrack-teams-v2'
const ITEMS_KEY = 'teamtrack-workspace-preview-v1'
const CHAT_KEY = 'teamtrack-chat-v2'

export const DEFAULT_TEAMS: Team[] = [
  { id: 'core-team', name: 'TeamTrack Core', initials: 'TT', color: '#2563EB', role: 'leader', mode: 'student', plan: 'free' },
  { id: 'ai-research', name: 'AI Research Lab', initials: 'AI', color: '#10B981', role: 'co-leader', mode: 'research', plan: 'pro' },
  { id: 'web-club', name: 'Web Dev Club', initials: 'WD', color: '#F59E0B', role: 'member', mode: 'student', plan: 'free' },
]

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as unknown as T) : fallback
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeTeams(uid: string | null, onData: (teams: Team[]) => void): () => void {
  if (isFirebaseConfigured && db && uid) {
    const q = query(collection(db, 'teams'), where('members', 'array-contains', uid))
    return onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          onData(DEFAULT_TEAMS)
          return
        }
        const teams = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Team, 'id'>) }))
        onData(teams)
      },
      () => onData(readLocal(TEAMS_KEY, DEFAULT_TEAMS))
    )
  }
  onData(readLocal(TEAMS_KEY, DEFAULT_TEAMS))
  return () => {}
}

export async function createTeam(
  name: string,
  uid: string | null,
  mode: TeamMode = 'student',
): Promise<Team> {
  const clean = name.trim()
  const initials = clean
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'TM'
  const palette = ['#2563EB', '#10B981', '#F59E0B', '#6366F1', '#0EA5E9']
  const color = palette[clean.length % palette.length]
  const plan: TeamPlan = mode === 'student' ? 'free' : 'pro'

  if (isFirebaseConfigured && db && uid) {
    const ref = await addDoc(collection(db, 'teams'), {
      name: clean,
      initials,
      color,
      role: 'leader',
      mode,
      plan,
      members: [uid],
      createdAt: serverTimestamp(),
    })
    return { id: ref.id, name: clean, initials, color, role: 'leader', mode, plan }
  }

  const next: Team = { id: window.crypto.randomUUID(), name: clean, initials, color, role: 'leader', mode, plan }
  const existing = readLocal(TEAMS_KEY, DEFAULT_TEAMS)
  writeLocal(TEAMS_KEY, [...existing, next])
  return next
}

export function subscribeItems(
  teamId: string,
  uid: string | null,
  onData: (items: WorkspaceItem[]) => void
): () => void {
  if (isFirebaseConfigured && db && uid) {
    const q = query(
      collection(db, 'workspaceItems'),
      where('teamId', '==', teamId),
      orderBy('created', 'asc')
    )
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorkspaceItem, 'id'>),
        }))
        onData(items)
      },
      () => {
        const local = readLocal<WorkspaceItem[]>(ITEMS_KEY, [])
        onData(local.filter((i) => !i.teamId || i.teamId === teamId))
      }
    )
  }

  const local = readLocal<WorkspaceItem[]>(ITEMS_KEY, [])
  onData(local.filter((i) => !i.teamId || i.teamId === teamId))
  return () => {}
}

export async function createWorkspaceItem(
  item: Omit<WorkspaceItem, 'id' | 'created'>,
  uid: string | null
): Promise<WorkspaceItem> {
  const created = new Date().toISOString()
  if (isFirebaseConfigured && db && uid) {
    const ref = await addDoc(collection(db, 'workspaceItems'), {
      ...item,
      created,
      uid,
    })
    return { ...item, id: ref.id, created }
  }

  const next: WorkspaceItem = { ...item, id: window.crypto.randomUUID(), created }
  const existing = readLocal<WorkspaceItem[]>(ITEMS_KEY, [])
  writeLocal(ITEMS_KEY, [...existing, next])
  return next
}

export async function toggleWorkspaceItem(id: string, done: boolean, uid: string | null): Promise<void> {
  if (isFirebaseConfigured && db && uid) {
    await updateDoc(doc(db, 'workspaceItems', id), { done })
    return
  }
  const existing = readLocal<WorkspaceItem[]>(ITEMS_KEY, [])
  writeLocal(
    ITEMS_KEY,
    existing.map((i) => (i.id === id ? { ...i, done } : i))
  )
}

export async function updateWorkspaceItem(
  id: string,
  patch: Partial<WorkspaceItem>,
  uid: string | null
): Promise<void> {
  if (isFirebaseConfigured && db && uid) {
    await updateDoc(doc(db, 'workspaceItems', id), patch)
    return
  }
  const existing = readLocal<WorkspaceItem[]>(ITEMS_KEY, [])
  writeLocal(
    ITEMS_KEY,
    existing.map((i) => (i.id === id ? { ...i, ...patch } : i))
  )
}

export async function deleteWorkspaceItem(id: string, uid: string | null): Promise<void> {
  if (isFirebaseConfigured && db && uid) {
    await deleteDoc(doc(db, 'workspaceItems', id))
    return
  }
  const existing = readLocal<WorkspaceItem[]>(ITEMS_KEY, [])
  writeLocal(
    ITEMS_KEY,
    existing.filter((i) => i.id !== id)
  )
}

export function subscribeMessages(
  teamId: string,
  channel: string,
  uid: string | null,
  onData: (messages: ChatMessage[]) => void
): () => void {
  if (isFirebaseConfigured && db && uid) {
    const q = query(
      collection(db, 'chatMessages'),
      where('teamId', '==', teamId),
      where('channel', '==', channel),
      orderBy('createdAt', 'asc')
    )
    return onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }))
        onData(msgs)
      },
      () => {
        const local = readLocal<ChatMessage[]>(CHAT_KEY, [])
        onData(local.filter((m) => m.teamId === teamId && m.channel === channel))
      }
    )
  }

  const local = readLocal<ChatMessage[]>(CHAT_KEY, [])
  onData(local.filter((m) => m.teamId === teamId && m.channel === channel))
  return () => {}
}

export async function sendChatMessage(
  msg: Omit<ChatMessage, 'id' | 'createdAt'>,
  uid: string | null
): Promise<ChatMessage> {
  const createdAt = new Date().toISOString()
  if (isFirebaseConfigured && db && uid) {
    const ref = await addDoc(collection(db, 'chatMessages'), {
      ...msg,
      createdAt,
      uid,
    })
    return { ...msg, id: ref.id, createdAt }
  }

  const next: ChatMessage = { ...msg, id: window.crypto.randomUUID(), createdAt }
  const existing = readLocal<ChatMessage[]>(CHAT_KEY, [])
  writeLocal(CHAT_KEY, [...existing, next])
  return next
}

export interface UserProfile {
  uid: string
  name: string
  email: string
  university: string
  interestedDomain: string
  futureGoal: string
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  writeLocal('teamtrack-user-profile-v1', [profile])
  if (isFirebaseConfigured && db && profile.uid) {
    await setDoc(doc(db, 'users', profile.uid), {
      ...profile,
      updatedAt: serverTimestamp(),
    }, { merge: true })
  }
}

export async function updateChatMessage(
  id: string,
  patch: Partial<ChatMessage>,
  uid: string | null
): Promise<void> {
  if (isFirebaseConfigured && db && uid) {
    await updateDoc(doc(db, 'chatMessages', id), patch)
    return
  }
  const existing = readLocal<ChatMessage[]>(CHAT_KEY, [])
  writeLocal(
    CHAT_KEY,
    existing.map((m) => (m.id === id ? { ...m, ...patch } : m))
  )
}
