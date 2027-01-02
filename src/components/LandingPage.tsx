import React, { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  GraduationCap,
  Layers3,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
  X,
  Zap,
} from 'lucide-react'

interface LandingPageProps {
  onSignIn: () => void
  onRegister: () => void
  onEnterDemo: () => void
  logo: React.ReactNode
}

const showcaseTabs = [
  {
    id: 'projects',
    label: 'Projects & Tasks',
    icon: FolderKanban,
    title: 'Ship group projects without chaos',
    desc: 'Organize milestones, balance team workload, and turn meeting notes into actionable tasks in one click.',
    bullets: ['Kanban & task lists', 'Workload balance view', 'Meeting notes → Tasks'],
  },
  {
    id: 'chat',
    label: 'Channels & Polls',
    icon: MessageSquare,
    title: 'Focused team conversations',
    desc: 'Discuss work in dedicated channels, run 1-click polls, and pin key decisions so nothing gets lost.',
    bullets: ['Real-time cloud sync', 'Quick polls & voting', 'Pinned decision log'],
  },
  {
    id: 'learning',
    label: 'Learning & Focus',
    icon: GraduationCap,
    title: 'Grow together as a student team',
    desc: 'Track shared learning roadmaps, upvote top research papers, and run 25m Pomodoro focus sessions.',
    bullets: ['Shared roadmap progress', 'Upvoted resources', '25m / 5m Focus Room'],
  },
  {
    id: 'pro',
    label: 'Startup & Research Pro',
    icon: Rocket,
    title: 'Scale startups & research labs',
    desc: 'Unlock Stock & Inventory, Business Finance, Mini CRM, and Hypothesis & Citation tracking in Pro Suite.',
    bullets: ['100% Free for Student Teams', 'Startup Stock, Finance & CRM', 'Research Hypothesis & Citations'],
  },
] as const

const reasons = [
  {
    icon: Zap,
    title: 'Built for Speed',
    desc: 'Switch teams, jump into channels, and create tasks in seconds with ⌘K.',
  },
  {
    icon: ShieldCheck,
    title: 'Clear Ownership',
    desc: 'Leader, Co-Leader, and Member roles keep every group project organized.',
  },
  {
    icon: Rocket,
    title: 'Student-First Design',
    desc: 'Match by university & domain, track learning roadmaps, and stay motivated.',
  },
]

export function LandingPage({ onSignIn, onRegister, onEnterDemo, logo }: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<(typeof showcaseTabs)[number]['id']>('projects')
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'security' | null>(null)
  const current = showcaseTabs.find((t) => t.id === activeTab) || showcaseTabs[0]

  return (
    <div className="landing-page">
      <div className="landing-ambient-bg" aria-hidden="true">
        <span className="ambient-orb orb-1" />
        <span className="ambient-orb orb-2" />
        <span className="ambient-orb orb-3" />
        <span className="ambient-orb orb-4" />
      </div>
      <header className="landing-nav">
        <div className="landing-brand">
          <span className="landing-logo-box">{logo}</span>
          <strong>TeamTracks</strong>
        </div>
        <div className="landing-nav-actions">
          <a className="outline" href="/explore">Explore clubs</a>
          <button type="button" className="outline" onClick={onSignIn}>
            Sign In
          </button>
          <button type="button" className="primary" onClick={onRegister}>
            Get Started <ArrowRight size={15} />
          </button>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero animate-fade-up">
          <div className="landing-badge">
            <Sparkles size={14} /> Built for Student Teams, Clubs &amp; Research Labs
          </div>
          <h1>
            One workspace for your <span>projects, chat, and growth</span>.
          </h1>
          <p>
            Stop scattering tasks, decisions, and study resources across five different apps. TeamTracks brings
            structured project tracking, real-time channels, and role-based team management into one unified workspace.
          </p>
          <div className="landing-cta-row">
            <button type="button" className="primary landing-cta-lg" onClick={onRegister}>
              Create Free Account <ArrowRight size={17} />
            </button>
            <button type="button" className="outline landing-cta-lg" onClick={onEnterDemo}>
              Explore Live Workspace
            </button>
          </div>
          <div className="landing-trust">
            <span>
              <Users size={15} /> University &amp; Club Ready
            </span>
            <span>
              <Rocket size={15} /> Startups &amp; Pro Research
            </span>
            <span>
              <Timer size={15} /> Built-in Focus Room
            </span>
            <span>
              <Layers3 size={15} /> Real-time Cloud Sync
            </span>
          </div>
        </section>

        <section className="landing-showcase animate-fade-up-delay">
          <div className="showcase-tabs">
            {showcaseTabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={'showcase-tab ' + (activeTab === id ? 'active' : '')}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="showcase-card">
            <div>
              <h2>{current.title}</h2>
              <p>{current.desc}</p>
            </div>
            <ul className="showcase-list">
              {current.bullets.map((b) => (
                <li key={b}>
                  <CheckCircle2 size={16} /> {b}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-reasons animate-fade-up-delay">
          <h2>Why students, startups &amp; researchers choose TeamTracks</h2>
          <div className="reasons-grid">
            {reasons.map(({ icon: Icon, title, desc }) => (
              <div className="reason-card" key={title}>
                <span className="reason-icon">
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} TeamTrack · Built for collaborative teams</span>
        <div className="landing-footer-links">
          <button type="button" className="text-button" onClick={() => setLegalModal('privacy')}>
            Privacy Policy
          </button>
          <button type="button" className="text-button" onClick={() => setLegalModal('terms')}>
            Terms of Service
          </button>
          <button type="button" className="text-button" onClick={() => setLegalModal('security')}>
            Security
          </button>
        </div>
      </footer>

      {legalModal && (
        <div className="modal-backdrop" onMouseDown={() => setLegalModal(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              legalModal === 'privacy'
                ? 'Privacy Policy'
                : legalModal === 'terms'
                  ? 'Terms of Service'
                  : 'Security & Isolation'
            }
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h2>
                {legalModal === 'privacy'
                  ? 'Privacy Policy'
                  : legalModal === 'terms'
                    ? 'Terms of Service'
                    : 'Security & Isolation'}
              </h2>
              <button className="icon-button" aria-label="Close dialog" onClick={() => setLegalModal(null)}>
                <X size={19} />
              </button>
            </div>
            {legalModal === 'privacy' ? (
              <div className="legal-copy">
                <p>
                  <strong>Data Minimization &amp; Purpose:</strong> TeamTracks collects only the profile
                  information you provide during registration (name, email, university/organization,
                  interested domain, and future goal) to personalize your workspace experience.
                </p>
                <p>
                  <strong>Strict Team Isolation &amp; Zero Admin Visibility:</strong> Every team&apos;s
                  workspace is strictly isolated. Platform administrators and Super Admins cannot view,
                  access, or read any team&apos;s internal chats, shared resources, files, or private
                  discussions.
                </p>
                <p>
                  <strong>International Privacy Rights (GDPR / CCPA):</strong> You retain full ownership
                  of your data, including the right to access, export, correct, or permanently delete your
                  account and personal records at any time. We never sell, rent, or share your personal
                  or team data with third-party advertisers.
                </p>
              </div>
            ) : legalModal === 'terms' ? (
              <div className="legal-copy">
                <p>
                  <strong>Acceptable Use &amp; Eligibility:</strong> TeamTracks is built for student teams,
                  clubs, research labs, and startups. You agree to use the platform lawfully and respect
                  intellectual property and academic integrity.
                </p>
                <p>
                  <strong>Governance &amp; Role-Based Access:</strong> Team Leaders manage workspace
                  membership, co-leader appointments, and sensitive actions. Co-Leaders manage day-to-day
                  tasks and channels. Platform administrators oversee system health only and have zero
                  access to private team content.
                </p>
                <p>
                  <strong>Service Availability &amp; Termination:</strong> You may stop using TeamTracks
                  and request account deletion at any time. Accounts engaging in abuse, unauthorized
                  access attempts, or unlawful activity may be suspended.
                </p>
              </div>
            ) : (
              <div className="legal-copy">
                <p>
                  <strong>Encryption &amp; Transport Security:</strong> All data in transit is encrypted
                  via TLS/HTTPS, and workspace data is stored on encrypted cloud infrastructure with
                  strict access controls.
                </p>
                <p>
                  <strong>Zero Super Admin Access:</strong> Super Admins cannot view or inspect any
                  team&apos;s internal chats, messages, resources, tasks, or private workspace content.
                  Platform administration is strictly limited to high-level system health.
                </p>
                <p>
                  <strong>Isolated Tenant Architecture:</strong> Team channels, tasks, research notes,
                  and resources are scoped strictly to authorized team members, with role-based
                  authorization checks and session protection.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
