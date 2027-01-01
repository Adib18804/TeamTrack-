import { supabase } from './supabase'
import type {
  ApprovalRequestRecord,
  ChatAttachment,
  ChatMessage,
  TaskThreadComment,
  Team,
  TeamMode,
  TeamPlan,
  UserProfile,
  WorkspaceItem,
} from './dataService'

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}

function mapTeamRow(row: Record<string, unknown>, role: Team['role']): Team {
  return {
    id: String(row.id),
    name: String(row.name ?? 'Team'),
    initials: String(row.initials ?? 'TM'),
    color: String(row.color ?? '#2563EB'),
    role,
    mode: (row.mode as TeamMode) ?? 'student',
    plan: (row.plan as TeamPlan) ?? 'free',
    createdBy: row.created_by ? String(row.created_by) : undefined,
  }
}

function mapItemRow(row: Record<string, unknown>): WorkspaceItem {
  return {
    id: String(row.id),
    teamId: String(row.team_id),
    title: String(row.title ?? ''),
    kind: (row.kind as WorkspaceItem['kind']) ?? 'Tasks',
    done: Boolean(row.done),
    created: String(row.created ?? new Date().toISOString()),
    detail: String(row.detail ?? ''),
    author: row.author ? String(row.author) : undefined,
    assignee: row.assignee ? String(row.assignee) : undefined,
    deadline: row.deadline ? String(row.deadline) : undefined,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : undefined,
    votes: typeof row.votes === 'number' ? row.votes : undefined,
    progress: typeof row.progress === 'number' ? row.progress : undefined,
    isDecision: Boolean(row.is_decision),
  }
}

function mapChatRow(row: Record<string, unknown>): ChatMessage {
  return {
    id: String(row.id),
    teamId: String(row.team_id),
    channel: String(row.channel ?? 'general'),
    author: String(row.author ?? 'Member'),
    avatar: String(row.avatar ?? 'TM'),
    text: String(row.text ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    pinned: Boolean(row.pinned),
    isDecision: Boolean(row.is_decision),
    attachment: (row.attachment as ChatAttachment | undefined) ?? undefined,
    poll: (row.poll as ChatMessage['poll'] | undefined) ?? undefined,
  }
}

function mapThreadRow(row: Record<string, unknown>): TaskThreadComment {
  return {
    id: String(row.id),
    teamId: String(row.team_id),
    itemId: String(row.item_id),
    author: String(row.author ?? 'Member'),
    text: String(row.text ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    uid: row.uid ? String(row.uid) : undefined,
  }
}

function mapApprovalRow(row: Record<string, unknown>): ApprovalRequestRecord {
  return {
    id: String(row.id),
    teamId: String(row.team_id),
    requestedBy: String(row.requested_by ?? 'Member'),
    action: String(row.action ?? ''),
    target: String(row.target ?? ''),
    reason: String(row.reason ?? ''),
    status: (row.status as ApprovalRequestRecord['status']) ?? 'pending',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    uid: row.uid ? String(row.uid) : undefined,
  }
}

export function sbSubscribeTeams(
  uid: string,
  fallbackTeams: Team[],
  onData: (teams: Team[]) => void
): () => void {
  if (!supabase) return () => {}
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('team_members')
      .select('role, teams(id, name, initials, color, mode, plan, created_by)')
      .eq('user_id', uid)

    if (error || !data || data.length === 0) {
      onData(fallbackTeams)
      return
    }

    const mapped = data
      .map((entry) => {
        const teamObj = Array.isArray(entry.teams) ? entry.teams[0] : entry.teams
        if (!teamObj) return null
        return mapTeamRow(teamObj as Record<string, unknown>, (entry.role as Team['role']) ?? 'member')
      })
      .filter((t): t is Team => Boolean(t))

    onData(mapped.length > 0 ? mapped : fallbackTeams)
  }

  void load()

  const channel = client
    .channel(`teams-${uid}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'team_members', filter: `user_id=eq.${uid}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export async function sbCreateTeam(
  name: string,
  initials: string,
  color: string,
  mode: TeamMode,
  plan: TeamPlan,
  uid: string
): Promise<Team> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('teams')
    .insert({
      name,
      initials,
      color,
      mode,
      plan,
      created_by: uid,
    })
    .select('id, name, initials, color, mode, plan, created_by')
    .single()

  if (error || !data) {
    throw new Error(error?.message || 'Failed to create team.')
  }
  return mapTeamRow(data as Record<string, unknown>, 'leader')
}

export function sbSubscribeItems(
  teamId: string,
  onData: (items: WorkspaceItem[]) => void,
  onFallback: () => void
): () => void {
  if (!supabase || !isUuid(teamId)) {
    onFallback()
    return () => {}
  }
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('workspace_items')
      .select('*')
      .eq('team_id', teamId)
      .order('created', { ascending: true })

    if (error || !data) {
      onFallback()
      return
    }
    onData(data.map((r) => mapItemRow(r as Record<string, unknown>)))
  }

  void load()

  const channel = client
    .channel(`items-${teamId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'workspace_items', filter: `team_id=eq.${teamId}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export async function sbCreateWorkspaceItem(
  item: Omit<WorkspaceItem, 'id' | 'created'>,
  uid: string
): Promise<WorkspaceItem> {
  if (!supabase || !isUuid(item.teamId)) throw new Error('Invalid team or database not ready.')
  const { data, error } = await supabase
    .from('workspace_items')
    .insert({
      team_id: item.teamId,
      title: item.title,
      kind: item.kind,
      done: item.done,
      detail: item.detail,
      author: item.author ?? null,
      assignee: item.assignee ?? null,
      deadline: item.deadline ?? null,
      tags: item.tags ?? [],
      votes: item.votes ?? 0,
      progress: item.progress ?? 0,
      is_decision: item.isDecision ?? false,
      created_by: uid,
    })
    .select('*')
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to create workspace item.')
  return mapItemRow(data as Record<string, unknown>)
}

export async function sbUpdateWorkspaceItem(id: string, patch: Partial<WorkspaceItem>): Promise<void> {
  if (!supabase || !isUuid(id)) return
  const payload: Record<string, unknown> = {}
  if (patch.title !== undefined) payload.title = patch.title
  if (patch.done !== undefined) payload.done = patch.done
  if (patch.detail !== undefined) payload.detail = patch.detail
  if (patch.assignee !== undefined) payload.assignee = patch.assignee
  if (patch.deadline !== undefined) payload.deadline = patch.deadline
  if (patch.tags !== undefined) payload.tags = patch.tags
  if (patch.votes !== undefined) payload.votes = patch.votes
  if (patch.progress !== undefined) payload.progress = patch.progress
  if (patch.isDecision !== undefined) payload.is_decision = patch.isDecision

  await supabase.from('workspace_items').update(payload).eq('id', id)
}

export async function sbDeleteWorkspaceItem(id: string): Promise<void> {
  if (!supabase || !isUuid(id)) return
  await supabase.from('workspace_items').delete().eq('id', id)
}

export function sbSubscribeMessages(
  teamId: string,
  channelName: string,
  onData: (messages: ChatMessage[]) => void,
  onFallback: () => void
): () => void {
  if (!supabase || !isUuid(teamId)) {
    onFallback()
    return () => {}
  }
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('chat_messages')
      .select('*')
      .eq('team_id', teamId)
      .eq('channel', channelName)
      .order('created_at', { ascending: true })

    if (error || !data) {
      onFallback()
      return
    }
    onData(data.map((r) => mapChatRow(r as Record<string, unknown>)))
  }

  void load()

  const channel = client
    .channel(`chat-${teamId}-${channelName}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `team_id=eq.${teamId}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export function sbSubscribeDecisions(
  teamId: string,
  onData: (messages: ChatMessage[]) => void,
  onFallback: () => void
): () => void {
  if (!supabase || !isUuid(teamId)) {
    onFallback()
    return () => {}
  }
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('chat_messages')
      .select('*')
      .eq('team_id', teamId)
      .or('is_decision.eq.true,pinned.eq.true')
      .order('created_at', { ascending: false })

    if (error || !data) {
      onFallback()
      return
    }
    onData(data.map((r) => mapChatRow(r as Record<string, unknown>)))
  }

  void load()

  const channel = client
    .channel(`decisions-${teamId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `team_id=eq.${teamId}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export async function sbUploadChatAttachment(teamId: string, file: File): Promise<ChatAttachment> {
  if (!supabase) throw new Error('Cloud file storage is not configured.')
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `teams/${teamId}/chat/${Date.now()}_${safeName}`

  const { error: uploadError } = await supabase.storage
    .from('team-attachments')
    .upload(path, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    })

  if (uploadError) {
    throw new Error(uploadError.message || 'File upload failed.')
  }

  // Signed URL valid for 7 days for private team-scoped bucket access
  const { data: signed, error: signError } = await supabase.storage
    .from('team-attachments')
    .createSignedUrl(path, 60 * 60 * 24 * 7)

  if (signError || !signed?.signedUrl) {
    throw new Error(signError?.message || 'Failed to generate secure file link.')
  }

  return {
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
    url: signed.signedUrl,
  }
}

export async function sbSendChatMessage(
  msg: Omit<ChatMessage, 'id' | 'createdAt'>,
  uid: string
): Promise<ChatMessage> {
  if (!supabase || !isUuid(msg.teamId)) throw new Error('Invalid team or database not ready.')
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      team_id: msg.teamId,
      channel: msg.channel,
      author: msg.author,
      avatar: msg.avatar,
      text: msg.text,
      pinned: Boolean(msg.pinned),
      is_decision: Boolean(msg.isDecision),
      attachment: msg.attachment ?? null,
      poll: msg.poll ?? null,
      uid,
    })
    .select('*')
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to send message.')
  return mapChatRow(data as Record<string, unknown>)
}

export async function sbUpdateChatMessage(id: string, patch: Partial<ChatMessage>): Promise<void> {
  if (!supabase || !isUuid(id)) return
  const payload: Record<string, unknown> = {}
  if (patch.text !== undefined) payload.text = patch.text
  if (patch.pinned !== undefined) payload.pinned = patch.pinned
  if (patch.isDecision !== undefined) payload.is_decision = patch.isDecision
  if (patch.poll !== undefined) payload.poll = patch.poll
  if (patch.attachment !== undefined) payload.attachment = patch.attachment
  await supabase.from('chat_messages').update(payload).eq('id', id)
}

export function sbSubscribeTaskComments(
  teamId: string,
  itemId: string,
  onData: (comments: TaskThreadComment[]) => void,
  onFallback: () => void
): () => void {
  if (!supabase || !isUuid(teamId) || !isUuid(itemId)) {
    onFallback()
    return () => {}
  }
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('task_threads')
      .select('*')
      .eq('team_id', teamId)
      .eq('item_id', itemId)
      .order('created_at', { ascending: true })

    if (error || !data) {
      onFallback()
      return
    }
    onData(data.map((r) => mapThreadRow(r as Record<string, unknown>)))
  }

  void load()

  const channel = client
    .channel(`thread-${itemId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'task_threads', filter: `item_id=eq.${itemId}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export async function sbAddTaskComment(
  comment: Omit<TaskThreadComment, 'id' | 'createdAt'>,
  uid: string
): Promise<TaskThreadComment> {
  if (!supabase || !isUuid(comment.teamId) || !isUuid(comment.itemId)) {
    throw new Error('Invalid task thread target.')
  }
  const { data, error } = await supabase
    .from('task_threads')
    .insert({
      team_id: comment.teamId,
      item_id: comment.itemId,
      author: comment.author,
      text: comment.text,
      uid,
    })
    .select('*')
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to add comment.')
  return mapThreadRow(data as Record<string, unknown>)
}

export function sbSubscribeApprovals(
  teamId: string,
  onData: (requests: ApprovalRequestRecord[]) => void,
  onFallback: () => void
): () => void {
  if (!supabase || !isUuid(teamId)) {
    onFallback()
    return () => {}
  }
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('approval_requests')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false })

    if (error || !data) {
      onFallback()
      return
    }
    onData(data.map((r) => mapApprovalRow(r as Record<string, unknown>)))
  }

  void load()

  const channel = client
    .channel(`approvals-${teamId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'approval_requests', filter: `team_id=eq.${teamId}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export async function sbCreateApprovalRequest(
  req: Omit<ApprovalRequestRecord, 'id' | 'createdAt' | 'status'>,
  uid: string
): Promise<ApprovalRequestRecord> {
  if (!supabase || !isUuid(req.teamId)) throw new Error('Invalid team.')
  const { data, error } = await supabase
    .from('approval_requests')
    .insert({
      team_id: req.teamId,
      requested_by: req.requestedBy,
      action: req.action,
      target: req.target,
      reason: req.reason,
      status: 'pending',
      uid,
    })
    .select('*')
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to submit approval request.')
  return mapApprovalRow(data as Record<string, unknown>)
}

export async function sbDecideApprovalRequest(
  id: string,
  status: 'approved' | 'rejected',
  uid: string
): Promise<void> {
  if (!supabase || !isUuid(id)) return
  await supabase
    .from('approval_requests')
    .update({ status, decided_by: uid })
    .eq('id', id)
}

export function sbSubscribeTeamModule<T>(
  teamId: string,
  moduleKey: string,
  onData: (value: T) => void,
  onFallback: () => void
): () => void {
  if (!supabase || !isUuid(teamId)) {
    onFallback()
    return () => {}
  }
  const client = supabase

  const load = async () => {
    const { data, error } = await client
      .from('team_modules')
      .select('payload')
      .eq('team_id', teamId)
      .eq('module_key', moduleKey)
      .maybeSingle()

    if (error || !data || data.payload === undefined) {
      onFallback()
      return
    }
    onData(data.payload as T)
  }

  void load()

  const channel = client
    .channel(`mod-${teamId}-${moduleKey}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'team_modules', filter: `team_id=eq.${teamId}` }, () => {
      void load()
    })
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}

export async function sbSaveTeamModule<T>(
  teamId: string,
  moduleKey: string,
  payload: T,
  uid: string
): Promise<void> {
  if (!supabase || !isUuid(teamId)) return
  await supabase.from('team_modules').upsert(
    {
      team_id: teamId,
      module_key: moduleKey,
      payload,
      updated_by: uid,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'team_id,module_key' }
  )
}

export async function sbSaveUserProfile(profile: UserProfile): Promise<void> {
  if (!supabase || !isUuid(profile.uid)) return
  const domains = profile.interestedDomain
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean)
  await supabase.from('profiles').upsert(
    {
      id: profile.uid,
      name: profile.name,
      email: profile.email,
      university: profile.university,
      interested_domain: profile.interestedDomain,
      interested_domains: domains,
      future_goal: profile.futureGoal,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  )
}
