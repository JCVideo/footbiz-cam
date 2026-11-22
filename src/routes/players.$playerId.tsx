import { createFileRoute } from '@tanstack/react-router';
import { PlayersPage } from '@/components/footbiz/clubs';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/players/$playerId')({
 head: () => pageHead('Fiche joueur', 'Fiche joueur de démonstration · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><PlayersPage playerId={Route.useParams().playerId}/></AppShell>; }
