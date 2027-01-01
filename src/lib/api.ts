/// <reference types="vite/client" />
import { supabase } from './supabase'

const rawApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? ''
export const API_BASE_URL = rawApiUrl.replace(/\/+$/, '')

export const isApiConfigured = Boolean(
  API_BASE_URL && API_BASE_URL.startsWith('http') && !API_BASE_URL.includes('your-render-')
)

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (!isApiConfigured) {
    throw new Error('Backend API URL is not configured.')
  }

  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }

  if (supabase) {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const res = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    throw new Error((errBody as { error?: string }).error || `Request failed (${res.status})`)
  }

  return (await res.json()) as T
}

export async function checkApiHealth(): Promise<{ status: string; service: string; timestamp: string }> {
  return apiFetch('/health', { method: 'GET' })
}
