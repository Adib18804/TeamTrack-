import { useState } from 'react'
import { Flag, X } from 'lucide-react'
import { ReportCategory } from '../lib/superAdminStore'
import '../styles/superAdmin.css'

interface SupportReportModalProps {
  open: boolean
  onClose: () => void
  reporterName: string
  reporterEmail: string
  activeTeamName?: string
  onSubmit: (payload: {
    type: 'violation' | 'support'
    category: ReportCategory
    targetUserEmail?: string
    targetTeamName?: string
    description: string
  }) => Promise<void>
}

const CATEGORIES: ReportCategory[] = [
  'Harassment / Abuse',
  'Profanity / Hate Speech',
  'Spam / Fake Team',
  'Bug Report',
  'Feature Request',
]

export function SupportReportModal({
  open,
  onClose,
  reporterName,
  reporterEmail,
  activeTeamName,
  onSubmit,
}: SupportReportModalProps) {
  const [category, setCategory] = useState<ReportCategory>('Harassment / Abuse')
  const [targetUserEmail, setTargetUserEmail] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!open) return null

  const isViolation =
    category === 'Harassment / Abuse' ||
    category === 'Profanity / Hate Speech' ||
    category === 'Spam / Fake Team'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!description.trim()) return
    setSaving(true)
    setError('')
    try {
      await onSubmit({
      type: isViolation ? 'violation' : 'support',
      category,
      ...(targetUserEmail.trim() ? { targetUserEmail: targetUserEmail.trim() } : {}),
      ...(activeTeamName ? { targetTeamName: activeTeamName } : {}),
      description: description.trim(),
      })
      setTargetUserEmail('')
      setDescription('')
      onClose()
    } catch {
      setError('Could not submit your report. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sa-modal-backdrop" onClick={onClose}>
      <div className="sa-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="sa-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700 }}>
            <Flag size={16} color="#fb7185" />
            Report Violation / System Support
          </div>
          <button onClick={onClose} className="sa-modal-close" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
              className="sa-select"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {isViolation && (
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>
                Reported User Email (optional)
              </label>
              <input
                value={targetUserEmail}
                onChange={(e) => setTargetUserEmail(e.target.value)}
                placeholder="user@example.com"
                className="sa-input"
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>
              Details
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the violation, bug, or feature request..."
              className="sa-textarea"
            />
          </div>

          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            Submitting as {reporterName || 'Guest'} ({reporterEmail || 'guest@teamtracks.app'}).
          </div>
          {error && <p role="alert">{error}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
            <button type="button" onClick={onClose} className="sa-btn">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="sa-btn sa-btn-primary">
              {saving ? 'Submitting…' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
