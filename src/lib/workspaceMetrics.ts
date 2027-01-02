export function weeklySummary(items: Array<{ kind: string; done: boolean; created: string }>, now: Date) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const weekly = items.filter((item) => {
    const created = new Date(item.created).getTime()
    return created >= start.getTime() && created <= now.getTime()
  })
  return {
    total: weekly.length,
    completed: weekly.filter((item) => item.kind === 'Tasks' && item.done).length,
  }
}
