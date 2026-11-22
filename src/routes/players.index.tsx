import { createFileRoute } from '@tanstack/react-router';
import { PlayersPage } from '@/components/footbiz/clubs';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/players/')({
 head: () => pageHead('Effectif', 'Effectif et joueurs du club · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><PlayersPage/></AppShell>; }
