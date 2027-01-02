import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { loadUserProfile, saveUserProfile, type UserProfile } from '../lib/dataService'

export function ProfileEditor({ uid, email, name, onClose, onSaved }: {
  uid: string
  email: string
  name: string
  onClose: () => void
  onSaved: (profile: UserProfile) => void
}) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let active = true
    loadUserProfile(uid).then((stored) => {
      if (active) setProfile(stored ?? { uid, email, name, university: '', interestedDomain: '', futureGoal: '' })
    }).catch(() => { if (active) setError('Could not load your profile. Close and try again.') })
    return () => { active = false }
  }, [uid, email, name])
  function field(key: keyof UserProfile, value: string) {
    setProfile((current) => current ? { ...current, [key]: value } : current)
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!profile?.name.trim() || saving) return
    setSaving(true)
    setError('')
    try {
      const next = { ...profile, name: profile.name.trim() }
      await saveUserProfile(next)
      onSaved(next)
      onClose()
    } catch { setError('Could not save your profile. Please try again.') }
    finally { setSaving(false) }
  }
  return <div className="modal-backdrop" onMouseDown={onClose}>
    <section className="modal" role="dialog" aria-modal="true" aria-label="Edit profile" onMouseDown={(event) => event.stopPropagation()}>
      <div className="modal-head"><h2>Edit profile</h2><button className="icon-button" aria-label="Close profile editor" onClick={onClose}><X size={18} /></button></div>
      {error && <p role="alert">{error}</p>}
      {!profile ? <p role="status">{error ? 'Profile unavailable' : 'Loading profile…'}</p> : <form onSubmit={submit}>
        <label>Name<input required value={profile.name} onChange={(e) => field('name', e.target.value)} /></label>
        <label>Bio<textarea rows={3} value={profile.bio ?? ''} onChange={(e) => field('bio', e.target.value)} /></label>
        <label>University<input value={profile.university} onChange={(e) => field('university', e.target.value)} /></label>
        <label>Domains<input value={profile.interestedDomain} onChange={(e) => field('interestedDomain', e.target.value)} placeholder="Research, Design, ..." /></label>
        <label>GitHub URL<input type="url" value={profile.githubUrl ?? ''} onChange={(e) => field('githubUrl', e.target.value)} /></label>
        <label>LinkedIn URL<input type="url" value={profile.linkedinUrl ?? ''} onChange={(e) => field('linkedinUrl', e.target.value)} /></label>
        <button className="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
      </form>}
    </section>
  </div>
}
