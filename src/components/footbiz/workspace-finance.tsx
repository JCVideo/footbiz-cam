import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { createTransaction, transitionTransaction } from '@/lib/footbiz/cloud.functions';
import { can, transactionStatusLabels, type FinancialTransaction } from '@/lib/footbiz/cloud.types';
import { money } from '@/lib/footbiz/data';
import { useAuth } from '@/lib/footbiz/auth';
import { Badge, DataTable, Empty, ExportButton, Field, Metric, Modal, PageTitle, exportCSV } from './ui';
import { useWorkspace } from './workspace-context';
import { Onboarding, WorkspaceLoading } from './workspace-core';

export function FinanceWorkspacePage() {
  const { active, snapshot, loading, refresh } = useWorkspace();
  const { user } = useAuth();
  const create = useServerFn(createTransaction);
  const transition = useServerFn(transitionTransaction);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState('');
  if (!active) return <Onboarding/>;
  if (loading) return <WorkspaceLoading/>;
  if (!snapshot) return <Empty title="Finances indisponibles" description="Cette organisation ne peut pas être chargée."/>;
  const current = snapshot;
  if (!can(current.permissions, 'finance.view')) return <Empty title="Finances privées" description="Votre rôle dans cette organisation ne permet pas de consulter les données financières."/>;
  const valid = current.transactions.filter((transaction) => !['cancelled', 'rejected'].includes(transaction.status));
  const income = valid.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const expenses = valid.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  async function run(transaction: FinancialTransaction, action: 'submit' | 'approve' | 'reject' | 'pay' | 'cancel') {
    setBusyId(transaction.id);
    try { await transition({ data: { transactionId: transaction.id, action } }); await refresh(); toast.success(`Opération ${transactionStatusLabels[transaction.status]} mise à jour.`); } catch (error) { toast.error(error instanceof Error ? error.message : 'Transition refusée.'); } finally { setBusyId(''); }
  }
  function actions(transaction: FinancialTransaction) {
    const buttons = [];
    if (transaction.status === 'submitted' && can(current.permissions, 'finance.approve')) {
      buttons.push(<Button size="sm" key="approve" disabled={busyId === transaction.id} onClick={() => void run(transaction, 'approve')}>Approuver</Button>, <Button size="sm" variant="outline" key="reject" disabled={busyId === transaction.id} onClick={() => void run(transaction, 'reject')}>Refuser</Button>);
    }
    if (transaction.status === 'approved' && can(current.permissions, 'finance.record_payment')) buttons.push(<Button size="sm" key="pay" disabled={busyId === transaction.id} onClick={() => void run(transaction, 'pay')}>Enregistrer le paiement</Button>);
    if (['draft', 'submitted', 'approved'].includes(transaction.status) && (can(current.permissions, 'finance.approve') || transaction.created_by === user?.id)) buttons.push(<Button size="sm" variant="ghost" key="cancel" disabled={busyId === transaction.id} onClick={() => void run(transaction, 'cancel')}>Annuler</Button>);
    return <div className="row wrap">{buttons}</div>;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await create({ data: { organizationId: current.organization.id, type: form.get('type') as 'income' | 'expense', amount: Number(form.get('amount')), category: String(form.get('category')), description: String(form.get('description')), txDate: String(form.get('txDate')) } });
      setAdding(false);
      await refresh();
      toast.success('Opération soumise pour approbation.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Création impossible.'); }
  }
  return <><PageTitle eyebrow="FINANCES PRIVÉES" title="Opérations du club" description="Montants en FCFA. Chaque transition est autorisée et auditée côté serveur." action={can(snapshot.permissions, 'finance.create') ? <Button onClick={() => setAdding(true)}><Plus/>Nouvelle opération</Button> : undefined}/><div className="metrics"><Metric label="Recettes" value={money(income)} note="Hors refus et annulations" icon={<ArrowDownLeft/>}/><Metric label="Dépenses" value={money(expenses)} note="Hors refus et annulations" icon={<ArrowUpRight/>}/><Metric label="Solde suivi" value={money(income - expenses)} note="Recettes moins dépenses" icon={<Wallet/>}/><Metric label="À approuver" value={String(snapshot.transactions.filter((transaction) => transaction.status === 'submitted').length)} note="Opérations soumises" icon={<Wallet/>}/></div><div className="toolbar"><Badge tone="blue">Aucune suppression financière</Badge><ExportButton onClick={() => exportCSV('footbiz-operations.csv', ['Date', 'Description', 'Catégorie', 'Type', 'Montant FCFA', 'Statut'], snapshot.transactions.map((transaction) => [transaction.tx_date, transaction.description, transaction.category, transaction.type, Number(transaction.amount), transactionStatusLabels[transaction.status]]))}/></div><section className="panel"><DataTable headers={['Date', 'Description', 'Type', 'Montant', 'Statut', 'Actions']} rows={snapshot.transactions.map((transaction) => [transaction.tx_date, <div><strong>{transaction.description}</strong><br/><span className="muted">{transaction.category}</span></div>, transaction.type === 'income' ? 'Recette' : 'Dépense', money(Number(transaction.amount)), <Badge tone={transaction.status === 'paid' ? 'green' : transaction.status === 'rejected' || transaction.status === 'cancelled' ? 'neutral' : 'gold'}>{transactionStatusLabels[transaction.status]}</Badge>, actions(transaction)])}/></section><div className="source-note">Les corrections passent par les transitions autorisées. Aucun écran ne permet de supprimer ou réécrire silencieusement une opération.</div>{adding && <Modal title="Nouvelle opération" onClose={() => setAdding(false)}><form onSubmit={submit}><div className="form-grid"><Field label="Type"><select name="type"><option value="income">Recette</option><option value="expense">Dépense</option></select></Field><Field label="Montant (FCFA)"><input name="amount" type="number" min="1" step="1" required/></Field></div><Field label="Catégorie"><input name="category" minLength={2} maxLength={80} required placeholder="Billetterie, transport…"/></Field><Field label="Description"><textarea name="description" minLength={2} maxLength={300} required/></Field><Field label="Date de l’opération"><input name="txDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required/></Field><Button type="submit">Soumettre pour approbation</Button></form></Modal>}</>;
}
