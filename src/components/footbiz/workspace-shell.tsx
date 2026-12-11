import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, Wallet, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { roleLabels } from '@/lib/footbiz/cloud.types';
import { WorkspaceProvider, useWorkspace } from './workspace-context';
import { Brand } from './shell';
import { Badge, Crest } from './ui';

const navigation = [
  { to: '/workspace', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { to: '/workspace/club', label: 'Organisation', icon: Building2 },
  { to: '/workspace/players', label: 'Effectif & joueurs', icon: Users },
  { to: '/workspace/finances', label: 'Finances', icon: Wallet },
  { to: '/workspace/bonuses', label: 'Primes de match', icon: ShieldCheck },
] as const;

function Shell() {
  const { workspace, active, setActiveId, snapshot } = useWorkspace();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const permissions = snapshot?.permissions ?? [];
  const items = navigation.filter((item) => {
    if (!active) return item.to === '/workspace';
    if (active.organization.type !== 'club') return item.to === '/workspace' || item.to === '/workspace/club';
    if (item.to === '/workspace/players') return permissions.includes('players.view');
    if (item.to === '/workspace/finances') return permissions.includes('finance.view');
    if (item.to === '/workspace/bonuses') return permissions.includes('finance.view') || permissions.includes('bonuses.propose');
    return true;
  });
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: '/auth', replace: true });
  }
  return <WorkspaceProviderShellStyles>{open && <div className="sidebar-overlay" onClick={() => setOpen(false)}/>}<aside className={`sidebar ${open ? 'open' : ''}`}><Brand/><div className="workspace-org">{active ? <><Crest name={active.organization.name}/><select aria-label="Organisation active" value={active.organizationId} onChange={(event) => { setActiveId(event.target.value); void navigate({ to: '/workspace' }); }}>{workspace.memberships.map((membership) => <option value={membership.organizationId} key={membership.id}>{membership.organization.name} · {roleLabels[membership.role]}</option>)}</select></> : <span>Aucune organisation</span>}</div><nav><div className="nav-group-label">ESPACE SÉCURISÉ</div>{items.map((item) => <Link key={item.to} to={item.to} activeOptions={{ exact: item.to === '/workspace' }} activeProps={{ className: 'active' }} className="nav-link" onClick={() => setOpen(false)}><item.icon/>{item.label}</Link>)}<div className="nav-group-label">PUBLIC</div><Link to="/clubs" className="nav-link"><Building2/>Annuaire des clubs</Link></nav><div className="sidebar-bottom"><Link to="/workspace/settings" className={`nav-link ${pathname === '/workspace/settings' ? 'active' : ''}`}><Settings/>Compte & sécurité</Link><div className="sidebar-foot"><div className="avatar">{workspace.profile.displayName.slice(0, 2).toUpperCase() || 'FC'}</div><div><strong>{workspace.profile.displayName || 'Mon compte'}</strong><br/><small>{active ? roleLabels[active.role] : 'Compte FOOTBIZ'}</small></div><Button variant="ghost" className="visible-signout" onClick={() => void signOut()}><LogOut/>Se déconnecter</Button></div></div></aside><div className="app-body"><header className="topbar"><div className="row"><Button variant="ghost" size="icon" className="mobile-menu" aria-label="Ouvrir le menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</Button><div className="breadcrumb">FOOTBIZ CAM<strong>Espace de travail</strong></div></div><Badge tone="green"><ShieldCheck size={11}/> Session authentifiée</Badge></header><main className="page-content"><Outlet/><footer className="footer"><span>© 2026 FOOTBIZ CAM</span><span>Données réelles · accès contrôlés par organisation</span></footer></main></div></WorkspaceProviderShellStyles>;
}

function WorkspaceProviderShellStyles({ children }: { children: React.ReactNode }) {
  return <div className="workspace-shell">{children}</div>;
}

export function WorkspaceShell() {
  return <WorkspaceProvider><Shell/></WorkspaceProvider>;
}
