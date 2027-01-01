/** Export only the local preview's workspace data. This does not back up Firebase. */
export function downloadPreviewBackup() {
  const read = (key: string) => {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  }
  const backup = {
    exportedAt: new Date().toISOString(),
    workspaceItems: read('teamtrack-workspace-preview-v1'),
    chatMessages: read('teamtrack-local-chat-preview-v1'),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `teamtrack-preview-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
