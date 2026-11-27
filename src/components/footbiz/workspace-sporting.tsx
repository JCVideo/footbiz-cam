import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Check, Pencil, Plus, ShieldCheck, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { createMatch, proposeBonus, recordMatchResult, savePlayer, transitionBonus } from '@/lib/footbiz/cloud.functions';
import { bonusStatusLabels, can, type BonusProposal, type Match, type Player } from '@/lib/footbiz/cloud.types';
import { money } from '@/lib/footbiz/data';
import { Badge, DataTable, Empty, Field, Modal, PageTitle } from './ui';
import { useWorkspace } from './workspace-context';
import { Onboarding, WorkspaceLoading } from './workspace-core';

export function PlayersWorkspacePage() {
  const { active, snapshot, loading, refresh } = useWorkspace();
  const save = useServerFn(savePlayer);
  const [editing, setEditing] = useState<Player | 'new' | null>(null);
  if (!active) return <Onboarding/>;
  if (loading) return <WorkspaceLoading/>;
  if (!snapshot) return <Empty title="Effectif indisponible" description="Cette organisation ne peut pas être chargée."/>;
  const current = snapshot;
  if (!can(current.permissions, 'players.view')) return <Empty title="Effectif privé" description="Votre rôle ne permet pas de consulter cet effectif."/>;
  const player = editing === 'new' ? null : editing;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await save({ data: { ...(player ? { id: player.id } : {}), organizationId: current.organization.id, fullName: String(form.get('fullName')), position: String(form.get('position')), shirtNumber: Number(form.get('shirtNumber')), status: form.get('status') as 'Disponible' | 'Blessé' | 'Suspendu', isPublic: form.has('isPublic') } });
      setEditing(null);
      await refresh();
      toast.success('Joueur enregistré.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
  }
  return <><PageTitle eyebrow="GESTION SPORTIVE" title="Effectif & joueurs" description="Les joueurs restent privés sauf publication explicite de leur fiche." action={can(snapshot.permissions, 'players.manage') ? <Button onClick={() => setEditing('new')}><Plus/>Ajouter un joueur</Button> : undefined}/><section className="panel"><DataTable headers={['N°', 'Joueur', 'Poste', 'Statut', 'Profil public', '']} rows={snapshot.players.map((item) => [item.shirt_number ?? '—', item.full_name, item.position, <Badge tone={item.status === 'Disponible' ? 'green' : 'gold'}>{item.status}</Badge>, item.is_public ? 'Oui' : 'Non', can(snapshot.permissions, 'players.manage') ? <Button variant="ghost" size="icon" aria-label={`Modifier ${item.full_name}`} onClick={() => setEditing(item)}><Pencil/></Button> : null])}/></section>{editing && <Modal title={player ? 'Modifier le joueur' : 'Ajouter un joueur'} onClose={() => setEditing(null)}><form onSubmit={submit}><Field label="Nom complet"><input name="fullName" defaultValue={player?.full_name} minLength={2} maxLength={100} required/></Field><div className="form-grid"><Field label="Numéro"><input name="shirtNumber" type="number" min="1" max="99" defaultValue={player?.shirt_number ?? snapshot.players.length + 1} required/></Field><Field label="Poste"><select name="position" defaultValue={player?.position ?? 'Milieu'}>{['Gardien', 'Défenseur', 'Milieu', 'Attaquant'].map((position) => <option key={position}>{position}</option>)}</select></Field></div><Field label="Statut"><select name="status" defaultValue={player?.status ?? 'Disponible'}>{['Disponible', 'Blessé', 'Suspendu'].map((status) => <option key={status}>{status}</option>)}</select></Field><label className="row mb-5"><input name="isPublic" type="checkbox" defaultChecked={player?.is_public ?? false}/>Rendre cette fiche visible sur le profil public</label><Button type="submit"><Check/>Enregistrer</Button></form></Modal>}</>;
}

export function BonusesWorkspacePage() {
  const { active, snapshot, loading, refresh } = useWorkspace();
  const addMatch = useServerFn(createMatch);
  const recordResult = useServerFn(recordMatchResult);
  const propose = useServerFn(proposeBonus);
  const transition = useServerFn(transitionBonus);
  const [matchOpen, setMatchOpen] = useState(false);
  const [bonusOpen, setBonusOpen] = useState(false);
  const [scoreMatch, setScoreMatch] = useState<Match | null>(null);
  const [busyId, setBusyId] = useState('');
  if (!active) return <Onboarding/>;
  if (loading) return <WorkspaceLoading/>;
  if (!snapshot) return <Empty title="Primes indisponibles" description="Cette organisation ne peut pas être chargée."/>;
  const current = snapshot;
  const playedMatches = current.matches.filter((match) => match.status === 'played');
  async function action(bonus: BonusProposal, name: 'review' | 'approve' | 'reject' | 'pay') {
    setBusyId(bonus.id);
    try { await transition({ data: { bonusId: bonus.id, action: name } }); await refresh(); toast.success(name === 'pay' ? 'Paiement enregistré et dépense créée.' : 'Workflow de prime mis à jour.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Action refusée.'); } finally { setBusyId(''); }
  }
  function bonusActions(bonus: BonusProposal) {
    if (bonus.status === 'proposed' && can(current.permissions, 'bonuses.review')) return <Button size="sm" disabled={busyId === bonus.id} onClick={() => void action(bonus, 'review')}>Vérifier</Button>;
    if (bonus.status === 'reviewed' && can(current.permissions, 'finance.approve')) return <div className="row"><Button size="sm" disabled={busyId === bonus.id} onClick={() => void action(bonus, 'approve')}>Approuver</Button><Button size="sm" variant="outline" disabled={busyId === bonus.id} onClick={() => void action(bonus, 'reject')}>Refuser</Button></div>;
    if (bonus.status === 'approved' && can(current.permissions, 'finance.record_payment')) return <Button size="sm" disabled={busyId === bonus.id} onClick={() => void action(bonus, 'pay')}>Enregistrer le paiement</Button>;
    return null;
  }
  return <><PageTitle eyebrow="WORKFLOW SPORT → FINANCE" title="Primes de match" description="Proposition sportive, vérification financière, approbation du président, puis paiement." action={<div className="row">{can(snapshot.permissions, 'sporting.manage') && <Button variant="outline" onClick={() => setMatchOpen(true)}><Plus/>Match</Button>}{can(snapshot.permissions, 'bonuses.propose') && <Button onClick={() => setBonusOpen(true)} disabled={!playedMatches.length}><Plus/>Proposer une prime</Button>}</div>}/><div className="workflow-steps">{['1. Proposée', '2. Vérifiée', '3. Approuvée', '4. Payée'].map((step) => <Badge key={step} tone="blue">{step}</Badge>)}</div><section className="panel mb-6"><div className="panel-heading"><div><h2>Matchs & résultats</h2><p>Un résultat doit être validé avant toute proposition de prime.</p></div></div><DataTable headers={['Date', 'Adversaire', 'Compétition', 'Résultat', 'Action']} rows={snapshot.matches.map((match) => [match.match_date, match.opponent, match.competition || '—', match.status === 'played' ? `${match.goals_for} – ${match.goals_against}` : match.status, match.status === 'scheduled' && can(snapshot.permissions, 'sporting.manage') ? <Button size="sm" variant="outline" onClick={() => setScoreMatch(match)}>Valider le résultat</Button> : null])}/></section><section className="panel"><div className="panel-heading"><h2>Demandes de primes</h2><Trophy/></div><DataTable headers={['Match', 'Joueurs', 'Prime / joueur', 'Total', 'Statut', 'Action']} rows={snapshot.bonuses.map((bonus) => { const match = snapshot.matches.find((item) => item.id === bonus.match_id); return [`${match?.opponent ?? 'Match'} · ${match?.match_date ?? ''}`, bonus.player_ids.length, money(Number(bonus.amount_per_player)), money(Number(bonus.total)), <Badge tone={bonus.status === 'paid' ? 'green' : 'gold'}>{bonusStatusLabels[bonus.status]}</Badge>, bonusActions(bonus)]; })}/></section><div className="source-note">Le paiement d’une prime approuvée crée automatiquement une dépense payée, avec le responsable et la date. Les étapes déjà terminées ne sont pas réécrites.</div>{matchOpen && <Modal title="Ajouter un match" onClose={() => setMatchOpen(false)}><form onSubmit={async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { await addMatch({ data: { organizationId: snapshot.organization.id, opponent: String(form.get('opponent')), matchDate: String(form.get('matchDate')), competition: String(form.get('competition')), isHome: form.get('isHome') === 'home' } }); setMatchOpen(false); await refresh(); toast.success('Match ajouté.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Création impossible.'); } }}><Field label="Adversaire"><input name="opponent" minLength={2} maxLength={100} required/></Field><div className="form-grid"><Field label="Date"><input name="matchDate" type="date" required/></Field><Field label="Lieu"><select name="isHome"><option value="home">Domicile</option><option value="away">Extérieur</option></select></Field></div><Field label="Compétition"><input name="competition" maxLength={120} placeholder="Elite One"/></Field><Button type="submit">Ajouter le match</Button></form></Modal>}{scoreMatch && <Modal title={`Résultat contre ${scoreMatch.opponent}`} onClose={() => setScoreMatch(null)}><form onSubmit={async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); try { await recordResult({ data: { matchId: scoreMatch.id, goalsFor: Number(form.get('goalsFor')), goalsAgainst: Number(form.get('goalsAgainst')) } }); setScoreMatch(null); await refresh(); toast.success('Résultat validé et audité.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Validation impossible.'); } }}><div className="form-grid"><Field label="Buts du club"><input name="goalsFor" type="number" min="0" max="99" required/></Field><Field label="Buts adverses"><input name="goalsAgainst" type="number" min="0" max="99" required/></Field></div><Button type="submit"><ShieldCheck/>Valider le résultat</Button></form></Modal>}{bonusOpen && <Modal title="Proposer une prime" onClose={() => setBonusOpen(false)}><form onSubmit={async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const playerIds = form.getAll('playerIds').map(String); if (!playerIds.length) { toast.error('Sélectionnez au moins un joueur.'); return; } try { await propose({ data: { matchId: String(form.get('matchId')), playerIds, amount: Number(form.get('amount')), note: String(form.get('note')) } }); setBonusOpen(false); await refresh(); toast.success('Prime proposée au responsable financier.'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Proposition impossible.'); } }}><Field label="Match avec résultat validé"><select name="matchId" required>{playedMatches.map((match) => <option key={match.id} value={match.id}>{match.match_date} · {match.opponent} · {match.goals_for}–{match.goals_against}</option>)}</select></Field><Field label="Prime par joueur (FCFA)"><input name="amount" type="number" min="1" step="1" defaultValue="25000" required/></Field><Field label="Joueurs éligibles"><div className="player-checks">{snapshot.players.map((player) => <label className="row" key={player.id}><input type="checkbox" name="playerIds" value={player.id}/>{player.full_name}</label>)}</div></Field><Field label="Note"><textarea name="note" maxLength={500}/></Field><Button type="submit">Proposer la prime</Button></form></Modal>}</>;
}
