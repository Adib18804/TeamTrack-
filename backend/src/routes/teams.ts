import crypto from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabaseAdmin.js'
import { requireAuth, requireSuperAdmin, type AuthedRequest } from '../middleware/auth.js'

export const teamsRouter = Router()

const joinSchema = z.object({
  inviteCode: z.string().trim().min(4).max(32),
})

const decideSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})

function generateInviteCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase()
}

// POST /api/teams/join — Join a team securely by unique invite code
teamsRouter.post('/teams/join', requireAuth, async (req: AuthedRequest, res) => {
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Database admin client is not configured.' })
    return
  }

  const parsed = joinSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid inviteCode is required.' })
    return
  }

  const code = parsed.data.inviteCode.toUpperCase()
  const { data: team, error: teamError } = await supabaseAdmin
    .from('teams')
    .select('id, name, initials, color, mode, plan')
    .eq('invite_code', code)
    .maybeSingle()

  if (teamError) {
    res.status(500).json({ error: 'Failed to look up invite code.' })
    return
  }
  if (!team) {
    res.status(404).json({ error: 'Invalid or expired invite code.' })
    return
  }

  const { error: memberError } = await supabaseAdmin
    .from('team_members')
    .upsert(
      {
        team_id: team.id,
        user_id: req.user!.id,
        role: 'member',
      },
      { onConflict: 'team_id,user_id', ignoreDuplicates: true }
    )

  if (memberError) {
    res.status(500).json({ error: 'Failed to join team.' })
    return
  }

  res.json({ joined: true, team })
})

// POST /api/teams/:teamId/invite-code — Leader/Co-Leader rotates invite code
teamsRouter.post('/teams/:teamId/invite-code', requireAuth, async (req: AuthedRequest, res) => {
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Database admin client is not configured.' })
    return
  }

  const { teamId } = req.params
  const { data: membership } = await supabaseAdmin
    .from('team_members')
    .select('role')
    .eq('team_id', teamId)
    .eq('user_id', req.user!.id)
    .maybeSingle()

  if (!membership || !['leader', 'co-leader'].includes(membership.role)) {
    res.status(403).json({ error: 'Only Team Leaders or Co-Leaders can rotate invite codes.' })
    return
  }

  const newCode = generateInviteCode()
  const { error } = await supabaseAdmin
    .from('teams')
    .update({ invite_code: newCode })
    .eq('id', teamId)

  if (error) {
    res.status(500).json({ error: 'Failed to update invite code.' })
    return
  }

  res.json({ teamId, inviteCode: newCode })
})

// POST /api/teams/:teamId/approvals/:requestId/decide — Leader-only sensitive approval
teamsRouter.post('/teams/:teamId/approvals/:requestId/decide', requireAuth, async (req: AuthedRequest, res) => {
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Database admin client is not configured.' })
    return
  }

  const parsed = decideSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Status must be "approved" or "rejected".' })
    return
  }

  const { teamId, requestId } = req.params
  const { data: membership } = await supabaseAdmin
    .from('team_members')
    .select('role')
    .eq('team_id', teamId)
    .eq('user_id', req.user!.id)
    .maybeSingle()

  if (!membership || membership.role !== 'leader') {
    res.status(403).json({ error: 'Only the Team Leader can approve or reject sensitive requests.' })
    return
  }

  const { data, error } = await supabaseAdmin
    .from('approval_requests')
    .update({ status: parsed.data.status, decided_by: req.user!.id })
    .eq('id', requestId)
    .eq('team_id', teamId)
    .select('id, status, team_id')
    .maybeSingle()

  if (error) {
    res.status(500).json({ error: 'Failed to update approval request.' })
    return
  }
  if (!data) {
    res.status(404).json({ error: 'Approval request not found.' })
    return
  }

  res.json({ updated: true, request: data })
})

// GET /api/admin/overview — Metadata-only platform stats.
// ENFORCES ZERO SUPER ADMIN VISIBILITY: never queries chats, files, threads, or workspace content.
teamsRouter.get('/admin/overview', requireAuth, requireSuperAdmin, async (_req, res) => {
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Database admin client is not configured.' })
    return
  }

  const [usersCount, teamsCount, proTeamsCount] = await Promise.all([
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('teams').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('teams').select('id', { count: 'exact', head: true }).eq('plan', 'pro'),
  ])

  res.json({
    privacyGuarantee: 'zero-content-visibility',
    metrics: {
      totalUsers: usersCount.count ?? 0,
      totalTeams: teamsCount.count ?? 0,
      proTeams: proTeamsCount.count ?? 0,
      freeTeams: Math.max(0, (teamsCount.count ?? 0) - (proTeamsCount.count ?? 0)),
    },
    generatedAt: new Date().toISOString(),
  })
})
