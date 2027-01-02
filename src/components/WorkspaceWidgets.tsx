import React, { useEffect, useRef, useState } from 'react'
import { Pause, Play, Plus, RotateCcw, Timer, Users } from 'lucide-react'
import { saveTeamModule, subscribeTeamModule, type WorkspaceItem } from '../lib/dataService'
import { weeklySummary } from '../lib/workspaceMetrics'

export function FocusRoomWidget() {
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [seconds, setSeconds] = useState(25 * 60)
  const [deadline, setDeadline] = useState<number | null>(null)
  const running = deadline !== null

  useEffect(() => {
    if (deadline === null) return
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(remaining)
      if (remaining === 0) setDeadline(null)
    }, 250)
    return () => window.clearInterval(id)
  }, [deadline])

  function switchMode(next: 'focus' | 'break') {
    setDeadline(null)
    setMode(next)
    setSeconds(next === 'focus' ? 25 * 60 : 5 * 60)
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>
            <Timer size={16} className="inline-icon" /> Focus Room
          </h2>
          <p>Personal Pomodoro session for deep work</p>
        </div>
        <div className="mini-tabs">
          <button
            type="button"
            className={mode === 'focus' ? 'active' : ''}
            onClick={() => switchMode('focus')}
          >
            25m
          </button>
          <button
            type="button"
            className={mode === 'break' ? 'active' : ''}
            onClick={() => switchMode('break')}
          >
            5m
          </button>
        </div>
      </div>
      <div className="focus-clock">{mm}:{ss}</div>
      <div className="focus-actions">
        <button type="button" className="primary" onClick={() => {
          if (running) setDeadline(null)
          else {
            const duration = seconds || (mode === 'focus' ? 25 * 60 : 5 * 60)
            setSeconds(duration)
            setDeadline(Date.now() + duration * 1000)
          }
        }}>
          {running ? <Pause size={15} /> : <Play size={15} />}
          {running ? 'Pause' : 'Start Focus'}
        </button>
        <button
          type="button"
          className="outline"
          onClick={() => switchMode(mode)}
          aria-label="Reset timer"
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </section>
  )
}

export function MeetingNotesWidget({
  onCreateTask,
  teamId,
  uid,
  onNotify,
}: {
  onCreateTask: (title: string) => Promise<void>
  teamId: string
  uid: string | null
  onNotify: (message: string) => void
}) {
  const [note, setNote] = useState('')
  const dirty = useRef(false)
  const [actionItem, setActionItem] = useState('')
  useEffect(() => subscribeTeamModule(teamId, 'meeting_notes', uid, '', (value) => {
    if (!dirty.current) setNote(value)
  }), [teamId, uid])

  async function saveNotes() {
    try {
      await saveTeamModule(teamId, 'meeting_notes', note, uid)
      dirty.current = false
      onNotify('Meeting notes saved')
    } catch {
      onNotify('Could not save meeting notes')
    }
  }

  async function handleAddAction(e: React.FormEvent) {
    e.preventDefault()
    if (!actionItem.trim()) return
    try {
      await onCreateTask(actionItem.trim())
      setActionItem('')
    } catch {
      onNotify('Could not create task')
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Meeting Notes &amp; Actions</h2>
          <p>Capture notes and turn action items into tasks</p>
        </div>
      </div>
      <textarea
        className="notes-area"
        rows={3}
        value={note}
        onChange={(e) => { dirty.current = true; setNote(e.target.value) }}
        placeholder="Write quick meeting summary..."
      />
      <button type="button" className="outline" onClick={saveNotes}>Save notes</button>
      <form className="action-row" onSubmit={handleAddAction}>
        <input
          value={actionItem}
          onChange={(e) => setActionItem(e.target.value)}
          placeholder="New action item → Task"
        />
        <button type="submit" className="primary">
          <Plus size={15} /> Add Task
        </button>
      </form>
    </section>
  )
}

export function WorkloadWidget({ items }: { items: WorkspaceItem[] }) {
  const tasks = items.filter((i) => i.kind === 'Tasks' && !i.done)
  const counts = tasks.reduce<Record<string, number>>((acc, t) => {
    const who = t.assignee || t.author || 'Unassigned'
    acc[who] = (acc[who] || 0) + 1
    return acc
  }, {})
  const entries = Object.entries(counts)
  const max = Math.max(1, ...entries.map(([, c]) => c))

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>
            <Users size={16} className="inline-icon" /> Workload Balance
          </h2>
          <p>Open tasks per team member</p>
        </div>
      </div>
      {entries.length === 0 ? (
        <p className="muted-sm">No open tasks assigned yet.</p>
      ) : (
        <div className="workload-list">
          {entries.map(([name, count]) => (
            <div className="workload-row" key={name}>
              <span>{name}</span>
              <div className="workload-bar">
                <div style={{ width: `${(count / max) * 100}%` }} />
              </div>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function DigestWidget({ items }: { items: WorkspaceItem[] }) {
  const weekly = weeklySummary(items, new Date())

  return (
    <section className="panel digest-card">
      <div className="panel-head">
        <div>
          <h2>Weekly Team Digest</h2>
          <p>Gamification &amp; contribution summary</p>
        </div>
      </div>
      <div className="digest-metrics">
        <div>
          <strong>{weekly.completed}</strong>
          <small>Completed tasks created this week</small>
        </div>
        <div>
          <strong>{weekly.total}</strong>
          <small>Items created this week</small>
        </div>
      </div>
    </section>
  )
}
