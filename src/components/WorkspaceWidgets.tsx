import React, { useEffect, useState } from 'react'
import { Award, Flame, Pause, Play, Plus, RotateCcw, Timer, Users } from 'lucide-react'
import type { WorkspaceItem } from '../lib/dataService'

export function FocusRoomWidget() {
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [seconds, setSeconds] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          setRunning(false)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  function switchMode(next: 'focus' | 'break') {
    setRunning(false)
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
          <p>Shared Pomodoro session for deep work</p>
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
        <button type="button" className="primary" onClick={() => setRunning(!running)}>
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
}: {
  onCreateTask: (title: string) => Promise<void>
}) {
  const [note, setNote] = useState('')
  const [actionItem, setActionItem] = useState('')

  async function handleAddAction(e: React.FormEvent) {
    e.preventDefault()
    if (!actionItem.trim()) return
    await onCreateTask(actionItem.trim())
    setActionItem('')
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
        onChange={(e) => setNote(e.target.value)}
        placeholder="Write quick meeting summary..."
      />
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
  const completed = items.filter((i) => i.kind === 'Tasks' && i.done).length
  const total = items.length
  const streak = Math.max(1, Math.min(30, completed + 1))

  return (
    <section className="panel digest-card">
      <div className="panel-head">
        <div>
          <h2>Weekly Team Digest</h2>
          <p>Gamification &amp; contribution summary</p>
        </div>
        <span className="streak-pill">
          <Flame size={14} /> {streak}d streak
        </span>
      </div>
      <div className="digest-metrics">
        <div>
          <strong>{completed}</strong>
          <small>Tasks shipped</small>
        </div>
        <div>
          <strong>{total}</strong>
          <small>Total items</small>
        </div>
        <div>
          <span className="badge-pill">
            <Award size={14} /> Builder
          </span>
          <small>Active badge</small>
        </div>
      </div>
    </section>
  )
}
