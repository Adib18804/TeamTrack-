import React, { useState } from 'react'
import { Award, Building2, Heart, MessageCircle, Plus, Search, Share2, Sparkles, Users } from 'lucide-react'
import { isFirebaseConfigured } from '../lib/firebase'

export interface ClubShowcase {
  id: string
  name: string
  university: string
  slug: string
  tagline: string
  members: number
  color: string
  badges: string[]
  following?: boolean
}

export interface ClubFeedPost {
  id: string
  clubName: string
  university: string
  author: string
  time: string
  content: string
  tag: string
  likes: number
  liked?: boolean
  comments: number
}

const INITIAL_CLUBS: ClubShowcase[] = [
  {
    id: 'diu-cpc',
    name: 'DIU Computer & Programming Club',
    university: 'DIU',
    slug: '/club/diu-cpc',
    tagline: 'Competitive programming, hackathons, and peer mentorship.',
    members: 640,
    color: '#3b82f6',
    badges: ['🏆 Hackathon Champion', '💻 Coding Contest Host', '🌟 500+ Members'],
  },
  {
    id: 'buet-robotics',
    name: 'BUET Robotics Society',
    university: 'BUET',
    slug: '/club/buet-robotics',
    tagline: 'Autonomous rovers, embedded systems, and national robocon.',
    members: 410,
    color: '#10b981',
    badges: ['🔬 Top Research Club', '🤖 Robocon Finalist'],
  },
  {
    id: 'nsu-esports',
    name: 'NSU Esports & Gaming Guild',
    university: 'NSU',
    slug: '/club/nsu-esports',
    tagline: 'Inter-university Valorant, FIFA, and competitive scrims.',
    members: 520,
    color: '#8b5cf6',
    badges: ['🎮 Esports Winner', '🌟 500+ Members'],
  },
]

const INITIAL_POSTS: ClubFeedPost[] = [
  {
    id: 'p1',
    clubName: 'DIU Computer & Programming Club',
    university: 'DIU',
    author: 'President · DIU CPC',
    time: '2h ago',
    content:
      'Registration is now open for Intra-University Hackathon 2027! Form your 3-member team on TeamTracks and track your pitch checklist.',
    tag: 'Hackathon',
    likes: 48,
    comments: 12,
  },
  {
    id: 'p2',
    clubName: 'BUET Robotics Society',
    university: 'BUET',
    author: 'Lab Lead · BUET Robotics',
    time: '5h ago',
    content:
      'Successfully completed our autonomous rover field test! Full methodology & CAD notes shared with our club members.',
    tag: 'Research',
    likes: 73,
    comments: 19,
  },
]

function readPreview<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch { return fallback }
}

export function ExploreAndClubView({
  userName,
  onNotify,
  publicOnly = false,
}: {
  userName: string
  onNotify: (msg: string) => void
  publicOnly?: boolean
}) {
  const [clubs, setClubs] = useState<ClubShowcase[]>(() => publicOnly ? INITIAL_CLUBS : readPreview('teamtrack-club-preview-clubs', INITIAL_CLUBS))
  const [posts, setPosts] = useState<ClubFeedPost[]>(() => publicOnly ? INITIAL_POSTS : readPreview('teamtrack-club-preview-posts', INITIAL_POSTS))
  const [comments, setComments] = useState<Record<string, string[]>>(() => publicOnly ? {} : readPreview('teamtrack-club-preview-comments', {}))
  const [commentPost, setCommentPost] = useState<string | null>(null)
  const [commentText, setCommentText] = useState('')
  const [search, setSearch] = useState('')
  const [newPost, setNewPost] = useState('')
  const [newTag, setNewTag] = useState('Announcement')

  const filteredClubs = clubs.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.university.toLowerCase().includes(search.toLowerCase())
  )

  function handlePublishPost(e: React.FormEvent) {
    e.preventDefault()
    if (!newPost.trim()) return
    const post: ClubFeedPost = {
      id: 'p-' + crypto.randomUUID(),
      clubName: 'Your Club / Workspace',
      university: 'Campus',
      author: userName,
      time: 'Just now',
      content: newPost.trim(),
      tag: newTag,
      likes: 1,
      liked: true,
      comments: 0,
    }
    const next = [post, ...posts]
    if (!persistPreview('teamtrack-club-preview-posts', next)) return
    setPosts(next)
    setNewPost('')
    onNotify('Saved to the local preview feed')
  }

  function persistPreview(key: string, value: unknown) {
    if (isFirebaseConfigured) {
      onNotify('Public feed publishing is not available yet')
      return false
    }
    try { localStorage.setItem(key, JSON.stringify(value)); return true }
    catch { onNotify('Could not save preview data'); return false }
  }

  function toggleFollow(id: string) {
    const next = clubs.map((c) => (c.id === id ? { ...c, following: !c.following } : c))
    if (persistPreview('teamtrack-club-preview-clubs', next)) setClubs(next)
  }

  function toggleLike(id: string) {
    const next = posts.map((p) =>
        p.id === id
          ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
          : p
      )
    if (persistPreview('teamtrack-club-preview-posts', next)) setPosts(next)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1120, margin: '0 auto', width: '100%' }}>
      {/* Header & Search */}
      <div
        className="card"
        style={{
          padding: 22,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <span className="pill">Preview · Local club directory</span>
          <h2 style={{ margin: '8px 0 4px', fontSize: 22 }}>Explore University Clubs & Daily Feed</h2>
          <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
            Sample clubs and feed updates. Changes are stored in this browser only.
          </p>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--main-bg)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: '6px 12px',
            width: '100%',
            maxWidth: 320,
          }}
        >
          <Search size={16} className="muted-icon" style={{ flexShrink: 0 }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search club or university..."
            style={{ border: 'none', background: 'transparent', width: '100%', padding: 0, outline: 'none' }}
          />
        </div>
      </div>

      {/* Public Club Showcase Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        {filteredClubs.map((club) => (
          <div
            key={club.id}
            className="card"
            style={{
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              borderTop: `3px solid ${club.color}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: club.color,
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {club.university}
                </div>
                <div>
                  <strong style={{ fontSize: 15, display: 'block', lineHeight: 1.3 }}>{club.name}</strong>
                  <small className="muted" style={{ fontSize: 12 }}>
                    {club.slug} · <Users size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /> {club.members}
                  </small>
                </div>
              </div>
              <button
                type="button"
                disabled={publicOnly || isFirebaseConfigured}
                className={club.following ? 'outline' : 'primary'}
                style={{ padding: '6px 12px', fontSize: 12, flexShrink: 0 }}
                onClick={() => toggleFollow(club.id)}
              >
                {club.following ? 'Following' : 'Follow'}
              </button>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>{club.tagline}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 'auto' }}>
              {club.badges.map((b) => (
                <span key={b} className="pill" style={{ fontSize: 11.5, padding: '4px 9px' }}>
                  <Award size={11} style={{ marginRight: 4 }} />
                  {b}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* LinkedIn-Style Daily Club Feed */}
      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ marginTop: 0, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: 17 }}>
          <Sparkles size={18} /> Public Club Feed
        </h3>
        {isFirebaseConfigured && <p className="muted">Public publishing is unavailable in this preview.</p>}
        {!publicOnly && <form onSubmit={handlePublishPost} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 22 }}>
          <textarea
            rows={3}
            value={newPost}
            onChange={(e) => setNewPost(e.target.value)}
            placeholder="Share a club announcement, hackathon win, or recruitment update..."
            style={{ padding: 12, borderRadius: 10 }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <select value={newTag} onChange={(e) => setNewTag(e.target.value)} style={{ padding: '8px 12px', borderRadius: 8 }}>
              <option value="Announcement">Announcement</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Research">Research</option>
              <option value="Recruitment">Recruitment</option>
              <option value="Esports">Esports</option>
            </select>
            <button type="submit" disabled={isFirebaseConfigured} className="primary" style={{ padding: '8px 16px' }}>
              <Plus size={15} /> Post Update
            </button>
          </div>
        </form>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {posts.map((post) => (
            <div
              key={post.id}
              id={`post-${post.id}`}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 18,
                background: 'var(--main-bg)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Building2 size={18} className="muted-icon" />
                  <div>
                    <strong style={{ fontSize: 14.5 }}>{post.clubName}</strong>
                    <small className="muted" style={{ display: 'block', fontSize: 12 }}>
                      {post.author} · {post.university} · {post.time}
                    </small>
                  </div>
                </div>
                <span className="pill">{post.tag}</span>
              </div>
              <p style={{ margin: '10px 0 14px', fontSize: 14, lineHeight: 1.55 }}>{post.content}</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  disabled={publicOnly || isFirebaseConfigured}
                  className="outline"
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={() => toggleLike(post.id)}
                >
                  <Heart size={13} fill={post.liked ? 'currentColor' : 'none'} /> {post.likes}
                </button>
                <button
                  type="button"
                  className="outline"
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={() => setCommentPost(commentPost === post.id ? null : post.id)}
                >
                  <MessageCircle size={13} /> {post.comments}
                </button>
                <button
                  type="button"
                  className="outline"
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={async () => {
                    try {
                      const link = new URL(window.location.href)
                      link.searchParams.set('view', 'Explore')
                      link.hash = `post-${post.id}`
                      await navigator.clipboard.writeText(link.toString())
                      onNotify('Preview link copied')
                    } catch { onNotify('Could not copy link') }
                  }}
                >
                  <Share2 size={13} /> Share
                </button>
              </div>
              {commentPost === post.id && <div style={{ marginTop: 12 }}>
                {(comments[post.id] ?? []).map((comment, index) => <p key={index}>{comment}</p>)}
                <form className="action-row" onSubmit={(e) => {
                  e.preventDefault()
                  if (!commentText.trim()) return
                  const next = { ...comments, [post.id]: [...(comments[post.id] ?? []), commentText.trim()] }
                  if (persistPreview('teamtrack-club-preview-comments', next)) {
                    setComments(next); setCommentText('')
                  }
                }}>
                  <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a preview comment" />
                  <button className="outline" disabled={isFirebaseConfigured || publicOnly}>Add comment</button>
                </form>
              </div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
