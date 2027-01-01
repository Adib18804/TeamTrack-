import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react'
import type { ChatMessage, Team, WorkspaceItem } from '../lib/dataService'

export interface TaskComment {
  id: string
  author: string
  text: string
  createdAt: string
}

export interface ApprovalRequest {
  id: string
  teamId: string
  requestedBy: string
  action: string
  target: string
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export function TaskThreadModal({
  item,
  userName,
  onClose,
  notify,
}: {
  item: WorkspaceItem
  userName: string
  onClose: () => void
  notify: (msg: string) => void
}) {
  const storageKey = `teamtrack-task-thread-${item.id}`
  const [comments, setComments] = useState<TaskComment[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? (JSON.parse(raw) as TaskComment[]) : []
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState('')

  function addComment(e: React.FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    const next: TaskComment = {
      id: `tc-${Date.now()}`,
      author: userName,
      text,
      createdAt: new Date().toISOString(),
    }
    const updated = [...comments, next]
    setComments(updated)
    localStorage.setItem(storageKey, JSON.stringify(updated))
    setDraft('')
    notify('Added to task thread')
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 520, width: '92%' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="eyebrow">{item.kind.toUpperCase()} THREAD</span>
            <h3 style={{ margin: '4px 0 0' }}>{item.title}</h3>
          </div>
          <button type="button" className="outline" onClick={onClose} aria-label="Close thread">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 13, color: 'var(--muted)', margin: '8px 0 12px' }}>
          {item.detail || 'Keep task-specific discussions and decisions attached right here.'}
        </p>

        <div
          style={{
            maxHeight: 260,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: 10,
            borderRadius: 10,
            background: 'var(--bg-soft)',
            border: '1px solid var(--border)',
            marginBottom: 12,
          }}
        >
          {comments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 20, color: 'var(--muted)', fontSize: 13 }}>
              <MessageSquare size={18} style={{ marginBottom: 4 }} />
              <div>No thread replies yet. Start the discussion!</div>
            </div>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--card-bg)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                  <strong style={{ color: 'var(--text)' }}>{c.author}</strong>
                  <span>{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>{c.text}</div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={addComment} style={{ display: 'flex', gap: 8 }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Reply in task thread..."
            style={{ flex: 1 }}
          />
          <button type="submit" className="primary">
            <Send size={14} /> Send
          </button>
        </form>
      </div>
    </div>
  )
}

export function DecisionsLogCard({ teamId }: { teamId: string }) {
  const [query, setQuery] = useState('')
  const decisions = useMemo(() => {
    try {
      const raw = localStorage.getItem('teamtrack-chat-v2')
      const all = raw ? (JSON.parse(raw) as ChatMessage[]) : []
      return all.filter((m) => m.teamId === teamId && (m.isDecision || m.pinned))
    } catch {
      return []
    }
  }, [teamId])

  const filtered = decisions.filter(
    (d) =>
      d.text.toLowerCase().includes(query.toLowerCase()) ||
      d.author.toLowerCase().includes(query.toLowerCase()) ||
      d.channel.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <section className="panel-card">
      <div className="panel-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            <CheckCircle2 size={16} /> Auto-Captured Decisions Log
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--muted)' }}>
            Messages marked as Decision in any channel appear here automatically.
          </p>
        </div>
        <div style={{ position: 'relative', minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search decisions..."
            style={{ paddingLeft: 30, fontSize: 12, width: '100%' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
        {filtered.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--muted)', padding: '12px 0' }}>
            No decisions captured yet. Click the Decision icon on any chat message to save it here.
          </div>
        ) : (
          filtered.map((d) => (
            <div
              key={d.id}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'var(--bg-soft)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                <span>
                  <strong style={{ color: 'var(--text)' }}>{d.author}</strong> in #{d.channel}
                </span>
                <span>{new Date(d.createdAt).toLocaleDateString()}</span>
              </div>
              <div style={{ fontSize: 13, marginTop: 4 }}>{d.text}</div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}

export function LeaderApprovalQueue({
  team,
  userName,
  notify,
}: {
  team: Team
  userName: string
  notify: (msg: string) => void
}) {
  const storageKey = `teamtrack-approvals-${team.id}`
  const [requests, setRequests] = useState<ApprovalRequest[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) return JSON.parse(raw) as ApprovalRequest[]
    } catch {
      // ignore
    }
    return [
      {
        id: 'app-1',
        teamId: team.id,
        requestedBy: 'Alex Rivera (Co-Leader)',
        action: 'Remove Member',
        target: 'Inactive Guest',
        reason: 'Completed semester project',
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ]
  })
  const [action, setAction] = useState('Remove Member')
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState('')

  const isLeader = team.role === 'leader'
  const isCoLeader = team.role === 'co-leader'

  function save(next: ApprovalRequest[]) {
    setRequests(next)
    localStorage.setItem(storageKey, JSON.stringify(next))
  }

  function submitRequest(e: React.FormEvent) {
    e.preventDefault()
    if (!target.trim()) return
    const next: ApprovalRequest = {
      id: `app-${Date.now()}`,
      teamId: team.id,
      requestedBy: `${userName} (${team.role})`,
      action,
      target: target.trim(),
      reason: reason.trim() || 'Requested via Co-Leader queue',
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    save([next, ...requests])
    setTarget('')
    setReason('')
    notify('Approval request sent to Team Leader')
  }

  function decide(id: string, status: 'approved' | 'rejected') {
    if (!isLeader) {
      notify('Only the Team Leader can approve or reject sensitive actions')
      return
    }
    save(requests.map((r) => (r.id === id ? { ...r, status } : r)))
    notify(`Request ${status}`)
  }

  return (
    <section className="panel-card">
      <div className="panel-head">
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            <ShieldAlert size={16} /> Leader Approval Queue
          </h3>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--muted)' }}>
            Co-Leaders request sensitive actions here; only the Team Leader can approve.
          </p>
        </div>
      </div>

      {(isCoLeader || isLeader) && (
        <form onSubmit={submitRequest} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <select value={action} onChange={(e) => setAction(e.target.value)} style={{ minWidth: 150 }}>
            <option value="Remove Member">Remove Member</option>
            <option value="Delete Project">Delete Project</option>
            <option value="Transfer Ownership">Transfer Ownership</option>
          </select>
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target member or project..."
            style={{ flex: 1, minWidth: 160 }}
            required
          />
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason..."
            style={{ flex: 1, minWidth: 140 }}
          />
          <button type="submit" className="primary">
            Request Approval
          </button>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
        {requests.map((r) => (
          <div
            key={r.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-soft)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {r.action}: <span style={{ color: 'var(--accent)' }}>{r.target}</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                By {r.requestedBy} · {r.reason} · Status: <strong>{r.status.toUpperCase()}</strong>
              </div>
            </div>
            {r.status === 'pending' && isLeader && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="primary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => decide(r.id, 'approved')}>
                  <ThumbsUp size={12} /> Approve
                </button>
                <button type="button" className="outline" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => decide(r.id, 'rejected')}>
                  <ThumbsDown size={12} /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
