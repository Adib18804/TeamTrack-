import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage'
import { db, isFirebaseConfigured, storage } from './firebase'

export type Page =
  | 'Dashboard'
  | 'Projects'
  | 'Tasks'
  | 'Learning'
  | 'Research'
  | 'Resources'
  | 'Chat'
  | 'Activity'
  | 'Explore'
  | 'Club'
  | 'ProSuite'
  | 'Admin'

export type TeamMode = 'student' | 'startup' | 'research'
export type TeamPlan = 'free' | 'pro'

export type ItemKind = Exclude<Page, 'Dashboard' | 'Activity' | 'Admin' | 'ProSuite' | 'Club'>

export interface Team {
  id: string
  name: string
  initials: string
  color: string
  role: 'leader' | 'co-leader' | 'member'
  mode?: TeamMode
  templateId?: string
  plan?: TeamPlan
  createdBy?: string
  roles?: Record<string, 'leader' | 'co-leader' | 'member'>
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
  url?: string
  dataUrl?: string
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

export interface TaskThreadComment {
  id: string
  teamId: string
  itemId: string
  author: string
  text: string
  createdAt: string
  uid?: string
}

export interface ApprovalRequestRecord {
  id: string
  teamId: string
  requestedBy: string
  action: string
  target: string
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  uid?: string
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

function readLocalObject<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new Event('teamtrack-preview-updated'))
}

function reportLoadError(area: string) {
  if (area !== 'workspace module') { window.dispatchEvent(new CustomEvent('teamtrack-load-error', { detail: `Could not load ${area}. Please refresh to retry.` })) } else { console.warn('Optional module load:', area) }
}

export function subscribeTeams(uid: string | null, onData: (teams: Team[]) => void, isAdmin = false): () => void {
  if (isFirebaseConfigured && db && uid) {
    const q = isAdmin
      ? query(collection(db, 'teams'))
      : query(collection(db, 'teams'), where('members', 'array-contains', uid))
    return onSnapshot(
      q,
      (snap) => {
        const teams = snap.docs.map((d) => {
          const data = d.data() as Omit<Team, 'id'>
          const myRole = data.roles?.[uid] ?? data.role ?? 'member'
          return { id: d.id, ...data, role: myRole }
        })
        onData(teams)
      },
      () => { onData([]); reportLoadError('workspaces') }
    )
  }
  onData(isFirebaseConfigured ? [] : readLocal(TEAMS_KEY, DEFAULT_TEAMS))
  return () => {}
}

export async function createTeam(
  name: string,
  uid: string | null,
  mode: TeamMode = 'student',
  templateId?: string,
): Promise<Team> {
  const clean = name.trim()
  const initials =
    clean
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'TM'
  const palette = ['#2563EB', '#10B981', '#F59E0B', '#6366F1', '#0EA5E9']
  const color = palette[clean.length % palette.length]
  const plan: TeamPlan = mode === 'student' ? 'free' : 'pro'

  if (isFirebaseConfigured && db && uid) {
    const roles: Record<string, 'leader' | 'co-leader' | 'member'> = { [uid]: 'leader' }
    const ref = await addDoc(collection(db, 'teams'), {
      name: clean,
      initials,
      color,
      role: 'leader',
      mode,
      ...(templateId ? { templateId } : {}),
      plan,
      members: [uid],
      roles,
      createdBy: uid,
      createdAt: serverTimestamp(),
    })
    return { id: ref.id, name: clean, initials, color, role: 'leader', mode, plan, templateId, createdBy: uid, roles }
  }

  const next: Team = { id: window.crypto.randomUUID(), name: clean, initials, color, role: 'leader', mode, plan, templateId }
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
      () => { onData([]); reportLoadError('workspace items') }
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
      () => { onData([]); reportLoadError('chat messages') }
    )
  }

  const local = readLocal<ChatMessage[]>(CHAT_KEY, [])
  onData(local.filter((m) => m.teamId === teamId && m.channel === channel))
  return () => {}
}

export function subscribeDecisions(
  teamId: string,
  uid: string | null,
  onData: (messages: ChatMessage[]) => void
): () => void {
  if (isFirebaseConfigured && db && uid) {
    const q = query(collection(db, 'chatMessages'), where('teamId', '==', teamId))
    return onSnapshot(
      q,
      (snap) => {
        const decisions = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
          .filter((m) => m.isDecision || m.pinned)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        onData(decisions)
      },
      () => { onData([]); reportLoadError('decisions') }
    )
  }
  const local = readLocal<ChatMessage[]>(CHAT_KEY, [])
  onData(local.filter((m) => m.teamId === teamId && (m.isDecision || m.pinned)))
  return () => {}
}

export async function uploadChatAttachment(
  teamId: string,
  file: File
): Promise<ChatAttachment> {
  if (!isFirebaseConfigured || !storage) {
    throw new Error('Cloud file storage is not available in preview mode.')
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `teams/${teamId}/chat/${Date.now()}_${safeName}`
  const ref = storageRef(storage, path)
  await uploadBytes(ref, file, {
    contentType: file.type || 'application/octet-stream',
  })
  const url = await getDownloadURL(ref)
  return {
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
    url,
  }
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

export function subscribeTaskComments(
  teamId: string,
  itemId: string,
  uid: string | null,
  onData: (comments: TaskThreadComment[]) => void
): () => void {
  const storageKey = `teamtrack-task-thread-${itemId}`
  if (isFirebaseConfigured && db && uid) {
    const q = query(
      collection(db, 'taskThreads'),
      where('teamId', '==', teamId),
      where('itemId', '==', itemId)
    )
    return onSnapshot(
      q,
      (snap) => {
        const comments = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<TaskThreadComment, 'id'>) }))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        onData(comments)
      },
      () => { onData([]); reportLoadError('task comments') }
    )
  }
  onData(readLocal<TaskThreadComment[]>(storageKey, []))
  return () => {}
}

export async function addTaskComment(
  comment: Omit<TaskThreadComment, 'id' | 'createdAt'>,
  uid: string | null
): Promise<TaskThreadComment> {
  const createdAt = new Date().toISOString()
  if (isFirebaseConfigured && db && uid) {
    const ref = await addDoc(collection(db, 'taskThreads'), {
      ...comment,
      createdAt,
      uid,
    })
    return { ...comment, id: ref.id, createdAt, uid }
  }
  const storageKey = `teamtrack-task-thread-${comment.itemId}`
  const next: TaskThreadComment = { ...comment, id: `tc-${Date.now()}`, createdAt }
  const existing = readLocal<TaskThreadComment[]>(storageKey, [])
  writeLocal(storageKey, [...existing, next])
  return next
}

export function subscribeApprovals(
  teamId: string,
  uid: string | null,
  onData: (requests: ApprovalRequestRecord[]) => void
): () => void {
  const storageKey = `teamtrack-approvals-${teamId}`
  if (isFirebaseConfigured && db && uid) {
    const q = query(collection(db, 'approvalRequests'), where('teamId', '==', teamId))
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ApprovalRequestRecord, 'id'>) }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        onData(list)
      },
      () => { onData([]); reportLoadError('approval requests') }
    )
  }
  onData(readLocal<ApprovalRequestRecord[]>(storageKey, []))
  return () => {}
}

export async function createApprovalRequest(
  req: Omit<ApprovalRequestRecord, 'id' | 'createdAt' | 'status'>,
  uid: string | null
): Promise<ApprovalRequestRecord> {
  const createdAt = new Date().toISOString()
  if (isFirebaseConfigured && db && uid) {
    const ref = await addDoc(collection(db, 'approvalRequests'), {
      ...req,
      status: 'pending',
      createdAt,
      uid,
    })
    return { ...req, id: ref.id, status: 'pending', createdAt, uid }
  }
  const storageKey = `teamtrack-approvals-${req.teamId}`
  const next: ApprovalRequestRecord = { ...req, id: `app-${Date.now()}`, status: 'pending', createdAt }
  const existing = readLocal<ApprovalRequestRecord[]>(storageKey, [])
  writeLocal(storageKey, [next, ...existing])
  return next
}

export async function decideApprovalRequest(
  teamId: string,
  id: string,
  status: 'approved' | 'rejected',
  uid: string | null
): Promise<void> {
  if (isFirebaseConfigured && db && uid) {
    await updateDoc(doc(db, 'approvalRequests', id), { status })
    return
  }
  const storageKey = `teamtrack-approvals-${teamId}`
  const existing = readLocal<ApprovalRequestRecord[]>(storageKey, [])
  writeLocal(
    storageKey,
    existing.map((r) => (r.id === id ? { ...r, status } : r))
  )
}

export function subscribeTeamModule<T>(
  teamId: string,
  moduleKey: string,
  uid: string | null,
  fallback: T,
  onData: (value: T) => void
): () => void {
  const localKey = `teamtrack-mod-${teamId}__${moduleKey}`
  if (isFirebaseConfigured && db && uid) {
    const docRef = doc(db, 'teamModules', `${teamId}__${moduleKey}`)
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { payload?: T }
          if (data.payload !== undefined) {
            onData(data.payload)
            return
          }
        }
        onData(fallback)
      },
      () => { onData(fallback); reportLoadError('workspace module') }
    )
  }
  onData(readLocalObject<T>(localKey, fallback))
  return () => {}
}

export async function saveTeamModule<T>(
  teamId: string,
  moduleKey: string,
  payload: T,
  uid: string | null
): Promise<void> {
  const localKey = `teamtrack-mod-${teamId}__${moduleKey}`
  if (isFirebaseConfigured && db && uid) {
    await setDoc(
      doc(db, 'teamModules', `${teamId}__${moduleKey}`),
      {
        teamId,
        moduleKey,
        payload,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      },
      { merge: true }
    )
  } else {
    writeLocal(localKey, payload)
  }
}

export interface UserProfile {
  uid: string
  name: string
  email: string
  university: string
  interestedDomain: string
  futureGoal: string
  bio?: string
  githubUrl?: string
  linkedinUrl?: string
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured && db) {
    const snapshot = await getDoc(doc(db, 'users', uid))
    return snapshot.exists() ? snapshot.data() as UserProfile : null
  }
  return readLocal<UserProfile[]>('teamtrack-user-profile-v1', []).find((profile) => profile.uid === uid) ?? null
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (isFirebaseConfigured && db && profile.uid) {
    await setDoc(
      doc(db, 'users', profile.uid),
      {
        ...profile,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    )
  } else {
    writeLocal('teamtrack-user-profile-v1', [profile])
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

export type JoinRequest = {
  id: string
  teamId: string
  userId: string
  userEmail: string
  userName: string
  status: 'pending' | 'approved' | 'rejected'
}

function parseTeamIdFromInvite(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed)
      const q = url.searchParams.get('join') || url.searchParams.get('team')
      if (q) return q.trim()
      const parts = url.pathname.split('/').filter(Boolean)
      return parts[parts.length - 1] || trimmed
    }
  } catch {
    // fallback to raw code
  }
  return trimmed
}

export async function submitJoinRequest(
  teamIdOrLink: string,
  requester: { uid: string; email: string; displayName?: string }
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.')
  const teamId = parseTeamIdFromInvite(teamIdOrLink)
  if (!teamId) throw new Error('Please enter a valid invite link or team code.')
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  await addDoc(collection(db, 'joinRequests'), {
    teamId,
    userId: requester.uid,
    userEmail: requester.email,
    userName: requester.displayName || requester.email.split('@')[0] || 'User',
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return teamId
}

export function subscribeTeamJoinRequests(
  teamId: string,
  onData: (requests: JoinRequest[]) => void
): () => void {
  if (!db || !teamId) {
    onData([])
    return () => {}
  }
  let unsub: (() => void) | null = null
  let cancelled = false
  import('firebase/firestore').then(({ collection, onSnapshot, query, where }) => {
    if (cancelled || !db) return
    const q = query(
      collection(db, 'joinRequests'),
      where('teamId', '==', teamId),
      where('status', '==', 'pending')
    )
    unsub = onSnapshot(
      q,
      (snap) => {
        const list: JoinRequest[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>
          return {
            id: d.id,
            teamId: String(data.teamId || ''),
            userId: String(data.userId || ''),
            userEmail: String(data.userEmail || ''),
            userName: String(data.userName || 'User'),
            status: (data.status as JoinRequest['status']) || 'pending',
          }
        })
        onData(list)
      },
      () => onData([])
    )
  })
  return () => {
    cancelled = true
    if (unsub) unsub()
  }
}

export async function respondToJoinRequest(
  requestId: string,
  teamId: string,
  userId: string,
  approve: boolean
): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.')
  const { arrayUnion, doc, updateDoc } = await import('firebase/firestore')
  if (approve) {
    await updateDoc(doc(db, 'teams', teamId), {
      members: arrayUnion(userId),
      ['roles.' + userId]: 'member',
    })
  }
  await updateDoc(doc(db, 'joinRequests', requestId), {
    status: approve ? 'approved' : 'rejected',
  })
}

export type TeamInvite = {
  id: string
  teamId: string
  teamName: string
  fromUserId: string
  fromUserName: string
  toUserId: string
  status: 'pending' | 'accepted' | 'declined'
}

export type FriendRequest = {
  id: string
  fromUserId: string
  fromUserName: string
  fromUsername: string
  toUserId: string
  toUsername: string
  status: 'pending' | 'accepted' | 'declined'
}

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_]/g, '')
}

export async function claimUsername(
  uid: string,
  email: string,
  displayName: string,
  rawUsername: string
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.')
  const username = normalizeUsername(rawUsername)
  if (username.length < 3 || username.length > 24) {
    throw new Error('Username must be 3-24 characters (letters, numbers, underscore).')
  }
  const { doc, getDoc, serverTimestamp, setDoc } = await import('firebase/firestore')
  const ref = doc(db, 'usernames', username)
  const snap = await getDoc(ref)
  if (snap.exists() && snap.data()?.uid !== uid) {
    throw new Error('@' + username + ' is already taken.')
  }
  await setDoc(ref, { uid, username, displayName: displayName || email.split('@')[0] || 'User', email, updatedAt: serverTimestamp() })
  await setDoc(doc(db, 'users', uid), { uid, username, email, displayName: displayName || email.split('@')[0] || 'User' }, { merge: true })
  return username
}

export async function resolveUsername(rawUsername: string): Promise<{ uid: string; username: string; displayName: string; email: string } | null> {
  if (!db) return null
  const username = normalizeUsername(rawUsername)
  if (!username) return null
  const { doc, getDoc } = await import('firebase/firestore')
  const snap = await getDoc(doc(db, 'usernames', username))
  if (!snap.exists()) return null
  const d = snap.data() as Record<string, unknown>
  return {
    uid: String(d.uid || ''),
    username: String(d.username || username),
    displayName: String(d.displayName || 'User'),
    email: String(d.email || ''),
  }
}

export async function sendTeamInviteByUsername(
  teamId: string,
  teamName: string,
  fromUser: { uid: string; displayName?: string; email?: string },
  targetUsername: string
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.')
  const target = await resolveUsername(targetUsername)
  if (!target || !target.uid) throw new Error('User @' + normalizeUsername(targetUsername) + ' not found.')
  if (target.uid === fromUser.uid) throw new Error('You cannot invite yourself.')
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  await addDoc(collection(db, 'teamInvites'), {
    teamId,
    teamName,
    fromUserId: fromUser.uid,
    fromUserName: fromUser.displayName || fromUser.email || 'Leader',
    toUserId: target.uid,
    toUsername: target.username,
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return target.username
}

export function subscribeMyTeamInvites(uid: string, onData: (invites: TeamInvite[]) => void): () => void {
  if (!db || !uid) { onData([]); return () => {} }
  let unsub: (() => void) | null = null
  let cancelled = false
  import('firebase/firestore').then(({ collection, onSnapshot, query, where }) => {
    if (cancelled || !db) return
    const q = query(collection(db, 'teamInvites'), where('toUserId', '==', uid), where('status', '==', 'pending'))
    unsub = onSnapshot(q, (snap) => {
      onData(snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        return {
          id: d.id,
          teamId: String(data.teamId || ''),
          teamName: String(data.teamName || 'Team'),
          fromUserId: String(data.fromUserId || ''),
          fromUserName: String(data.fromUserName || 'Leader'),
          toUserId: String(data.toUserId || ''),
          status: (data.status as TeamInvite['status']) || 'pending',
        }
      }))
    }, () => onData([]))
  })
  return () => { cancelled = true; if (unsub) unsub() }
}

export async function respondToTeamInvite(inviteId: string, teamId: string, uid: string, accept: boolean): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.')
  const { arrayUnion, doc, updateDoc } = await import('firebase/firestore')
  if (accept) {
    await updateDoc(doc(db, 'teams', teamId), {
      members: arrayUnion(uid),
      ['roles.' + uid]: 'member',
    })
  }
  await updateDoc(doc(db, 'teamInvites', inviteId), { status: accept ? 'accepted' : 'declined' })
}

export async function sendFriendRequestByUsername(
  fromUser: { uid: string; displayName?: string; email?: string; username?: string },
  targetUsername: string
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.')
  const target = await resolveUsername(targetUsername)
  if (!target || !target.uid) throw new Error('User @' + normalizeUsername(targetUsername) + ' not found.')
  if (target.uid === fromUser.uid) throw new Error('You cannot add yourself.')
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  await addDoc(collection(db, 'friendRequests'), {
    fromUserId: fromUser.uid,
    fromUserName: fromUser.displayName || fromUser.email || 'User',
    fromUsername: fromUser.username || '',
    toUserId: target.uid,
    toUsername: target.username,
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return target.username
}

export function subscribeMyFriendRequests(uid: string, onData: (reqs: FriendRequest[]) => void): () => void {
  if (!db || !uid) { onData([]); return () => {} }
  let unsub: (() => void) | null = null
  let cancelled = false
  import('firebase/firestore').then(({ collection, onSnapshot, query, where }) => {
    if (cancelled || !db) return
    const q = query(collection(db, 'friendRequests'), where('toUserId', '==', uid), where('status', '==', 'pending'))
    unsub = onSnapshot(q, (snap) => {
      onData(snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        return {
          id: d.id,
          fromUserId: String(data.fromUserId || ''),
          fromUserName: String(data.fromUserName || 'User'),
          fromUsername: String(data.fromUsername || ''),
          toUserId: String(data.toUserId || ''),
          toUsername: String(data.toUsername || ''),
          status: (data.status as FriendRequest['status']) || 'pending',
        }
      }))
    }, () => onData([]))
  })
  return () => { cancelled = true; if (unsub) unsub() }
}

export async function respondToFriendRequest(reqId: string, accept: boolean): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.')
  const { doc, updateDoc } = await import('firebase/firestore')
  await updateDoc(doc(db, 'friendRequests', reqId), { status: accept ? 'accepted' : 'declined' })
}

export type FriendRecord = {
  id: string
  uid: string
  name: string
  username: string
}

export function subscribeMyFriends(uid: string, onData: (friends: FriendRecord[]) => void): () => void {
  if (!db || !uid) { onData([]); return () => {} }
  let unsub1: (() => void) | null = null
  let unsub2: (() => void) | null = null
  let cancelled = false
  let list1: FriendRecord[] = []
  let list2: FriendRecord[] = []
  const emit = () => {
    const map = new Map<string, FriendRecord>()
    for (const f of [...list1, ...list2]) map.set(f.uid, f)
    onData(Array.from(map.values()))
  }
  import('firebase/firestore').then(({ collection, onSnapshot, query, where }) => {
    if (cancelled || !db) return
    const q1 = query(collection(db, 'friendRequests'), where('toUserId', '==', uid), where('status', '==', 'accepted'))
    const q2 = query(collection(db, 'friendRequests'), where('fromUserId', '==', uid), where('status', '==', 'accepted'))
    unsub1 = onSnapshot(q1, (snap) => {
      list1 = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        return {
          id: d.id,
          uid: String(data.fromUserId || ''),
          name: String(data.fromUserName || 'Friend'),
          username: String(data.fromUsername || ''),
        }
      })
      emit()
    }, () => {})
    unsub2 = onSnapshot(q2, (snap) => {
      list2 = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        return {
          id: d.id,
          uid: String(data.toUserId || ''),
          name: String(data.toUsername || 'Friend'),
          username: String(data.toUsername || ''),
        }
      })
      emit()
    }, () => {})
  })
  return () => { cancelled = true; if (unsub1) unsub1(); if (unsub2) unsub2() }
}

export type DirectMessage = {
  id: string
  fromUserId: string
  toUserId: string
  text: string
  createdAtMs: number
}

export function dmThreadId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join('_')
}

export async function sendDirectMessage(fromUserId: string, toUserId: string, text: string): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.')
  const clean = text.trim()
  if (!clean) return
  const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
  await addDoc(collection(db, 'directMessages'), {
    threadId: dmThreadId(fromUserId, toUserId),
    fromUserId,
    toUserId,
    text: clean.slice(0, 2000),
    createdAt: serverTimestamp(),
  })
}

export function subscribeDirectMessages(uid1: string, uid2: string, onData: (msgs: DirectMessage[]) => void): () => void {
  if (!db || !uid1 || !uid2) { onData([]); return () => {} }
  let unsub: (() => void) | null = null
  let cancelled = false
  import('firebase/firestore').then(({ collection, onSnapshot, query, where }) => {
    if (cancelled || !db) return
    const q = query(collection(db, 'directMessages'), where('threadId', '==', dmThreadId(uid1, uid2)))
    unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        const ts = data.createdAt as { toMillis?: () => number } | undefined
        return {
          id: d.id,
          fromUserId: String(data.fromUserId || ''),
          toUserId: String(data.toUserId || ''),
          text: String(data.text || ''),
          createdAtMs: ts?.toMillis ? ts.toMillis() : 0,
        }
      })
      list.sort((a, b) => a.createdAtMs - b.createdAtMs)
      onData(list)
    }, () => onData([]))
  })
  return () => { cancelled = true; if (unsub) unsub() }
}

export async function logClientError(message: string, source = 'app'): Promise<void> {
  if (!db) return
  try {
    const { addDoc, collection, serverTimestamp } = await import('firebase/firestore')
    await addDoc(collection(db, 'clientErrors'), {
      message: message.slice(0, 500),
      source,
      url: typeof window !== 'undefined' ? window.location.href : '',
      createdAt: serverTimestamp(),
    })
  } catch {
    // ignore logging failures
  }
}

export type AdminLiveUser = {
  uid: string
  name: string
  email: string
  username: string
  university: string
}

export type AdminLiveTeam = {
  id: string
  name: string
  mode: string
  createdBy: string
  members: string[]
  roles: Record<string, string>
}

export function subscribeAllUsersForAdmin(onData: (users: AdminLiveUser[]) => void): () => void {
  if (!db) { onData([]); return () => {} }
  let unsub: (() => void) | null = null
  let cancelled = false
  import('firebase/firestore').then(({ collection, onSnapshot }) => {
    if (cancelled || !db) return
    unsub = onSnapshot(collection(db, 'users'), (snap) => {
      onData(snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        return {
          uid: d.id,
          name: String(data.displayName || data.name || 'User'),
          email: String(data.email || ''),
          username: String(data.username || ''),
          university: String(data.university || ''),
        }
      }))
    }, () => onData([]))
  })
  return () => { cancelled = true; if (unsub) unsub() }
}

export function subscribeAllTeamsForAdmin(onData: (teams: AdminLiveTeam[]) => void): () => void {
  if (!db) { onData([]); return () => {} }
  let unsub: (() => void) | null = null
  let cancelled = false
  import('firebase/firestore').then(({ collection, onSnapshot }) => {
    if (cancelled || !db) return
    unsub = onSnapshot(collection(db, 'teams'), (snap) => {
      onData(snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>
        return {
          id: d.id,
          name: String(data.name || 'Untitled Team'),
          mode: String(data.mode || 'student'),
          createdBy: String(data.createdBy || ''),
          members: Array.isArray(data.members) ? data.members.map(String) : [],
          roles: (data.roles && typeof data.roles === 'object') ? (data.roles as Record<string, string>) : {},
        }
      }))
    }, () => onData([]))
  })
  return () => { cancelled = true; if (unsub) unsub() }
}
