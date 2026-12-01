import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Building2, Check, Plus, ShieldCheck, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { addOrganizationMember, createOrganization, submitVerification, updateDisplayName, updateOrganization } from '@/lib/footbiz/cloud.functions';
import { can, roleLabels, type MemberRole, type Permission } from '@/lib/footbiz/cloud.types';
import { money } from '@/lib/footbiz/data';
import { useAuth } from '@/lib/footbiz/auth';
import { Badge, DataTable, Empty, Field, Metric, Modal, PageTitle } from './ui';
import { useWorkspace } from './workspace-context';

const verificationLabels: Record<string, string> = {
  verified: 'Vérifié',
  pending: 'Vérification en attente',
  unverified: 'Non vérifié',
  rejected: 'Vérification refusée',
};

const permissionLabels: Record<Permission, string> = {
  'club.update': 'Modifier le profil club',
  'org.update': 'Modifier l’organisation',
  'members.manage': 'Gérer les membres',
  'players.view': 'Consulter l’effectif',
  'players.manage': 'Gérer les joueurs',
  'sporting.manage': 'Gérer les matchs',
  'finance.view': 'Consulter les finances',
  'finance.create': 'Créer des opérations',
  'finance.approve': 'Approuver les opérations',
  'finance.record_payment': 'Enregistrer les paiements',
  'bonuses.propose': 'Proposer des primes',
  'bonuses.review': 'Vérifier les primes',
};

export function WorkspaceLoading() {
  return <p className="empty">Chargement des données autorisées…</p>;
}

export function Onboarding() {
  const create = useServerFn(createOrganization);
  const { workspace, refresh } = useWorkspace();
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await create({ data: { name: String(form.get('name')), city: String(form.get('city')), region: String(form.get('region')), description: String(form.get('description')), role: form.get('role') as 'club_manager' | 'president' } });
      await refresh();
      toast.success('Votre organisation a été créée. Elle reste non vérifiée et privée par défaut.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Création impossible.');
    } finally { setBusy(false); }
  }
  return <><PageTitle eyebrow="BIENVENUE" title={`Bonjour ${workspace.profile.displayName || ''},`} description="Créez votre premier espace de club. Vous pourrez ensuite inviter les autres responsables."/><section className="panel onboarding-panel"><div className="panel-heading"><div><h2>Créer une organisation de type club</h2><p>Le profil reste non publié tant que vous ne choisissez pas de le rendre public.</p></div><Building2/></div><form className="panel-body" onSubmit={submit}><Field label="Nom du club"><input name="name" minLength={2} maxLength={120} required placeholder="Nom de votre club"/></Field><div className="form-grid"><Field label="Ville"><input name="city" maxLength={100} placeholder="Bamenda"/></Field><Field label="Région"><input name="region" maxLength={100} placeholder="Nord-Ouest"/></Field></div><Field label="Présentation"><textarea name="description" maxLength={2000} placeholder="Présentation du club"/></Field><Field label="Votre fonction"><select name="role" defaultValue="club_manager"><option value="club_manager">Administrateur du club</option><option value="president">Président du club</option></select></Field><Button type="submit" disabled={busy}><Plus/>Créer l’espace du club</Button></form></section></>;
}

export function WorkspaceDashboard() {
  const { active, snapshot, loading, error } = useWorkspace();
  if (!active) return <Onboarding/>;
  if (loading) return <WorkspaceLoading/>;
  if (error) return <Empty title="Accès indisponible" description={error.message}/>;
  if (!snapshot) return null;
  const finance = snapshot.permissions.includes('finance.view');
  const activeTransactions = snapshot.transactions.filter((transaction) => !['rejected', 'cancelled'].includes(transaction.status));
  const income = activeTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const expenses = activeTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const verificationLabel = verificationLabels[snapshot.organization.verificationStatus] ?? snapshot.organization.verificationStatus;
  return <><PageTitle eyebrow="ESPACE DE TRAVAIL" title={snapshot.organization.name} description={`${active.organization.city || 'Cameroun'} · ${roleLabels[active.role]} · données en temps réel`} action={<Badge tone={snapshot.organization.verificationStatus === 'verified' ? 'green' : 'gold'}>{verificationLabel}</Badge>}/><div className="metrics"><Metric label="Joueurs autorisés" value={String(snapshot.players.length)} note="Effectif de cette organisation" icon={<Users/>}/><Metric label="Matchs enregistrés" value={String(snapshot.matches.length)} note={`${snapshot.matches.filter((match) => match.status === 'played').length} résultats validés`} icon={<ShieldCheck/>}/>{finance ? <><Metric label="Recettes suivies" value={money(income)} note="Hors opérations refusées ou annulées" icon={<Wallet/>}/><Metric label="Dépenses suivies" value={money(expenses)} note="Hors opérations refusées ou annulées" icon={<Wallet/>}/></> : <><Metric label="Votre rôle" value={roleLabels[active.role]} note="Permissions appliquées côté serveur" icon={<ShieldCheck/>}/><Metric label="Primes visibles" value={String(snapshot.bonuses.length)} note="Selon votre fonction" icon={<Wallet/>}/></>}</div><div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><h2>Votre espace de travail</h2><p>Les fonctions disponibles dépendent de vos rôles dans cette organisation.</p></div></div><div className="panel-body"><div className="row wrap">{snapshot.permissions.map((permission) => <Badge key={permission} tone="blue">{permissionLabels[permission]}</Badge>)}</div><div className="row wrap mt-6">{snapshot.permissions.includes('players.manage') && <Button asChild><Link to="/workspace/players">Gérer les joueurs</Link></Button>}{snapshot.permissions.includes('finance.create') && <Button asChild><Link to="/workspace/finances">Nouvelle opération</Link></Button>}</div></div></section><section className="panel"><div className="panel-heading"><h2>Publication & vérification</h2></div><div className="panel-body text-block"><p>Profil public : <strong>{snapshot.organization.isPublished ? 'publié' : 'privé'}</strong></p><p>Vérification : <strong>{verificationLabel}</strong></p><Button variant="outline" asChild><Link to="/workspace/club">Gérer l’organisation</Link></Button></div></section></div></>;
}

export function OrganizationPage() {
  const { active, snapshot, loading, refresh } = useWorkspace();
  const update = useServerFn(updateOrganization);
  const addMember = useServerFn(addOrganizationMember);
  const verify = useServerFn(submitVerification);
  const [verificationOpen, setVerificationOpen] = useState(false);
  if (!active || loading) return loading ? <WorkspaceLoading/> : <Onboarding/>;
  if (!snapshot) return <Empty title="Organisation indisponible" description="Sélectionnez une autre organisation."/>;
  const organization = snapshot.organization;
  const mayEdit = can(snapshot.permissions, 'club.update') || can(snapshot.permissions, 'org.update');
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await update({ data: { organizationId: organization.id, name: String(form.get('name')), alias: String(form.get('alias')), city: String(form.get('city')), region: String(form.get('region')), description: String(form.get('description')), founded: String(form.get('founded')), stadium: String(form.get('stadium')), contactEmail: String(form.get('contactEmail')), isPublished: form.has('isPublished') } });
      await refresh();
      toast.success('Informations enregistrées.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
  }
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await addMember({ data: { organizationId: organization.id, email: String(form.get('email')), role: form.get('role') as MemberRole } });
      formElement.reset();
      await refresh();
      toast.success('Le membre existant a été ajouté avec le rôle choisi.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Ajout impossible.'); }
  }
  return <><PageTitle eyebrow="ORGANISATION" title={organization.name} description="Identité, publication et membres. Les permissions sont vérifiées à chaque modification." action={snapshot.permissions.includes('members.manage') && organization.verificationStatus !== 'verified' ? <Button variant="outline" onClick={() => setVerificationOpen(true)}>Demander la vérification</Button> : undefined}/><div className="profile-columns"><section className="panel"><div className="panel-heading"><h2>Informations de l’organisation</h2><Badge tone={organization.isPublished ? 'green' : 'neutral'}>{organization.isPublished ? 'Public' : 'Privé'}</Badge></div><form className="panel-body" onSubmit={save}><Field label="Nom"><input name="name" defaultValue={organization.name} required disabled={!mayEdit}/></Field><div className="form-grid"><Field label="Ville"><input name="city" defaultValue={organization.city} disabled={!mayEdit}/></Field><Field label="Région"><input name="region" defaultValue={organization.region} disabled={!mayEdit}/></Field><Field label="Fondation"><input name="founded" defaultValue={organization.founded} disabled={!mayEdit}/></Field><Field label="Stade"><input name="stadium" defaultValue={organization.stadium} disabled={!mayEdit}/></Field></div><Field label="Alias"><input name="alias" defaultValue={organization.alias} disabled={!mayEdit}/></Field><Field label="Présentation"><textarea name="description" defaultValue={organization.description} disabled={!mayEdit}/></Field><Field label="E-mail de contact professionnel"><input name="contactEmail" type="email" defaultValue={organization.contactEmail} disabled={!mayEdit}/></Field>{mayEdit && <><label className="row mb-5"><input type="checkbox" name="isPublished" defaultChecked={organization.isPublished}/>Publier le profil club dans l’annuaire public</label><Button type="submit"><Check/>Enregistrer</Button></>}</form></section><section className="panel"><div className="panel-heading"><h2>Membres & rôles</h2><Users/></div><div className="panel-body">{snapshot.members.length ? <DataTable headers={['Rôle', 'Statut']} rows={snapshot.members.map((member) => [roleLabels[member.role], member.status === 'active' ? 'Actif' : 'Suspendu'])}/> : <p className="muted">La liste complète est réservée aux responsables habilités.</p>}{snapshot.permissions.includes('members.manage') && <form className="mt-6" onSubmit={invite}><h3 className="mb-4">Ajouter un compte existant</h3><Field label="E-mail du membre"><input name="email" type="email" required placeholder="membre@exemple.cm"/></Field><Field label="Rôle"><select name="role" defaultValue="sporting_manager">{(['club_manager', 'financial_officer', 'sporting_manager', 'president'] as const).map((role) => <option value={role} key={role}>{roleLabels[role]}</option>)}</select></Field><Button type="submit"><Plus/>Ajouter le membre</Button><p className="source-note">La personne doit déjà avoir confirmé son compte FOOTBIZ CAM. Les rôles ne sont jamais stockés dans le profil modifiable.</p></form>}</div></section></div>{verificationOpen && <Modal title="Demander la vérification" onClose={() => setVerificationOpen(false)}><form onSubmit={async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { await verify({ data: { organizationId: organization.id, message: String(form.get('message')) } }); setVerificationOpen(false); await refresh(); toast.success('Demande transmise au service de vérification.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Envoi impossible.'); } }}><Field label="Informations pour le vérificateur"><textarea name="message" maxLength={2000} placeholder="Informations permettant de confirmer l’identité de l’organisation"/></Field><Button type="submit">Envoyer la demande</Button></form></Modal>}</>;
}

export function AccountPage() {
  const { workspace, refresh } = useWorkspace();
  const { user } = useAuth();
  const updateName = useServerFn(updateDisplayName);
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try { await updateName({ data: { displayName: String(form.get('displayName')) } }); await refresh(); toast.success('Profil mis à jour.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Mise à jour impossible.'); }
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const password = String(form.get('password'));
    if (password !== String(form.get('confirmation'))) { toast.error('Les deux nouveaux mots de passe ne correspondent pas.'); return; }
    const { error } = await supabase.auth.updateUser({ current_password: String(form.get('currentPassword')), password });
    if (error) { toast.error(error.message); return; }
    element.reset();
    toast.success('Mot de passe modifié.');
  }
  return <><PageTitle eyebrow="COMPTE & SÉCURITÉ" title="Votre compte" description="Les préférences du compte ne modifient jamais vos rôles ou permissions."/><div className="profile-columns"><section className="panel"><div className="panel-heading"><h2>Profil</h2></div><form className="panel-body" onSubmit={saveProfile}><Field label="Nom affiché"><input name="displayName" defaultValue={workspace.profile.displayName} minLength={2} maxLength={100} required/></Field><Field label="Adresse e-mail"><input value={user?.email ?? ''} disabled/></Field><Button type="submit">Enregistrer le profil</Button></form></section><section className="panel"><div className="panel-heading"><h2>Changer le mot de passe</h2></div><form className="panel-body" onSubmit={changePassword}><Field label="Mot de passe actuel"><input type="password" name="currentPassword" autoComplete="current-password" required/></Field><Field label="Nouveau mot de passe"><input type="password" name="password" autoComplete="new-password" minLength={8} required/></Field><Field label="Confirmation"><input type="password" name="confirmation" autoComplete="new-password" minLength={8} required/></Field><Button type="submit">Modifier le mot de passe</Button></form></section></div></>;
}
