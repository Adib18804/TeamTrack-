import {
  CalendarDays, Activity, BarChart3, BookOpen, CheckSquare2,
  Sparkles, Plus, ChevronRight, MessageSquare, MessageCircle, FileText
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'

export function PageHeader({ icon: Icon, title, subtitle, accent = true, actions }: any) {
  return (
    <div className="space-y-2 mb-7">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <Icon className="h-4 w-4" />{typeof Icon !== 'string' ? title : 'Module'}
      </div>
      <div className="workspace-page-header flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-2">
          <h1 className="workspace-page-title text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">{subtitle}</p>
        </div>
        {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
      </div>
    </div>
  )
}

function ModuleShell({ icon: Icon, title, subtitle, status, children, accentBg, fade }: any) {
  return (
    <div className={cn('relative overflow-hidden rounded-2xl border-2 border-border bg-card', fade && 'animate-fade-in')}>
      <div className={cn('absolute inset-0 opacity-40 pointer-events-none', accentBg || 'bg-gradient-to-br from-primary/5 via-transparent to-transparent')} />
      <div className="relative p-8 md:p-10 max-w-3xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted/70 border border-border mb-6 text-xs md:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <Icon className="h-4 w-4" />{status || 'In progress'}
        </div>
        <div className="flex items-center gap-4 mb-5">
          <div className="h-16 w-16 rounded-2xl bg-primary/15 text-primary grid place-items-center shadow-sm">
            <Icon className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{title}</h2>
          </div>
        </div>
        <p className="text-lg md:text-xl text-muted-foreground leading-relaxed mb-8">{subtitle}</p>
        <Separator className="my-8" />
        {children}
      </div>
    </div>
  )
}

function EmptyIllustration({ icon: Icon, text, cta, href }: any) {
  return (
    <div className="p-10 md:p-14 rounded-2xl bg-muted/30 border-2 border-dashed border-border/60 text-center max-w-xl mx-auto">
      <div className="mx-auto h-16 w-16 md:h-20 md:w-20 rounded-2xl bg-muted text-muted-foreground grid place-items-center mb-6 shadow-sm">
        <Icon className="h-8 w-8 md:h-10 md:w-10" />
      </div>
      <h3 className="text-2xl md:text-3xl font-bold mb-3">Nothing here yet</h3>
      <p className="text-lg text-muted-foreground mb-8 leading-relaxed">{text}</p>
      <Button className="h-12 !text-base md:!text-lg px-6" asChild><Link to={href || '/dashboard'}>{cta || 'Get started'} <ChevronRight className="h-4 w-4 ml-0.5 md:h-5 md:w-5 md:ml-1" /></Link></Button>
    </div>
  )
}

export { CalendarPage, ActivityPage, AnalyticsPage } from './WorkspaceInsights'

export function KnowledgeBasePage() {
  const categories = [
    { name: 'Getting Started', count: 8, icon: Sparkles, color: 'bg-blue-500' },
    { name: 'Playbooks', count: 14, icon: FileText, color: 'bg-violet-500' },
    { name: 'Architecture', count: 6, icon: BookOpen, color: 'bg-emerald-500' },
    { name: 'Policies', count: 5, icon: MessageSquare, color: 'bg-amber-500' },
    { name: 'Runbooks', count: 11, icon: MessageCircle, color: 'bg-rose-500' },
    { name: 'Templates', count: 9, icon: CheckSquare2, color: 'bg-teal-500' },
  ]
  return (
    <div>
      <PageHeader icon={BookOpen} title="Knowledge Base" subtitle="Document everything — team docs, policies, runbooks, guides."
        actions={<Button className="h-11"><Plus className="h-4 w-4 mr-1.5" />New page</Button>} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5 mb-7">
        {categories.map(c => (
          <Card key={c.name} className="border-2 hover:shadow-md transition-all group cursor-pointer">
            <CardContent className="p-5 md:p-6 flex items-start gap-4">
              <div className={cn('h-12 w-12 md:h-14 md:w-14 rounded-xl md:rounded-2xl grid place-items-center shrink-0 text-white shadow-sm', c.color)}>
                <c.icon className="h-6 w-6 md:h-7 md:w-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-xl md:text-2xl font-bold group-hover:text-primary transition-colors">{c.name}</h3>
                  <Badge variant="outline" className="text-sm md:text-base px-2.5 py-0.5">{c.count}</Badge>
                </div>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">Curated internal documentation and team references.</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <EmptyIllustration icon={BookOpen} text="Knowledge base documentation is created by your team dynamically. Add pages, subpages, and rich content in a future editor." cta="Browse tasks instead" href="/tasks" />
    </div>
  )
}

export function TaskDetailPage() {
  return (
    <div>
      <PageHeader icon={CheckSquare2} title="Task details" subtitle="Deep dive into a task: workflow, discussion, proof, review." />
      <ModuleShell
        icon={CheckSquare2}
        title="Dynamic task detail"
        subtitle="Each task opens with requirements, assignees, status, progress, attachments, resources, review workflow, and a dedicated threaded discussion."
        status="Individual task view"
        accentBg="bg-gradient-to-br from-violet-500/5 via-primary/5 to-transparent"
        fade
      >
        <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
          Click any task card from the main tasks list to open its full detail view (planned for the routed <code className="mx-1 px-1.5 py-0.5 rounded bg-muted text-xs md:text-sm">/tasks/:id</code> page).
          You'll see full description, timeline, comments, proof submissions, review approvals/rejections, and activity history.
        </p>
        <div className="mt-6 md:mt-8 flex flex-wrap gap-2.5 md:gap-3">
          <Button variant="outline" className="h-11" asChild><Link to="/tasks"><ChevronRight className="h-4 w-4 mr-1 rotate-180" />Back to all tasks</Link></Button>
          <Button className="h-11"><CheckSquare2 className="h-4 w-4 mr-1.5" />Mark in progress</Button>
        </div>
      </ModuleShell>
    </div>
  )
}
