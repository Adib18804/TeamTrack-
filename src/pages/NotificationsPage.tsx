import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { COLLECTIONS, markNotificationsRead, onSnapshot, query } from '@/lib/dataService'
import { formatRelativeTime } from '@/lib/utils'
import type { Notification } from '@/types'
import { Button } from '@/components/ui/button'

export default function NotificationsPage() {
  const { currentUser } = useAuth()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  useEffect(() => {
    if (!currentUser) { setLoading(false); return }
    let active = true
    const userId = currentUser.userId
    query<Notification>(COLLECTIONS.NOTIFICATIONS, [{ field: 'userId', op: '==', value: userId }], { field: 'createdAt', direction: 'desc' }, 100)
      .then(rows => { if (active) { setItems(rows); setLoading(false) } })
      .catch(() => { if (active) { setError('Could not load notifications.'); setLoading(false) } })
    const stop = onSnapshot<Notification>(COLLECTIONS.NOTIFICATIONS, rows => {
      if (active) setItems(rows.filter(n => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100))
    })
    return () => { active = false; stop() }
  }, [currentUser])
  const unread = items.filter(n => !n.isRead).length
  const shown = unreadOnly ? items.filter(n => !n.isRead) : items
  function destination(n: Notification) {
    if (n.channelId) return `/chat?channel=${encodeURIComponent(n.channelId)}`
    if (n.projectId) return `/projects/${n.projectId}`
    if (n.researchId) return '/research'
    if (n.taskId) return '/tasks'
    return '/activity'
  }
  return <><div className="workspace-page-header mb-6"><h1 className="workspace-page-title text-3xl md:text-4xl font-bold tracking-tight">Notifications</h1><p className="text-muted-foreground mt-2">Your messages, assignments and updates.</p></div>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div className="flex gap-2"><Button variant={unreadOnly ? 'outline' : 'default'} size="sm" onClick={() => setUnreadOnly(false)}>All</Button><Button variant={unreadOnly ? 'default' : 'outline'} size="sm" onClick={() => setUnreadOnly(true)}>Unread ({unread})</Button></div><Button variant="outline" size="sm" disabled={!unread} onClick={() => currentUser && markNotificationsRead(currentUser.userId)}><CheckCheck size={16}/> Mark all read</Button></div>
    <div className="rounded-2xl border bg-card p-4">{loading ? <p role="status">Loading notifications…</p> : error ? <p role="alert" className="text-destructive">{error}</p> : !shown.length ? <div className="py-10 text-center text-muted-foreground"><Bell className="mx-auto mb-2" size={22}/>No notifications to show.</div> : shown.map(n => <Link key={n.notificationId} to={destination(n)} className="flex gap-3 border-b last:border-0 py-3 hover:bg-muted/30"><span className={'mt-2 h-2 w-2 shrink-0 rounded-full ' + (n.isRead ? 'bg-muted' : 'bg-primary')}/><span className="flex-1"><strong className="block text-sm">{n.title}</strong><span className="text-sm text-muted-foreground">{n.message}</span></span><small className="text-muted-foreground">{formatRelativeTime(n.createdAt)}</small></Link>)}</div>
  </>
}
