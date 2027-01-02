import { useEffect, useState } from 'react'
import { saveTeamModule, subscribeTeamModule } from '../lib/dataService'

interface ClubEvent { id: string; title: string; date: string; budget: number; attendance: string[] }
interface Applicant { id: string; name: string; status: 'Applied' | 'Interview' | 'Accepted' | 'Declined'; answers: string[] }
interface ClubData { events: ClubEvent[]; questions: string[]; applicants: Applicant[] }
const empty: ClubData = { events: [], questions: [], applicants: [] }

export function ClubWorkspace({ teamId, uid, notify }: { teamId: string; uid: string | null; notify: (message: string) => void }) {
  const [data, setData] = useState<ClubData>(empty)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [budget, setBudget] = useState('')
  const [questions, setQuestions] = useState('')
  const [applicant, setApplicant] = useState('')
  const [answers, setAnswers] = useState<string[]>([])
  const [attendee, setAttendee] = useState('')
  const [eventId, setEventId] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => subscribeTeamModule(teamId, 'club_workspace', uid, empty, setData), [teamId, uid])

  async function save(next: ClubData) {
    if (busy) return false
    setBusy(true)
    try {
      await saveTeamModule(teamId, 'club_workspace', next, uid)
      setData(next)
      return true
    } catch { notify('Could not save club changes'); return false }
    finally { setBusy(false) }
  }
  async function addEvent(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !date || !Number.isFinite(Number(budget)) || Number(budget) < 0) return
    const event = { id: crypto.randomUUID(), title: title.trim(), date, budget: Number(budget), attendance: [] }
    if (await save({ ...data, events: [...data.events, event] })) { setTitle(''); setDate(''); setBudget(''); notify('Event saved') }
  }
  async function saveQuestions(e: React.FormEvent) {
    e.preventDefault()
    const next = questions.split('\n').map((q) => q.trim()).filter(Boolean)
    if (data.applicants.length) { notify('Questions cannot be changed after applications are recorded'); return }
    if (await save({ ...data, questions: next })) { setQuestions(''); setAnswers([]); notify('Recruitment form saved') }
  }
  async function addApplicant(e: React.FormEvent) {
    e.preventDefault()
    if (!applicant.trim()) return
    const next: Applicant = { id: crypto.randomUUID(), name: applicant.trim(), status: 'Applied', answers: data.questions.map((_, i) => answers[i] ?? '') }
    if (await save({ ...data, applicants: [...data.applicants, next] })) { setApplicant(''); setAnswers([]); notify('Application recorded') }
  }
  async function addAttendee(e: React.FormEvent) {
    e.preventDefault()
    if (!eventId || !attendee.trim()) return
    const events = data.events.map((event) => event.id === eventId
      ? { ...event, attendance: [...new Set([...event.attendance, attendee.trim()])] } : event)
    if (await save({ ...data, events })) { setAttendee(''); notify('Attendance recorded') }
  }
  return <div className="club-workspace-grid">
    <section className="panel">
      <h2>Events &amp; budget</h2>
      <p className="muted">Planned budget · {data.events.reduce((sum, event) => sum + event.budget, 0).toLocaleString()} BDT</p>
      <form className="club-form" onSubmit={addEvent}>
        <label>Event name<input required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Budget (BDT)<input required type="number" min="0" step="0.01" value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
        <button className="primary" disabled={busy}>Add event</button>
      </form>
      {data.events.map((event) => <div className="club-list-row" key={event.id}>
        <div><strong>{event.title}</strong><small>{event.date} · {event.budget.toLocaleString()} BDT · {event.attendance.length} attended</small></div>
        <button className="outline" disabled={busy} onClick={() => save({ ...data, events: data.events.filter((e) => e.id !== event.id) })}>Remove</button>
      </div>)}
    </section>
    <section className="panel">
      <h2>Attendance log</h2>
      <form className="club-form" onSubmit={addAttendee}>
        <label>Event<select required value={eventId} onChange={(e) => setEventId(e.target.value)}><option value="">Select event</option>
          {data.events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
        </select></label>
        <label>Attendee name<input required value={attendee} onChange={(e) => setAttendee(e.target.value)} /></label>
        <button className="primary" disabled={busy || !data.events.length}>Record attendance</button>
      </form>
      {data.events.filter((event) => event.attendance.length).map((event) => <p key={event.id}><strong>{event.title}</strong> · {event.attendance.join(', ')}</p>)}
    </section>
    <section className="panel">
      <h2>Recruitment form builder</h2>
      <p className="muted">One question per line. Applications are recorded inside this workspace.</p>
      {data.questions.length > 0 && <ol>{data.questions.map((q, i) => <li key={i}>{q}</li>)}</ol>}
      <form className="club-form" onSubmit={saveQuestions}>
        <label>Questions<textarea rows={3} value={questions} onChange={(e) => setQuestions(e.target.value)} /></label>
        <button className="outline" disabled={busy || data.applicants.length > 0}>Save questions</button>
      </form>
    </section>
    <section className="panel">
      <h2>Applications &amp; interviews</h2>
      <form className="club-form" onSubmit={addApplicant}>
        <label>Applicant name<input required value={applicant} onChange={(e) => setApplicant(e.target.value)} /></label>
        {data.questions.map((q, i) => <label key={i}>{q}<input value={answers[i] ?? ''} onChange={(e) => setAnswers((old) => { const next = [...old]; next[i] = e.target.value; return next })} /></label>)}
        <button className="primary" disabled={busy}>Record application</button>
      </form>
      {data.applicants.map((person) => <div className="club-list-row" key={person.id}>
        <div><strong>{person.name}</strong><small>{person.answers.join(' · ')}</small></div>
        <select aria-label={`Status for ${person.name}`} disabled={busy} value={person.status} onChange={(e) => save({ ...data,
          applicants: data.applicants.map((a) => a.id === person.id ? { ...a, status: e.target.value as Applicant['status'] } : a),
        })}>{['Applied', 'Interview', 'Accepted', 'Declined'].map((status) => <option key={status}>{status}</option>)}</select>
      </div>)}
    </section>
  </div>
}
