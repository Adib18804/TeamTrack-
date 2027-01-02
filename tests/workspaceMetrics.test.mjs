import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { URL } from 'node:url'
import ts from 'typescript'

const source = await readFile(new URL('../src/lib/workspaceMetrics.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText
const { weeklySummary } = await import(`data:text/javascript,${encodeURIComponent(compiled)}`)

test('weekly summary counts only items created this week up to now', () => {
  const now = new Date(2026, 11, 18, 12)
  const items = [
    { kind: 'Tasks', done: true, created: new Date(2026, 11, 14, 9).toISOString() },
    { kind: 'Projects', done: true, created: new Date(2026, 11, 17).toISOString() },
    { kind: 'Tasks', done: false, created: new Date(2026, 11, 13).toISOString() },
    { kind: 'Tasks', done: true, created: new Date(2026, 11, 19).toISOString() },
    { kind: 'Tasks', done: true, created: 'invalid' },
  ]
  assert.deepEqual(weeklySummary(items, now), { total: 2, completed: 1 })
})

test('empty workspace has zero counts', () => {
  assert.deepEqual(weeklySummary([], new Date()), { total: 0, completed: 0 })
})
