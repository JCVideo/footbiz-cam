import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/components/footbiz/auth';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/auth')({
  head: () => pageHead('Connexion', 'Accédez à votre espace sécurisé FOOTBIZ CAM.'),
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search['redirect'] === 'string' && search['redirect'].startsWith('/') && !search['redirect'].startsWith('//')
      ? { redirect: search['redirect'] }
      : {},
  component: AuthRoute,
});

function AuthRoute() {
  const { redirect } = Route.useSearch();
  return <AuthPage redirectTo={redirect ?? '/workspace'} />;
}