import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, BarChart3, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, FolderKanban } from 'lucide-react'
import { useWorkspaceInsights } from '@/hooks/useWorkspaceInsights'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatRelativeTime } from '@/lib/utils'

function Header({ title, description }: { title: string; description: string }) {
  return <div className="workspace-page-header mb-6"><h1 className="workspace-page-title text-3xl md:text-4xl font-bold tracking-tight">{title}</h1><p className="text-muted-foreground mt-2">{description}</p></div>
}
function Status({ loading, error, hasTeam }: { loading: boolean; error: string; hasTeam: boolean }) {
  if (!hasTeam) return <div className="rounded-xl border bg-card p-6 text-muted-foreground">Select a team to view this workspace.</div>
  if (loading) return <div className="rounded-xl border bg-card p-6 text-muted-foreground" role="status">Loading workspace data…</div>
  if (error) return <div className="rounded-xl border bg-card p-6 text-destructive" role="alert">{error}</div>
  return null
}
function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function CalendarPage() {
  const data = useWorkspaceInsights()
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const events = useMemo(() => [
    ...data.tasks.filter(t => t.dueDate).map(t => ({ date: t.dueDate!.slice(0, 10), title: t.title, type: 'Task', href: '/tasks' })),
    ...data.projects.filter(p => p.endDate).map(p => ({ date: p.endDate!.slice(0, 10), title: p.name, type: 'Project', href: `/projects/${p.projectId}` })),
    ...data.contests.map(c => ({ date: c.startDate.slice(0, 10), title: c.name, type: 'Contest', href: '/contests' })),
  ], [data.tasks, data.projects, data.contests])
  const start = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Math.ceil((start + count) / 7) * 7
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  return <><Header title="Team calendar" description="Task deadlines, project end dates and contest starts."/>
    <Status {...data}/>{data.hasTeam && !data.loading && !data.error && <Card><CardContent className="p-3 md:p-6">
      <div className="flex items-center justify-between gap-2 mb-4"><h2 className="text-xl font-semibold">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</Button><Button size="icon" variant="ghost" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={18}/></Button><Button size="icon" variant="ghost" aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={18}/></Button></div></div>
      <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="py-2">{d}</div>)}</div>
      <div className="grid grid-cols-7 border-l border-t rounded-lg overflow-hidden">{Array.from({ length: cells }, (_, i) => {
        const day = i - start + 1
        const valid = day > 0 && day <= count
        const key = valid ? dateKey(new Date(month.getFullYear(), month.getMonth(), day)) : ''
        return <div key={i} className="min-h-20 md:min-h-28 border-r border-b p-1 md:p-2 bg-card">{valid && <><span className={'inline-grid place-items-center h-6 w-6 text-xs rounded-full ' + (key === dateKey(new Date()) ? 'bg-primary text-primary-foreground' : '')}>{day}</span>
          {events.filter(e => e.date === key).map((e, j) => <Link key={j} to={e.href} title={`${e.type}: ${e.title}`} className="block truncate mt-1 rounded bg-primary/10 text-primary px-1 py-0.5 text-[10px] md:text-xs">{e.title}</Link>)}</>}</div>
      })}</div>
    </CardContent></Card>}</>
}
export function ActivityPage() {
  const data = useWorkspaceInsights()
  const entries = [
    ...data.tasks.map(t => ({ id: t.taskId, title: t.title, type: 'Task updated', date: t.updatedAt, href: '/tasks' })),
    ...data.projects.map(p => ({ id: p.projectId, title: p.name, type: 'Project updated', date: p.updatedAt, href: `/projects/${p.projectId}` })),
    ...data.logs.map(l => ({ id: l.logId, title: l.workSummary || 'Daily log', type: 'Daily log', date: l.updatedAt, href: '/daily-logs' })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50)
  return <><Header title="Activity feed" description="Recently updated workspace tasks, projects and daily logs."/><Status {...data}/>
    {data.hasTeam && !data.loading && !data.error && <Card><CardContent className="p-5">{entries.length ? entries.map(e => <Link key={e.type + e.id} to={e.href} className="flex items-center gap-3 border-b last:border-0 py-3"><span className="h-9 w-9 shrink-0 rounded-xl bg-primary/10 text-primary grid place-items-center"><Activity size={17}/></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{e.title}</strong><small className="text-muted-foreground">{e.type}</small></span><small className="text-muted-foreground">{formatRelativeTime(e.date)}</small></Link>) : <p className="text-muted-foreground">No workspace updates yet.</p>}</CardContent></Card>}</>
}
export function AnalyticsPage() {
  const data = useWorkspaceInsights(true)
  const since = Date.now() - 7 * 86400000
  const completed = data.tasks.filter(t => t.status === 'completed')
  const recentLogs = data.logs.filter(l => new Date(l.createdAt).getTime() >= since)
  const metrics = [
    ['Completed tasks', completed.length, ClipboardList], ['Active projects', data.projects.filter(p => p.status === 'active').length, FolderKanban],
    ['Hours logged · 7 days', recentLogs.reduce((sum, l) => sum + (l.actualHours || 0), 0), CalendarDays], ['Chat messages', data.messages.length, Activity],
  ] as const
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(); date.setDate(date.getDate() - (13 - i))
    return { key: dateKey(date), label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), count: completed.filter(t => t.updatedAt.slice(0, 10) === dateKey(date)).length }
  })
  const max = Math.max(1, ...days.map(d => d.count))
  return <><Header title="Workspace analytics" description="A summary of recorded workspace activity."/><Status {...data}/>
    {data.hasTeam && !data.loading && !data.error && <><div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">{metrics.map(([label, value, Icon]) => <Card key={label}><CardContent className="p-4 md:p-5"><Icon className="text-primary mb-3" size={20}/><div className="text-2xl font-bold">{value}</div><div className="text-sm text-muted-foreground">{label}</div></CardContent></Card>)}</div>
    <Card><CardContent className="p-5"><div className="flex items-center gap-2 mb-1"><BarChart3 className="text-primary" size={20}/><h2 className="text-xl font-semibold">Weekly report</h2></div><p className="text-sm text-muted-foreground">{completed.filter(t => new Date(t.updatedAt).getTime() >= since).length} completed tasks updated and {recentLogs.length} daily logs in the last 7 days.</p></CardContent></Card>
    <Card className="mt-5"><CardContent className="p-5"><h2 className="text-xl font-semibold">Completed tasks by update date</h2><p className="text-sm text-muted-foreground">Last 14 days</p><div className="flex items-end gap-1.5 h-44 mt-4 border-b">{days.map(d => <div key={d.key} title={`${d.label}: ${d.count}`} className="flex-1 bg-primary/70 rounded-t" style={{ height: `${d.count / max * 100}%`, minHeight: 2 }}/>)}</div></CardContent></Card></>}
  </>
}
