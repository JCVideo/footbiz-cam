import type { Database } from '@/integrations/supabase/types';

export type MemberRole = Database['public']['Enums']['member_role'];
export type OrganizationType = Database['public']['Enums']['org_type'];
export type PlatformRole = Database['public']['Enums']['app_role'];
export type PublicClub = Database['public']['Views']['public_club_profiles']['Row'];
export type Player = Database['public']['Tables']['players']['Row'];
export type Match = Database['public']['Tables']['matches']['Row'];
export type FinancialTransaction = Database['public']['Tables']['financial_transactions']['Row'];
export type BonusProposal = Database['public']['Tables']['bonus_proposals']['Row'];

export type Permission =
  | 'club.update'
  | 'org.update'
  | 'members.manage'
  | 'players.view'
  | 'players.manage'
  | 'sporting.manage'
  | 'finance.view'
  | 'finance.create'
  | 'finance.approve'
  | 'finance.record_payment'
  | 'bonuses.propose'
  | 'bonuses.review';

export const roleLabels: Record<MemberRole, string> = {
  club_manager: 'Administrateur du club',
  financial_officer: 'Responsable financier',
  sporting_manager: 'Directeur sportif',
  president: 'Président du club',
  company_user: 'Sponsor / Entreprise',
  supplier_user: 'Fournisseur',
};

export const rolePermissions: Record<MemberRole, readonly Permission[]> = {
  club_manager: ['club.update', 'players.view', 'players.manage', 'finance.view', 'finance.create', 'sporting.manage', 'members.manage'],
  financial_officer: ['players.view', 'finance.view', 'finance.create', 'finance.record_payment', 'bonuses.review'],
  sporting_manager: ['players.view', 'players.manage', 'sporting.manage', 'bonuses.propose'],
  president: ['club.update', 'players.view', 'finance.view', 'finance.approve', 'members.manage'],
  company_user: ['org.update', 'members.manage'],
  supplier_user: ['org.update', 'members.manage'],
};

export type WorkspaceMembership = {
  id: string;
  organizationId: string;
  role: MemberRole;
  organization: {
    id: string;
    type: OrganizationType;
    name: string;
    city: string;
    region: string;
    verificationStatus: Database['public']['Enums']['verification_status'];
  };
};

export type Workspace = {
  profile: { id: string; displayName: string };
  memberships: WorkspaceMembership[];
  platformRoles: PlatformRole[];
};

export type ClubSnapshot = {
  organization: {
    id: string;
    type: OrganizationType;
    name: string;
    alias: string;
    city: string;
    region: string;
    description: string;
    founded: string;
    stadium: string;
    contactEmail: string;
    isPublished: boolean;
    verificationStatus: Database['public']['Enums']['verification_status'];
  };
  roles: MemberRole[];
  permissions: Permission[];
  members: { id: string; userId: string; role: MemberRole; status: 'active' | 'suspended' }[];
  players: Player[];
  matches: Match[];
  transactions: FinancialTransaction[];
  bonuses: BonusProposal[];
};

export function permissionsForRoles(roles: MemberRole[]): Permission[] {
  return [...new Set(roles.flatMap((role) => rolePermissions[role]))];
}

export function can(permissions: readonly Permission[], permission: Permission): boolean {
  return permissions.includes(permission);
}

export const transactionStatusLabels: Record<FinancialTransaction['status'], string> = {
  draft: 'Brouillon',
  submitted: 'Soumise',
  approved: 'Approuvée',
  rejected: 'Refusée',
  paid: 'Payée',
  cancelled: 'Annulée',
};

export const bonusStatusLabels: Record<BonusProposal['status'], string> = {
  proposed: 'Proposée',
  reviewed: 'Vérifiée par les finances',
  approved: 'Approuvée',
  rejected: 'Refusée',
  paid: 'Payée',
};
