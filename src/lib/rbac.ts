export type TeamRole = 'leader' | 'co-leader' | 'member'
export type GlobalRole = 'super_admin' | 'user'

export type Permission =
  | 'view_workspace'
  | 'create_item'
  | 'toggle_item'
  | 'edit_item'
  | 'delete_item'
  | 'pin_message'
  | 'create_poll'
  | 'manage_channels'
  | 'manage_members'
  | 'approve_requests'
  | 'delete_team'
  | 'access_admin'

export interface RoleMeta {
  label: string
  shortLabel: string
  description: string
  badgeClass: string
}

export const ROLE_META: Record<TeamRole | GlobalRole, RoleMeta> = {
  super_admin: {
    label: 'System Owner',
    shortLabel: 'Owner',
    description: 'Platform-wide governance, audit, and team oversight',
    badgeClass: 'role-badge-owner',
  },
  leader: {
    label: 'Team Leader',
    shortLabel: 'Leader',
    description: 'Full team control, member management, and sensitive approvals',
    badgeClass: 'role-badge-leader',
  },
  'co-leader': {
    label: 'Co-Leader',
    shortLabel: 'Co-Leader',
    description: 'Manages projects, tasks, channels; requests approval for sensitive actions',
    badgeClass: 'role-badge-coleader',
  },
  member: {
    label: 'Member',
    shortLabel: 'Member',
    description: 'Collaborates on tasks, research, learning, and discussions',
    badgeClass: 'role-badge-member',
  },
  user: {
    label: 'Standard User',
    shortLabel: 'User',
    description: 'Standard platform account',
    badgeClass: 'role-badge-member',
  },
}

const ROLE_PERMISSIONS: Record<TeamRole, Set<Permission>> = {
  leader: new Set<Permission>([
    'view_workspace',
    'create_item',
    'toggle_item',
    'edit_item',
    'delete_item',
    'pin_message',
    'create_poll',
    'manage_channels',
    'manage_members',
    'approve_requests',
    'delete_team',
  ]),
  'co-leader': new Set<Permission>([
    'view_workspace',
    'create_item',
    'toggle_item',
    'edit_item',
    'pin_message',
    'create_poll',
    'manage_channels',
  ]),
  member: new Set<Permission>([
    'view_workspace',
    'create_item',
    'toggle_item',
    'create_poll',
  ]),
}

export function hasPermission(
  teamRole: TeamRole,
  permission: Permission,
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) return true
  if (permission === 'access_admin') return false
  return ROLE_PERMISSIONS[teamRole]?.has(permission) ?? false
}

export function canRequestApproval(teamRole: TeamRole): boolean {
  return teamRole === 'co-leader'
}
