import React, { useEffect, useRef, useState } from 'react'
import { MessageSquare, Send } from 'lucide-react'

type Message = { id: string; text: string; createdAt: string }
const key = 'teamtrack-local-chat-preview-v1'
function readMessages(): Message[] {
  try { const parsed = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(parsed) ? parsed : [] } catch { return [] }
}
export default function ChatPage({ notify }: { notify: (message: string) => void }) {
  const [messages, setMessages] = useState<Message[]>(readMessages)
  const [draft, setDraft] = useState('')
  const [limit, setLimit] = useState(50)
  const bottom = useRef<HTMLDivElement>(null)
  const shouldScroll = useRef(true)
  useEffect(() => {
    const sync = (event: StorageEvent) => { if (event.key === key) { shouldScroll.current = true; setMessages(readMessages()) } }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => { if (shouldScroll.current) bottom.current?.scrollIntoView({ block: 'nearest' }); shouldScroll.current = true }, [messages])
  function send(event: React.FormEvent) {
    event.preventDefault()
    if (!draft.trim()) return
    const next = [...readMessages(), { id: window.crypto.randomUUID(), text: draft.trim(), createdAt: new Date().toISOString() }]
    try { localStorage.setItem(key, JSON.stringify(next)); setMessages(next); setDraft(''); notify('Message saved locally') } catch { notify('Could not save the message') }
  }
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span/> WORKSPACE</div><h1>Chat</h1><p>Workspace conversation preview.</p></div></div>
    <section className="panel chat-panel"><div className="panel-head"><div><h2>Workspace chat</h2><p>Local preview · messages stay in this browser</p></div><MessageSquare size={20}/></div>
      <div className="chat-history" aria-live="polite">
        {messages.length > limit && <button className="outline" onClick={() => { shouldScroll.current = false; setLimit(limit + 50) }}>Load earlier messages</button>}
        {!messages.length && <div className="empty"><span className="empty-icon"><MessageSquare size={23}/></span><strong>No messages yet</strong><p>Write a message below to start the preview.</p></div>}
        {messages.slice(-limit).map(message => <div className="message-bubble" key={message.id}><p>{message.text}</p><small>{new Date(message.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</small></div>)}<div ref={bottom}/>
      </div>
      <form className="chat-compose" onSubmit={send}><input aria-label="Message" placeholder="Write a message…" value={draft} onChange={e => setDraft(e.target.value)}/><button className="primary" disabled={!draft.trim()} type="submit"><Send size={17}/> Send</button></form>
    </section>
  </>
}
