import React, { useState } from 'react'
import { Award, Building2, Heart, MessageCircle, Plus, Search, Share2, Sparkles, Users } from 'lucide-react'

export interface ClubShowcase {
  id: string
  name: string
  university: string
  slug: string
  tagline: string
  members: number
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
    badges: ['🏆 Hackathon Champion', '💻 Coding Contest Host', '🌟 500+ Members'],
  },
  {
    id: 'buet-robotics',
    name: 'BUET Robotics Society',
    university: 'BUET',
    slug: '/club/buet-robotics',
    tagline: 'Autonomous rovers, embedded systems, and national robocon.',
    members: 410,
    badges: ['🔬 Top Research Club', '🤖 Robocon Finalist'],
  },
  {
    id: 'nsu-esports',
    name: 'NSU Esports & Gaming Guild',
    university: 'NSU',
    slug: '/club/nsu-esports',
    tagline: 'Inter-university Valorant, FIFA, and competitive scrims.',
    members: 520,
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

export function ExploreAndClubView({
  userName,
  onNotify,
}: {
  userName: string
  onNotify: (msg: string) => void
}) {
  const [clubs, setClubs] = useState<ClubShowcase[]>(INITIAL_CLUBS)
  const [posts, setPosts] = useState<ClubFeedPost[]>(INITIAL_POSTS)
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
      id: 'p-' + Date.now(),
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
    setPosts((prev) => [post, ...prev])
    setNewPost('')
    onNotify('Published to Public Club Feed!')
  }

  function toggleFollow(id: string) {
    setClubs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, following: !c.following } : c))
    )
  }

  function toggleLike(id: string) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
          : p
      )
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span className="pill">Public Discovery · Clubs & Feed</span>
          <h2 style={{ margin: '6px 0 4px' }}>Explore University Clubs & Daily Feed</h2>
          <p className="muted" style={{ margin: 0 }}>
            Discover verified campus clubs, achievement badges, and LinkedIn-style daily updates.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={16} className="muted-icon" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search club or university (DIU, BUET, NSU)..."
            style={{ minWidth: 240 }}
          />
        </div>
      </div>

      {/* Public Club Showcase Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        {filteredClubs.map((club) => (
          <div key={club.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={16} />
                  <strong>{club.name}</strong>
                </div>
                <small className="muted">
                  {club.university} · {club.slug} · <Users size={11} style={{ display: 'inline' }} /> {club.members} members
                </small>
              </div>
              <button
                type="button"
                className={club.following ? 'outline' : 'primary'}
                style={{ padding: '5px 10px', fontSize: 12 }}
                onClick={() => toggleFollow(club.id)}
              >
                {club.following ? 'Following' : 'Follow'}
              </button>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>{club.tagline}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {club.badges.map((b) => (
                <span key={b} className="pill" style={{ fontSize: 11 }}>
                  <Award size={11} style={{ marginRight: 4 }} />
                  {b}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* LinkedIn-Style Daily Club Feed */}
      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={17} /> Public Club Feed
        </h3>
        <form onSubmit={handlePublishPost} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
          <textarea
            rows={2}
            value={newPost}
            onChange={(e) => setNewPost(e.target.value)}
            placeholder="Share a club announcement, hackathon win, or recruitment update..."
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <select value={newTag} onChange={(e) => setNewTag(e.target.value)}>
              <option value="Announcement">Announcement</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Research">Research</option>
              <option value="Recruitment">Recruitment</option>
              <option value="Esports">Esports</option>
            </select>
            <button type="submit" className="primary">
              <Plus size={15} /> Post Update
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {posts.map((post) => (
            <div key={post.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div>
                  <strong>{post.clubName}</strong>
                  <small className="muted" style={{ display: 'block' }}>
                    {post.author} · {post.university} · {post.time}
                  </small>
                </div>
                <span className="pill">{post.tag}</span>
              </div>
              <p style={{ margin: '8px 0 12px', fontSize: 14 }}>{post.content}</p>
              <div style={{ display: 'flex', gap: 14 }}>
                <button
                  type="button"
                  className="outline"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => toggleLike(post.id)}
                >
                  <Heart size={13} fill={post.liked ? 'currentColor' : 'none'} /> {post.likes}
                </button>
                <button
                  type="button"
                  className="outline"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => onNotify('Comments thread opened')}
                >
                  <MessageCircle size={13} /> {post.comments}
                </button>
                <button
                  type="button"
                  className="outline"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => onNotify('Public post link copied!')}
                >
                  <Share2 size={13} /> Share
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
