import type { NextFunction, Request, Response } from 'express'
import { supabaseAuthClient } from '../lib/supabaseAdmin.js'

export interface AuthenticatedUser {
  id: string
  email: string
}

export interface AuthedRequest extends Request {
  user?: AuthenticatedUser
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!supabaseAuthClient) {
    res.status(503).json({ error: 'Authentication service is not configured on the server.' })
    return
  }

  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' })
    return
  }

  const token = header.slice('Bearer '.length).trim()
  if (!token) {
    res.status(401).json({ error: 'Empty bearer token.' })
    return
  }

  try {
    const { data, error } = await supabaseAuthClient.auth.getUser(token)
    if (error || !data.user) {
      res.status(401).json({ error: 'Invalid or expired session token.' })
      return
    }
    req.user = {
      id: data.user.id,
      email: data.user.email ?? '',
    }
    next()
  } catch {
    res.status(401).json({ error: 'Failed to verify authentication token.' })
  }
}

export function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const email = req.user?.email.toLowerCase() ?? ''
  const allowList = (process.env.SUPER_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

  if (!email || !allowList.includes(email)) {
    res.status(403).json({ error: 'System Owner privileges required.' })
    return
  }
  next()
}
