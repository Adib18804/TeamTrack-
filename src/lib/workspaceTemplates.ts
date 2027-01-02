import type { ItemKind, TeamMode } from './dataService'

export interface WorkspaceTemplate {
  id: string
  label: string
  description: string
  mode: TeamMode
  starters: Array<{ kind: ItemKind; title: string; detail: string }>
}

export const workspaceTemplates: WorkspaceTemplate[] = [
  { id: 'student', label: 'Student team', description: 'Course projects and shared study plans.', mode: 'student', starters: [
    { kind: 'Projects', title: 'Semester project', detail: 'Define the scope and milestones.' },
    { kind: 'Tasks', title: 'Agree on project scope', detail: 'Discuss goals with your team.' },
  ] },
  { id: 'thesis', label: 'Thesis group', description: 'Research questions, literature and milestones.', mode: 'student', starters: [
    { kind: 'Research', title: 'Thesis research question', detail: 'Describe the question and motivation.' },
    { kind: 'Tasks', title: 'Review initial literature', detail: 'Collect relevant papers and summarize findings.' },
  ] },
  { id: 'hackathon', label: 'Hackathon', description: 'Build, pitch and submission planning.', mode: 'student', starters: [
    { kind: 'Tasks', title: 'Finalize problem and solution', detail: 'Agree on the core demo.' },
    { kind: 'Tasks', title: 'Prepare submission', detail: 'Collect the repository, slides and demo.' },
  ] },
  { id: 'club', label: 'University club', description: 'Events, recruitment and club activities.', mode: 'student', starters: [
    { kind: 'Projects', title: 'Next club event', detail: 'Plan the venue, schedule and budget.' },
    { kind: 'Tasks', title: 'Prepare event announcement', detail: 'Draft the details for members.' },
  ] },
  { id: 'classroom', label: 'Classroom / faculty', description: 'Lessons, assignments and learning resources.', mode: 'student', starters: [
    { kind: 'Learning', title: 'Course learning plan', detail: 'Outline topics and learning goals.' },
    { kind: 'Tasks', title: 'Prepare first assignment', detail: 'Add instructions and a deadline.' },
  ] },
  { id: 'esports', label: 'Esports team', description: 'Practice, tournaments and match preparation.', mode: 'student', starters: [
    { kind: 'Projects', title: 'Tournament preparation', detail: 'Track the upcoming competition.' },
    { kind: 'Tasks', title: 'Schedule practice', detail: 'Agree on a practice session.' },
  ] },
  { id: 'startup', label: 'Startup operations', description: 'Product delivery and operations.', mode: 'startup', starters: [
    { kind: 'Projects', title: 'Product roadmap', detail: 'Outline the next release.' },
    { kind: 'Tasks', title: 'Define release milestones', detail: 'Agree on deliverables and owners.' },
  ] },
  { id: 'research', label: 'Professional research', description: 'Experiments and literature management.', mode: 'research', starters: [
    { kind: 'Research', title: 'Research plan', detail: 'Describe the hypothesis and methodology.' },
    { kind: 'Tasks', title: 'Collect references', detail: 'Add relevant literature to the workspace.' },
  ] },
]
