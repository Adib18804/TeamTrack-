import { useEffect, useState } from 'react'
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
import {
  addTaskComment,
  createApprovalRequest,
  decideApprovalRequest,
  subscribeApprovals,
  subscribeDecisions,
  subscribeTaskComments,
  type ApprovalRequestRecord,
  type ChatMessage,
  type TaskThreadComment,
  type Team,
  type WorkspaceItem,
} from '../lib/dataService'

export function TaskThreadModal({
  item,
  userName,
  uid,
  onClose,
  notify,
}: {
  item: WorkspaceItem
  userName: string
  uid: string | null
  onClose: () => void
  notify: (msg: string) => void
}) {
  const [comments, setComments] = useState<TaskThreadComment[]>([])
  const [draft, setDraft] = useState('')

  useEffect(() => {
    const unsub = subscribeTaskComments(item.teamId, item.id, uid, setComments)
    return () => unsub()
  }, [item.teamId, item.id, uid])

  async function addComment(e: React.FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft('')
    try {
      const saved = await addTaskComment(
        {
          teamId: item.teamId,
          itemId: item.id,
          author: userName,
          text,
        },
        uid
      )
      if (!uid) setComments((prev) => [...prev, saved])
      notify('Added to task thread')
    } catch {
      notify('Could not post thread reply')
    }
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

export function DecisionsLogCard({ teamId, uid }: { teamId: string; uid: string | null }) {
  const [query, setQuery] = useState('')
  const [decisions, setDecisions] = useState<ChatMessage[]>([])

  useEffect(() => {
    const unsub = subscribeDecisions(teamId, uid, setDecisions)
    return () => unsub()
  }, [teamId, uid])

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
  uid,
  notify,
}: {
  team: Team
  userName: string
  uid: string | null
  notify: (msg: string) => void
}) {
  const [requests, setRequests] = useState<ApprovalRequestRecord[]>([])
  const [action, setAction] = useState('Remove Member')
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState('')

  const isLeader = team.role === 'leader'
  const isCoLeader = team.role === 'co-leader'

  useEffect(() => {
    const unsub = subscribeApprovals(team.id, uid, setRequests)
    return () => unsub()
  }, [team.id, uid])

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault()
    if (!target.trim()) return
    try {
      const saved = await createApprovalRequest(
        {
          teamId: team.id,
          requestedBy: `${userName} (${team.role})`,
          action,
          target: target.trim(),
          reason: reason.trim() || 'Requested via Co-Leader queue',
        },
        uid
      )
      if (!uid) setRequests((prev) => [saved, ...prev])
      setTarget('')
      setReason('')
      notify('Approval request sent to Team Leader')
    } catch {
      notify('Could not submit approval request')
    }
  }

  async function decide(id: string, status: 'approved' | 'rejected') {
    if (!isLeader) {
      notify('Only the Team Leader can approve or reject sensitive actions')
      return
    }
    try {
      await decideApprovalRequest(team.id, id, status, uid)
      if (!uid) setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
      notify(`Request ${status}`)
    } catch {
      notify('Could not update approval request')
    }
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
        {requests.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--muted)', padding: '10px 0' }}>
            No pending approval requests for this team.
          </div>
        ) : (
          requests.map((r) => (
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
          ))
        )}
      </div>
    </section>
  )
}
