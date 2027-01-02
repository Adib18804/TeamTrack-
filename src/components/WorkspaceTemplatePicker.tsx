import { workspaceTemplates } from '../lib/workspaceTemplates'

export function WorkspaceTemplatePicker({ value, seed, onChange, onSeedChange }: {
  value: string
  seed: boolean
  onChange: (id: string) => void
  onSeedChange: (seed: boolean) => void
}) {
  const selected = workspaceTemplates.find((template) => template.id === value)
  return <div className="template-picker">
    <label>
      Workspace template
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {workspaceTemplates.map((template) => <option key={template.id} value={template.id}>{template.label}</option>)}
      </select>
    </label>
    {selected && <p className="muted" style={{ fontSize: 13 }}>{selected.description}</p>}
    <label className="template-seed">
      <input type="checkbox" checked={seed} onChange={(event) => onSeedChange(event.target.checked)} />
      Add editable starter items
    </label>
  </div>
}
