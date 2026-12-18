import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, ArrowRight } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { COLLECTIONS, listTeamsForUser, onSnapshot, query } from '@/lib/dataService'
import type { Task, Team } from '@/types'
import { Card, CardContent } from '@/components/ui/card'

export default function MyWorkPage() {
  const { currentUser, setCurrentTeamId } = useAuth()
  const navigate = useNavigate()
  const [teams, setTeams] = useState<Team[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'open' | 'completed'>('open')
  useEffect(() => {
    if (!currentUser) { setLoading(false); return }
    let active = true
    let stop = () => {}
    setLoading(true); setError('')
    listTeamsForUser(currentUser.userId).then(async list => {
      const batches = await Promise.all(list.map(team => query<Task>(COLLECTIONS.TASKS, [
        { field: 'teamId', op: '==', value: team.teamId },
        { field: 'assignedUsers', op: 'array-contains', value: currentUser.userId },
      ])))
      if (!active) return
      setTeams(list); setTasks(batches.flat()); setLoading(false)
      const ids = new Set(list.map(t => t.teamId))
      stop = onSnapshot<Task>(COLLECTIONS.TASKS, rows => {
        if (active) setTasks(rows.filter(t => ids.has(t.teamId) && t.assignedUsers.includes(currentUser.userId)))
      })
    }).catch(() => { if (active) { setError('Could not load your assigned tasks.'); setLoading(false) } })
    return () => { active = false; stop() }
  }, [currentUser])
  const shown = tasks.filter(t => filter === 'completed' ? t.status === 'completed' : !['completed', 'cancelled'].includes(t.status))
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
  function openTask(task: Task) {
    setCurrentTeamId(task.teamId)
    navigate(`/tasks?search=${encodeURIComponent(task.title)}`)
  }
  return <><div className="workspace-page-header mb-6"><h1 className="workspace-page-title text-3xl md:text-4xl font-bold tracking-tight">My work</h1><p className="mt-2 text-muted-foreground">Your assigned tasks across teams.</p></div>
    <div className="grid grid-cols-2 gap-3 mb-6">{[['Open tasks', tasks.filter(t => !['completed', 'cancelled'].includes(t.status)).length], ['Completed', tasks.filter(t => t.status === 'completed').length]].map(([label, count]) => <Card key={label}><CardContent className="p-4"><div className="text-2xl font-bold">{count}</div><div className="text-sm text-muted-foreground">{label}</div></CardContent></Card>)}</div>
    <div className="flex gap-2 mb-4">{(['open', 'completed'] as const).map(value => <button key={value} onClick={() => setFilter(value)} className={'rounded-lg px-3 py-2 text-sm font-medium capitalize ' + (filter === value ? 'bg-primary text-primary-foreground' : 'bg-card border')}>{value}</button>)}</div>
    <Card><CardContent className="p-4">{loading ? <p role="status">Loading your work…</p> : error ? <p role="alert" className="text-destructive">{error}</p> : !shown.length ? <p className="text-muted-foreground">No tasks in this view.</p> : shown.map(task => <button key={task.taskId} onClick={() => openTask(task)} className="flex w-full items-center gap-3 border-b last:border-0 py-3 text-left"><span className="rounded-xl bg-primary/10 text-primary p-2"><ClipboardList size={19}/></span><span className="flex-1 min-w-0"><strong className="block truncate">{task.title}</strong><small className="text-muted-foreground">{teams.find(t => t.teamId === task.teamId)?.name || 'Team'} · {task.status.replace(/_/g, ' ')}{task.dueDate ? ` · Due ${task.dueDate.slice(0, 10)}` : ''}</small></span><ArrowRight size={16}/></button>)}</CardContent></Card>
  </>
}
