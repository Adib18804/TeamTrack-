import { ClipboardList, FolderKanban, MessageSquare } from 'lucide-react'
import { useWorkspaceInsights } from '@/hooks/useWorkspaceInsights'

export default function WorkspaceSearchResults({ query, onSelect }: { query: string; onSelect: (path: string) => void }) {
  const data = useWorkspaceInsights(true)
  const term = query.trim().toLowerCase()
  const matches = (value: string) => value.toLowerCase().includes(term)
  const results = [
    ...data.tasks.filter(t => matches(t.title)).map(t => ({ id: t.taskId, title: t.title, kind: 'Task', path: `/tasks?search=${encodeURIComponent(t.title)}`, icon: ClipboardList })),
    ...data.projects.filter(p => matches(p.name)).map(p => ({ id: p.projectId, title: p.name, kind: 'Project', path: `/projects/${p.projectId}`, icon: FolderKanban })),
    ...data.messages.filter(m => matches(m.content)).map(m => ({ id: m.messageId, title: m.content, kind: 'Message', path: `/chat?channel=${encodeURIComponent(m.channelId)}`, icon: MessageSquare })),
  ].slice(0, 12)
  return <div className="border-t pt-3"><div className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Workspace results</div>
    {data.loading ? <p className="px-2 text-sm text-muted-foreground">Searching workspace…</p> : data.error ? <p role="alert" className="px-2 text-sm text-destructive">{data.error}</p> : !results.length ? <p className="px-2 text-sm text-muted-foreground">No matching items.</p> :
      results.map(({ id, title, kind, path, icon: Icon }) => <button key={kind + id} onClick={() => onSelect(path)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-accent"><Icon size={16} className="shrink-0 text-primary"/><span className="flex-1 truncate text-sm">{title}</span><small className="text-muted-foreground">{kind}</small></button>)}
  </div>
}
