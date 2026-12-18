import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import WorkspaceSearchResults from './WorkspaceSearchResults'

const destinations = [
  ['Dashboard', '/dashboard'], ['My work', '/my-work'], ['Projects', '/projects'], ['Tasks', '/tasks'],
  ['Learning', '/learning'], ['Resources', '/resources'], ['Research', '/research'],
  ['Contests', '/contests'], ['Knowledge Base', '/knowledge'], ['Team Chat', '/chat'],
  ['Calendar', '/calendar'], ['Activity', '/activity'], ['Analytics', '/analytics'], ['Notifications', '/notifications'],
  ['Daily logs', '/daily-logs'], ['Members', '/members'], ['Settings', '/settings'],
]

export default function WorkspaceSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(value => !value)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  const results = destinations.filter(([label]) => label.toLowerCase().includes(query.trim().toLowerCase()))
  return <Dialog open={open} onOpenChange={value => { setOpen(value); if (!value) setQuery('') }}>
    <DialogTrigger asChild>
      <button className="workspace-search-trigger" aria-label="Search workspace navigation">
        <Search size={18}/><span>Search workspace</span><kbd>⌘ K</kbd>
      </button>
    </DialogTrigger>
    <DialogContent className="max-w-md gap-3 border p-5">
      <DialogHeader><DialogTitle>Search workspace</DialogTitle><DialogDescription>Find pages, tasks, projects and messages.</DialogDescription></DialogHeader>
      <input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search workspace…" className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"/>
      <div className="max-h-72 overflow-y-auto space-y-1">
        {results.map(([label, path]) => <button key={path} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground" onClick={() => { setOpen(false); setQuery(''); navigate(path) }}>{label}<ArrowRight size={15}/></button>)}
        {!results.length && <p className="px-3 py-4 text-muted-foreground">No matching pages.</p>}
        {open && query.trim().length >= 2 && <WorkspaceSearchResults query={query} onSelect={path => { setOpen(false); setQuery(''); navigate(path) }}/>}
      </div>
    </DialogContent>
  </Dialog>
}
