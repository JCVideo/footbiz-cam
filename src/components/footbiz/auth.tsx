import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { useAuth } from '@/lib/footbiz/auth';
import stadium from '@/assets/football-stadium.png.asset.json';
import { Brand } from './shell';
import { Field } from './ui';

type Mode = 'signin' | 'signup' | 'forgot';

export function AuthPage({ redirectTo = '/workspace' }: { redirectTo?: string }) {
  const { ready, session } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('signin');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!ready || !session) return;
    const stored = sessionStorage.getItem('footbiz-auth-redirect');
    sessionStorage.removeItem('footbiz-auth-redirect');
    const destination = stored?.startsWith('/') && !stored.startsWith('//') ? stored : redirectTo;
    void navigate({ to: destination, replace: true });
  }, [ready, session, navigate, redirectTo]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setMessage('Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé.');
      } else if (mode === 'signup') {
        const displayName = String(form.get('displayName') ?? '').trim();
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: `${window.location.origin}/auth` } });
        if (error) throw error;
        if (!data.session) setMessage('Votre compte est créé. Consultez votre e-mail pour confirmer l’adresse avant de vous connecter.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La connexion a échoué.');
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: 'google') {
    setBusy(true);
    sessionStorage.setItem('footbiz-auth-redirect', redirectTo);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) throw result.error;
      if (result.redirected) return;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La connexion Google a échoué. Réessayez.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="login-page"><section className="login-visual"><img src={stadium.url} alt="Illustration d’un terrain de football au Cameroun, sans affiliation officielle"/><Brand/><div className="login-statement"><span className="eyebrow">GÉRER. MONÉTISER. DÉVELOPPER.</span><h1>Votre organisation.<br/>Votre espace sécurisé.</h1><p>Connecting Football. Building Opportunities.<br/>Chaque accès est contrôlé par votre compte et vos appartenances.</p><small>Visuel illustratif généré · aucune affiliation officielle</small></div></section><section className="login-form-area"><span className="eyebrow mb-3">FOOTBIZ CAM</span><h2>{mode === 'signup' ? 'Créez votre compte.' : mode === 'forgot' ? 'Retrouvez votre accès.' : 'Heureux de vous revoir.'}</h2><p>{mode === 'signup' ? 'Votre profil vous permettra ensuite de créer ou rejoindre une organisation.' : mode === 'forgot' ? 'Nous vous enverrons un lien sécurisé pour choisir un nouveau mot de passe.' : 'Accédez à votre espace de travail réel, distinct de la démonstration locale.'}</p>{message ? <div className="help-banner"><ShieldCheck size={18}/><p>{message}</p><Button variant="link" onClick={() => { setMode('signin'); setMessage(''); }}>Retour à la connexion</Button></div> : <form onSubmit={submit}>{mode === 'signup' && <Field label="Nom affiché"><input name="displayName" autoComplete="name" minLength={2} maxLength={100} required placeholder="Votre nom"/></Field>}<Field label="Adresse e-mail"><input type="email" name="email" autoComplete="email" required placeholder="vous@exemple.cm"/></Field>{mode !== 'forgot' && <Field label="Mot de passe"><div className="password-field"><input type={show ? 'text' : 'password'} name="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required placeholder="8 caractères minimum"/><Button type="button" variant="ghost" size="icon" aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShow(!show)}>{show ? <EyeOff/> : <Eye/>}</Button></div></Field>}{mode === 'signin' && <div className="row justify-end mb-5"><Button type="button" variant="link" className="text-[11px] p-0" onClick={() => setMode('forgot')}>Mot de passe oublié ?</Button></div>}<Button className="full-width h-11" type="submit" disabled={busy}>{mode === 'signup' ? 'Créer mon compte' : mode === 'forgot' ? 'Envoyer le lien' : 'Se connecter'}<ArrowRight/></Button></form>}{!message && mode !== 'forgot' && <><div className="login-divider">OU CONTINUER AVEC</div><Button className="google-signin full-width" variant="outline" disabled={busy} onClick={() => void social('google')}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continuer avec Google</Button></>}<div className="login-note">{mode === 'signup' ? <>Vous avez déjà un compte ? <Button variant="link" onClick={() => setMode('signin')}>Se connecter</Button></> : <>Pas encore de compte ? <Button variant="link" onClick={() => setMode('signup')}>Créer un compte</Button></>}<br/><Link to="/clubs">Explorer les profils publics</Link> · <Link to="/login">Ouvrir la démo locale</Link></div></section></div>;
}

export function ResetPasswordPage() {
  const { ready } = useAuth();
  const navigate = useNavigate();
  const [valid, setValid] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const parameters = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    setValid(parameters.get('type') === 'recovery');
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    const confirmation = String(form.get('confirmation') ?? '');
    if (password !== confirmation) { toast.error('Les deux mots de passe ne correspondent pas.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Votre mot de passe a été modifié.');
    await navigate({ to: '/workspace', replace: true });
  }
  if (!ready) return <p className="empty">Vérification du lien…</p>;
  return <main className="reset-page"><Brand/><section className="panel"><div className="panel-body"><h1>Nouveau mot de passe</h1>{valid ? <form onSubmit={submit}><p className="muted my-5">Choisissez au moins 8 caractères. Ce lien de récupération donne accès à votre compte : ne le partagez pas.</p><Field label="Nouveau mot de passe"><input type="password" name="password" autoComplete="new-password" minLength={8} required/></Field><Field label="Confirmer le mot de passe"><input type="password" name="confirmation" autoComplete="new-password" minLength={8} required/></Field><Button type="submit" disabled={busy}>Enregistrer le nouveau mot de passe</Button></form> : <><p className="muted my-5">Ce lien est incomplet, expiré ou ne correspond pas à une récupération de mot de passe.</p><Button asChild><Link to="/auth">Demander un nouveau lien</Link></Button></>}</div></section></main>;
}
