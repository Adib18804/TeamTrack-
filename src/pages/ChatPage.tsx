import React, { useEffect, useRef, useState } from 'react'
import { BarChart3, CheckCircle2, Download, FileText, GitBranch, Hash, Paperclip, Pin, Send, Sparkles, X } from 'lucide-react'
import {
  sendChatMessage,
  subscribeMessages,
  updateChatMessage,
  uploadChatAttachment,
  type ChatAttachment,
  type ChatMessage,
} from '../lib/dataService'

interface ChatPageProps {
  teamId: string
  teamName: string
  channel: string
  userName: string
  uid: string | null
  notify: (msg: string) => void
}

const MAX_CLOUD_BYTES = 10 * 1024 * 1024
const MAX_LOCAL_BYTES = 1.5 * 1024 * 1024

export default function ChatPage({ teamId, teamName, channel, userName, uid, notify }: ChatPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [showPollForm, setShowPollForm] = useState(false)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState('Yes, Looks good, Needs changes')
  const [repoUrl, setRepoUrl] = useState(() => localStorage.getItem(`teamtrack-repo-${teamId}`) || '')
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const unsub = subscribeMessages(teamId, channel, uid, setMessages)
    return () => unsub()
  }, [teamId, channel, uid])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const pinnedDecisions = messages.filter((m) => m.pinned)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if ((!text && !attachment) || uploading) return
    setDraft('')
    const pendingAttachment = attachment
    setAttachment(null)
    try {
      const saved = await sendChatMessage(
        {
          teamId,
          channel,
          author: userName,
          avatar: userName.slice(0, 2).toUpperCase(),
          text: text || (pendingAttachment ? `Shared file: ${pendingAttachment.name}` : ''),
          ...(pendingAttachment ? { attachment: pendingAttachment } : {}),
        },
        uid
      )
      if (!uid) setMessages((prev) => [...prev, saved])
    } catch {
      notify('Could not send message')
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (uid) {
      if (file.size > MAX_CLOUD_BYTES) {
        notify('File must be 10 MB or smaller')
        return
      }
      setUploading(true)
      try {
        const uploaded = await uploadChatAttachment(teamId, file)
        setAttachment(uploaded)
        notify('File ready to send')
      } catch {
        // Fallback for small files when cloud storage is unavailable
        if (file.size <= MAX_LOCAL_BYTES) {
          const reader = new FileReader()
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setAttachment({
                name: file.name,
                size: file.size,
                type: file.type || 'application/octet-stream',
                dataUrl: reader.result,
              })
            }
          }
          reader.readAsDataURL(file)
          notify('Cloud storage unavailable; attached inline')
        } else {
          notify('Could not upload file. Ensure it is an allowed type under 10 MB.')
        }
      } finally {
        setUploading(false)
      }
      return
    }

    if (file.size > MAX_LOCAL_BYTES) {
      notify('Guest preview supports files up to 1.5 MB. Sign in for 10 MB uploads.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          dataUrl: reader.result,
        })
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleMarkDecision(m: ChatMessage) {
    const nextDecision = !m.isDecision
    const patch = { isDecision: nextDecision, pinned: nextDecision ? true : m.pinned }
    await updateChatMessage(m.id, patch, uid)
    if (!uid) {
      setMessages((prev) => prev.map((item) => (item.id === m.id ? { ...item, ...patch } : item)))
    }
    notify(nextDecision ? 'Saved to Decisions Log' : 'Removed from Decisions Log')
  }

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault()
    const q = pollQuestion.trim()
    const opts = pollOptions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!q || opts.length < 2) {
      notify('Enter a question and at least 2 comma-separated options')
      return
    }
    const poll = {
      question: q,
      options: opts.map((text, idx) => ({ id: `opt-${idx}`, text, votes: [] })),
    }
    setPollQuestion('')
    setShowPollForm(false)
    const saved = await sendChatMessage(
      {
        teamId,
        channel,
        author: userName,
        avatar: userName.slice(0, 2).toUpperCase(),
        text: `📊 Poll: ${q}`,
        poll,
      },
      uid
    )
    if (!uid) setMessages((prev) => [...prev, saved])
    notify('Poll created')
  }

  async function handleVote(msg: ChatMessage, optionId: string) {
    if (!msg.poll) return
    const voter = uid || userName
    const nextOptions = msg.poll.options.map((o) => {
      const filtered = o.votes.filter((v) => v !== voter)
      return o.id === optionId ? { ...o, votes: [...filtered, voter] } : { ...o, votes: filtered }
    })
    const nextPoll = { ...msg.poll, options: nextOptions }
    if (!uid) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, poll: nextPoll } : m)))
    }
    await updateChatMessage(msg.id, { poll: nextPoll }, uid)
  }

  async function handleTogglePin(msg: ChatMessage) {
    const nextPinned = !msg.pinned
    if (!uid) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, pinned: nextPinned } : m)))
    }
    await updateChatMessage(msg.id, { pinned: nextPinned }, uid)
    notify(nextPinned ? 'Pinned to Decisions' : 'Unpinned from Decisions')
  }

  async function postCommitUpdate() {
    if (!repoUrl.trim()) {
      notify('Enter a GitHub/GitLab repository URL first')
      return
    }
    localStorage.setItem(`teamtrack-repo-${teamId}`, repoUrl.trim())
    const saved = await sendChatMessage(
      {
        teamId,
        channel,
        author: 'Git Feed',
        avatar: 'GH',
        text: `🔀 Linked repo ${repoUrl.trim()} — latest commit synced to #${channel}`,
      },
      uid
    )
    if (!uid) setMessages((prev) => [...prev, saved])
    notify('Repository feed updated')
  }

  return (
    <div className="discord-chat">
      <div className="discord-chat-welcome">
        <div className="discord-chat-badge">
          <Hash size={26} />
        </div>
        <h2>Topic Room: {channel}</h2>
        <p>
          Discussion room in <strong>{teamName}</strong>.
          {uid ? ' Synced in real time.' : ' Local preview mode.'}
        </p>
      </div>

      {channel === 'dev-chat' && (
        <div className="dev-feed-bar">
          <GitBranch size={16} />
          <input
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/org/repo"
            aria-label="Repository URL"
          />
          <button type="button" className="outline" onClick={postCommitUpdate}>
            Sync Git Feed
          </button>
        </div>
      )}

      {pinnedDecisions.length > 0 && (
        <div className="decisions-bar">
          <Pin size={14} />
          <strong>Pinned Decisions ({pinnedDecisions.length}):</strong>
          <span>{pinnedDecisions[pinnedDecisions.length - 1].text}</span>
        </div>
      )}

      <div className="discord-messages">
        {messages.length === 0 ? (
          <div className="discord-empty-chat">
            <Sparkles size={18} />
            <span>No messages yet. Start a conversation or create a poll!</span>
          </div>
        ) : (
          messages.map((m) => {
            const totalVotes = m.poll ? m.poll.options.reduce((sum, o) => sum + o.votes.length, 0) : 0
            const fileHref = m.attachment?.url || m.attachment?.dataUrl
            return (
              <div className={'discord-msg ' + (m.pinned ? 'is-pinned' : '')} key={m.id}>
                <div className="discord-avatar">{m.avatar}</div>
                <div className="discord-msg-body">
                  <div className="discord-msg-meta">
                    <strong>{m.author}</strong>
                    <time>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
                    <button
                      type="button"
                      className={'pin-btn ' + (m.pinned ? 'active' : '')}
                      title={m.pinned ? 'Unpin message' : 'Pin message'}
                      onClick={() => handleTogglePin(m)}
                    >
                      <Pin size={12} />
                    </button>
                    <button
                      type="button"
                      className={'pin-btn ' + (m.isDecision ? 'active' : '')}
                      title={m.isDecision ? 'Remove from Decisions Log' : 'Mark as Decision'}
                      onClick={() => handleMarkDecision(m)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11 }}
                    >
                      <CheckCircle2 size={12} />
                      {m.isDecision && <span>Decision</span>}
                    </button>
                  </div>
                  <p>{m.text}</p>
                  {m.attachment && fileHref && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: 8,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-soft)',
                        maxWidth: 340,
                      }}
                    >
                      {m.attachment.type.startsWith('image/') ? (
                        <img
                          src={fileHref}
                          alt={m.attachment.name}
                          style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 6, display: 'block', marginBottom: 6 }}
                        />
                      ) : null}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <FileText size={14} />
                          <span style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {m.attachment.name}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                            ({Math.max(1, Math.round(m.attachment.size / 1024))} KB)
                          </span>
                        </div>
                        <a
                          href={fileHref}
                          target={m.attachment.url ? '_blank' : undefined}
                          rel={m.attachment.url ? 'noopener noreferrer' : undefined}
                          download={m.attachment.name}
                          className="outline"
                          style={{ padding: '4px 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
                        >
                          <Download size={12} /> Save
                        </a>
                      </div>
                    </div>
                  )}
                  {m.poll && (
                    <div className="poll-card">
                      {m.poll.options.map((opt) => {
                        const pct = totalVotes ? Math.round((opt.votes.length / totalVotes) * 100) : 0
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className="poll-option"
                            onClick={() => handleVote(m, opt.id)}
                          >
                            <span className="poll-fill" style={{ width: `${pct}%` }} />
                            <span className="poll-label">{opt.text}</span>
                            <span className="poll-count">
                              {opt.votes.length} ({pct}%)
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {showPollForm && (
        <form className="poll-creator" onSubmit={handleCreatePoll}>
          <input
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Poll question (e.g. Best time for standup?)"
            required
          />
          <input
            value={pollOptions}
            onChange={(e) => setPollOptions(e.target.value)}
            placeholder="Options separated by comma"
            required
          />
          <button type="submit" className="primary">
            Post Poll
          </button>
        </form>
      )}

      {attachment && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 12px',
            margin: '0 12px 6px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--bg-soft)',
            fontSize: 12,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FileText size={14} />
            <strong>{attachment.name}</strong> ({Math.max(1, Math.round(attachment.size / 1024))} KB)
          </span>
          <button type="button" className="outline" style={{ padding: '2px 6px' }} onClick={() => setAttachment(null)}>
            <X size={12} />
          </button>
        </div>
      )}

      <form className="discord-composer" onSubmit={handleSend}>
        <input
          ref={fileInputRef}
          type="file"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
        />
        <button
          type="button"
          className="outline"
          title={uid ? 'Attach file (max 10 MB)' : 'Attach file (max 1.5 MB preview)'}
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip size={16} />
        </button>
        <button
          type="button"
          className="outline"
          title="Create quick poll"
          onClick={() => setShowPollForm(!showPollForm)}
        >
          <BarChart3 size={16} />
        </button>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={uploading ? 'Uploading attachment...' : `Message ${channel} room...`}
          aria-label={`Message ${channel} room`}
        />
        <button type="submit" className="primary" aria-label="Send message" disabled={uploading}>
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}
