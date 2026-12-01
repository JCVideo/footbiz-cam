import { createFileRoute } from '@tanstack/react-router';
import { PublicClubsPage } from '@/components/footbiz/public';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/clubs/')({
  head: () => pageHead('Réseau de clubs', 'Annuaire public des 14 clubs camerounais · FOOTBIZ CAM.'),
  component: Page,
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s['q'] === 'string' && s['q'] ? { q: s['q'] } : {}),
});

function Page() {
  const { q } = Route.useSearch();
  return <PublicClubsPage initialQuery={q ?? ''} />;
}
