import { Router } from 'express'
import { isSupabaseAdminConfigured, isSupabaseAuthConfigured } from '../lib/supabaseAdmin.js'

export const healthRouter = Router()

healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'teamtracks-api',
    timestamp: new Date().toISOString(),
    configured: {
      auth: isSupabaseAuthConfigured,
      databaseAdmin: isSupabaseAdminConfigured,
    },
  })
})
