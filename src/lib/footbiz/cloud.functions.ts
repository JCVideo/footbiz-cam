import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { initialClubs } from './data';
import { permissionsForRoles, type ClubSnapshot, type MemberRole, type PublicClub, type Workspace } from './cloud.types';

const uuid = z.string().uuid();
const organizationInput = z.object({
  organizationId: uuid,
  name: z.string().trim().min(2).max(120),
  alias: z.string().trim().max(120),
  city: z.string().trim().max(100),
  region: z.string().trim().max(100),
  description: z.string().trim().max(2000),
  founded: z.string().trim().max(20),
  stadium: z.string().trim().max(160),
  contactEmail: z.union([z.literal(''), z.string().trim().email().max(200)]),
  isPublished: z.boolean(),
});

function publicClient() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Le service de données est indisponible.');
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export const listPublicClubs = createServerFn({ method: 'GET' }).handler(async (): Promise<PublicClub[]> => {
  const { data, error } = await publicClient().from('public_club_profiles').select('*').order('name');
  if (error) throw new Error("L’annuaire public est momentanément indisponible.");
  return data;
});

export const getPublicClub = createServerFn({ method: 'GET' })
  .inputValidator((input: { clubId: string }) => z.object({ clubId: z.string().trim().min(1).max(100) }).parse(input))
  .handler(async ({ data }) => {
    const client = publicClient();
    const legacyClub = initialClubs.find((club) => club.id === data.clubId);
    const isUuid = uuid.safeParse(data.clubId).success;
    if (!legacyClub && !isUuid) return null;
    let query = client.from('public_club_profiles').select('*');
    query = isUuid ? query.eq('id', data.clubId) : query.eq('name', legacyClub?.name ?? '');
    const { data: club, error } = await query.maybeSingle();
    if (error) throw new Error('Le profil public est momentanément indisponible.');
    if (!club?.id) return null;
    const clubId = club.id;
    const [opportunities, products, news] = await Promise.all([
      client.from('sponsorship_opportunities').select('id,title,category,description,budget_note,has_jersey_preview').eq('organization_id', clubId).eq('is_published', true),
      client.from('products').select('id,name,description,category,price,currency,stock').eq('organization_id', clubId).eq('is_published', true),
      client.from('news_posts').select('id,title,body,published_at').eq('organization_id', clubId).eq('is_published', true).order('published_at', { ascending: false }),
    ]);
    return { club, opportunities: opportunities.data ?? [], products: products.data ?? [], news: news.data ?? [] };
  });

export const getWorkspace = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Workspace> => {
    const { supabase, userId } = context;
    const [profileResult, memberResult, organizationResult, platformResult] = await Promise.all([
      supabase.from('profiles').select('id,display_name').eq('id', userId).maybeSingle(),
      supabase.from('organization_members').select('id,organization_id,role').eq('user_id', userId).eq('status', 'active'),
      supabase.from('organizations').select('id,type,name,city,region,verification_status'),
      supabase.from('user_roles').select('role').eq('user_id', userId),
    ]);
    if (profileResult.error || memberResult.error || organizationResult.error || platformResult.error) throw new Error('Votre espace ne peut pas être chargé.');
    const organizations = new Map((organizationResult.data ?? []).map((organization) => [organization.id, organization]));
    return {
      profile: { id: userId, displayName: profileResult.data?.display_name ?? '' },
      memberships: (memberResult.data ?? []).flatMap((member) => {
        const organization = organizations.get(member.organization_id);
        return organization ? [{ id: member.id, organizationId: member.organization_id, role: member.role, organization: { id: organization.id, type: organization.type, name: organization.name, city: organization.city, region: organization.region, verificationStatus: organization.verification_status } }] : [];
      }),
      platformRoles: (platformResult.data ?? []).map((row) => row.role),
    };
  });

export const getClubSnapshot = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { organizationId: string }) => z.object({ organizationId: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<ClubSnapshot> => {
    const { supabase, userId } = context;
    const { data: membershipRows, error: membershipError } = await supabase.from('organization_members').select('role').eq('organization_id', data.organizationId).eq('user_id', userId).eq('status', 'active');
    if (membershipError || !membershipRows.length) throw new Error('Accès refusé à cette organisation.');
    const roles = membershipRows.map((row) => row.role);
    const permissions = permissionsForRoles(roles);
    const { data: organization, error: organizationError } = await supabase.from('organizations').select('id,type,name,alias,city,region,description,founded,stadium,contact_email,is_published,verification_status').eq('id', data.organizationId).single();
    if (organizationError || !organization) throw new Error('Organisation introuvable.');
    const canFinance = permissions.includes('finance.view');
    const canPlayers = permissions.includes('players.view');
    const canMembers = permissions.includes('members.manage');
    const canBonuses = canFinance || permissions.includes('bonuses.propose');
    const [players, matches, transactions, bonuses, members] = await Promise.all([
      canPlayers ? supabase.from('players').select('*').eq('organization_id', data.organizationId).order('shirt_number') : Promise.resolve({ data: [], error: null }),
      supabase.from('matches').select('*').eq('organization_id', data.organizationId).order('match_date', { ascending: false }),
      canFinance ? supabase.from('financial_transactions').select('*').eq('organization_id', data.organizationId).order('tx_date', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      canBonuses ? supabase.from('bonus_proposals').select('*').eq('organization_id', data.organizationId).order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      canMembers ? supabase.from('organization_members').select('id,user_id,role,status').eq('organization_id', data.organizationId) : Promise.resolve({ data: [], error: null }),
    ]);
    if (players.error || matches.error || transactions.error || bonuses.error || members.error) throw new Error('Les données du club ne peuvent pas être chargées.');
    return {
      organization: { id: organization.id, type: organization.type, name: organization.name, alias: organization.alias, city: organization.city, region: organization.region, description: organization.description, founded: organization.founded, stadium: organization.stadium, contactEmail: organization.contact_email, isPublished: organization.is_published, verificationStatus: organization.verification_status },
      roles,
      permissions,
      members: members.data.map((member) => ({ id: member.id, userId: member.user_id, role: member.role, status: member.status })),
      players: players.data,
      matches: matches.data,
      transactions: transactions.data,
      bonuses: bonuses.data,
    };
  });

export const createOrganization = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { name: string; city: string; region: string; description: string; role: MemberRole }) => z.object({ name: z.string().trim().min(2).max(120), city: z.string().trim().max(100), region: z.string().trim().max(100), description: z.string().trim().max(2000), role: z.enum(['club_manager', 'president']) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc('create_organization', { _type: 'club', _name: data.name, _city: data.city, _region: data.region, _description: data.description, _role: data.role });
    if (error || !id) throw new Error(error?.message ?? "L’organisation n’a pas pu être créée.");
    return { id };
  });

export const updateOrganization = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => organizationInput.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('organizations').update({ name: data.name, alias: data.alias, city: data.city, region: data.region, description: data.description, founded: data.founded, stadium: data.stadium, contact_email: data.contactEmail, is_published: data.isPublished }).eq('id', data.organizationId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const savePlayer = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuid.optional(), organizationId: uuid, fullName: z.string().trim().min(2).max(100), position: z.string().trim().min(2).max(60), shirtNumber: z.number().int().min(1).max(99), status: z.enum(['Disponible', 'Blessé', 'Suspendu']), isPublic: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const payload = { organization_id: data.organizationId, full_name: data.fullName, position: data.position, shirt_number: data.shirtNumber, status: data.status, is_public: data.isPublic };
    const result = data.id ? await context.supabase.from('players').update(payload).eq('id', data.id).eq('organization_id', data.organizationId).select('id') : await context.supabase.from('players').insert(payload).select('id');
    if (result.error || !result.data.length) throw new Error(result.error?.message ?? 'Joueur introuvable ou accès refusé.');
    return { id: result.data[0]?.id };
  });

export const createMatch = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ organizationId: uuid, opponent: z.string().trim().min(2).max(100), matchDate: z.string().date(), competition: z.string().trim().max(120), isHome: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: match, error } = await context.supabase.from('matches').insert({ organization_id: data.organizationId, opponent: data.opponent, match_date: data.matchDate, competition: data.competition, is_home: data.isHome }).select('id').single();
    if (error) throw new Error(error.message);
    return { id: match.id };
  });

export const recordMatchResult = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ matchId: uuid, goalsFor: z.number().int().min(0).max(99), goalsAgainst: z.number().int().min(0).max(99) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('record_match_result', { _match: data.matchId, _for: data.goalsFor, _against: data.goalsAgainst });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createTransaction = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ organizationId: uuid, type: z.enum(['income', 'expense']), amount: z.number().int().positive().max(1_000_000_000_000), category: z.string().trim().min(2).max(80), description: z.string().trim().min(2).max(300), txDate: z.string().date() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: transaction, error } = await context.supabase.from('financial_transactions').insert({ organization_id: data.organizationId, type: data.type, amount: data.amount, category: data.category, description: data.description, tx_date: data.txDate, status: 'submitted' }).select('id,status').single();
    if (error) throw new Error(error.message);
    return transaction;
  });

export const transitionTransaction = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ transactionId: uuid, action: z.enum(['submit', 'approve', 'reject', 'pay', 'cancel']) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: status, error } = await context.supabase.rpc('transition_transaction', { _tx: data.transactionId, _action: data.action });
    if (error) throw new Error(error.message);
    return { status };
  });

export const proposeBonus = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ matchId: uuid, playerIds: z.array(uuid).min(1).max(100), amount: z.number().int().positive().max(100_000_000), note: z.string().trim().max(500) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc('propose_bonus', { _match: data.matchId, _players: data.playerIds, _amount: data.amount, _note: data.note });
    if (error || !id) throw new Error(error?.message ?? 'La prime n’a pas pu être créée.');
    return { id };
  });

export const transitionBonus = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ bonusId: uuid, action: z.enum(['review', 'approve', 'reject', 'pay']) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: status, error } = await context.supabase.rpc('transition_bonus', { _bonus: data.bonusId, _action: data.action });
    if (error) throw new Error(error.message);
    return { status };
  });

export const addOrganizationMember = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ organizationId: uuid, email: z.string().trim().email().max(200), role: z.enum(['club_manager', 'financial_officer', 'sporting_manager', 'president']) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc('add_member_by_email', { _org: data.organizationId, _email: data.email, _role: data.role });
    if (error || !id) throw new Error(error?.message ?? 'Le membre n’a pas pu être ajouté.');
    return { id };
  });

export const submitVerification = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ organizationId: uuid, message: z.string().trim().max(2000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc('submit_verification', { _org: data.organizationId, _message: data.message });
    if (error || !id) throw new Error(error?.message ?? 'La demande n’a pas pu être envoyée.');
    return { id };
  });

export const updateDisplayName = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ displayName: z.string().trim().min(2).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('profiles').update({ display_name: data.displayName }).eq('id', context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
