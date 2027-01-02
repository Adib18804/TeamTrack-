import { useEffect, useMemo, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { subscribeApprovals, subscribeMessages, type ApprovalRequestRecord, type ChatMessage, type WorkspaceItem } from '../lib/dataService'

const channels = ['general', 'announcements', 'dev-chat']

export function NotificationInbox({ teamId, uid, userName, items, showApprovals, onOpen }: {
  teamId: string
  uid: string | null
  userName: string
  items: WorkspaceItem[]
  showApprovals: boolean
  onOpen: (channel?: string, approval?: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({})
  const [approvals, setApprovals] = useState<ApprovalRequestRecord[]>([])
  const readKey = `teamtrack-read-${teamId}-${uid ?? 'guest'}`
  const [read, setRead] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(readKey) ?? '[]') as string[] } catch { return [] }
  })
  function markRead(ids: string[]) {
    const next = [...new Set([...read, ...ids])]
    setRead(next)
    try { localStorage.setItem(readKey, JSON.stringify(next)) } catch { /* Keep this session's read state. */ }
  }
  useEffect(() => {
    let stops: Array<() => void> = []
    const refresh = () => {
      stops.forEach((stop) => stop())
      stops = channels.map((channel) => subscribeMessages(teamId, channel, uid, (list) => {
        setMessages((old) => ({ ...old, [channel]: list }))
      }))
      if (showApprovals) stops.push(subscribeApprovals(teamId, uid, setApprovals))
    }
    refresh()
    if (!uid) window.addEventListener('teamtrack-preview-updated', refresh)
    return () => {
      window.removeEventListener('teamtrack-preview-updated', refresh)
      stops.forEach((stop) => stop())
    }
  }, [teamId, uid, showApprovals])
  const notices = useMemo(() => {
    const mentions = Object.values(messages).flat().filter((m) =>
      userName !== 'Guest User' && m.text.toLowerCase().includes(`@${userName.toLowerCase()}`)
    ).map((m) => ({ id: `message-${m.id}`, label: `${m.author} mentioned you`, channel: m.channel, date: m.createdAt }))
    const requests = approvals.filter((r) => r.status === 'pending').map((r) => ({
      id: `approval-${r.id}`, label: `Approval requested: ${r.action}`, channel: undefined, date: r.createdAt,
    }))
    const tasks = items.filter((i) => i.kind === 'Tasks' && !i.done && i.assignee === userName).map((i) => ({
      id: `task-${i.id}`, label: `Assigned task: ${i.title}`, channel: undefined, date: i.created,
    }))
    return [...mentions, ...requests, ...tasks].sort((a, b) => b.date.localeCompare(a.date))
  }, [messages, approvals, items, userName])
  const unread = notices.filter((n) => !read.includes(n.id)).length
  return <>
    <button className="icon-button notif-btn" aria-label="Notifications" title="Notifications" onClick={() => setOpen(true)}>
      <Bell size={18} />{unread > 0 && <span className="notif-dot" />}
    </button>
    {open && <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
      <section className="modal" role="dialog" aria-modal="true" aria-label="Notifications" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head"><h2>Notifications</h2><button className="icon-button" aria-label="Close notifications" onClick={() => setOpen(false)}><X size={18} /></button></div>
        {notices.length === 0 ? <p className="muted">No notifications in this workspace.</p> : <>
          <button className="outline" onClick={() => markRead(notices.map((n) => n.id))}>Mark all as read</button>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {notices.map((n) => <button key={n.id} className="outline" style={{ textAlign: 'left' }} onClick={() => {
              markRead([n.id]); setOpen(false); onOpen(n.channel, n.id.startsWith('approval-'))
            }}>{read.includes(n.id) ? '' : '• '}{n.label}</button>)}
          </div>
        </>}
      </section>
    </div>}
  </>
}
