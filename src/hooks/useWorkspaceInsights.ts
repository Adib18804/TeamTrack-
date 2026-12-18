import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { COLLECTIONS, onSnapshot, query } from '@/lib/dataService'
import type { Task, Project, DailyLog, Contest, ChatMessage } from '@/types'

type Insights = { tasks: Task[]; projects: Project[]; logs: DailyLog[]; contests: Contest[]; messages: ChatMessage[] }
const empty: Insights = { tasks: [], projects: [], logs: [], contests: [], messages: [] }

/** Workspace summaries for the existing calendar, activity and analytics views. */
export function useWorkspaceInsights(includeMessages = false) {
  const { currentTeamId } = useAuth()
  const [data, setData] = useState<Insights>(empty)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    setData(empty)
    setError('')
    if (!currentTeamId) { setLoading(false); return }
    let active = true
    setLoading(true)
    const filter = [{ field: 'teamId', op: '==' as const, value: currentTeamId }]
    const load = Promise.all([
      query<Task>(COLLECTIONS.TASKS, filter), query<Project>(COLLECTIONS.PROJECTS, filter),
      query<DailyLog>(COLLECTIONS.DAILY_LOGS, filter), query<Contest>(COLLECTIONS.CONTESTS, filter),
      includeMessages ? query<ChatMessage>(COLLECTIONS.MESSAGES, filter) : Promise.resolve([] as ChatMessage[]),
    ])
    load.then(([tasks, projects, logs, contests, messages]) => {
      if (active) { setData({ tasks, projects, logs, contests, messages }); setLoading(false) }
    }).catch(() => { if (active) { setError('Workspace summary could not be loaded.'); setLoading(false) } })
    const update = <K extends keyof Insights>(key: K, rows: Insights[K]) => {
      if (active) setData(previous => ({ ...previous, [key]: rows.filter(row => row.teamId === currentTeamId) }))
    }
    const unsub = [
      onSnapshot<Task>(COLLECTIONS.TASKS, rows => update('tasks', rows)),
      onSnapshot<Project>(COLLECTIONS.PROJECTS, rows => update('projects', rows)),
      onSnapshot<DailyLog>(COLLECTIONS.DAILY_LOGS, rows => update('logs', rows)),
      onSnapshot<Contest>(COLLECTIONS.CONTESTS, rows => update('contests', rows)),
      ...(includeMessages ? [onSnapshot<ChatMessage>(COLLECTIONS.MESSAGES, rows => update('messages', rows))] : []),
    ]
    return () => { active = false; unsub.forEach(stop => stop()) }
  }, [currentTeamId, includeMessages])
  return { ...data, loading, error, hasTeam: Boolean(currentTeamId) }
}
