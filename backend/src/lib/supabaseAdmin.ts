import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL?.trim() ?? ''
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim() ?? ''
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? ''

export const isSupabaseAdminConfigured = Boolean(
  supabaseUrl &&
    supabaseServiceRoleKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project-ref')
)

export const isSupabaseAuthConfigured = Boolean(
  supabaseUrl &&
    (supabaseAnonKey || supabaseServiceRoleKey) &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project-ref')
)

export const supabaseAdmin: SupabaseClient | null = isSupabaseAdminConfigured
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null

export const supabaseAuthClient: SupabaseClient | null = isSupabaseAuthConfigured
  ? createClient(supabaseUrl, supabaseAnonKey || supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null
