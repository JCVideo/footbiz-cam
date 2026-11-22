import { createFileRoute } from '@tanstack/react-router';
import { ClubProfile } from '@/components/footbiz/clubs';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/clubs/$clubId/')({
 head: () => pageHead('Profil du club', 'Profil d’un club camerounais · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><ClubProfile clubId={Route.useParams().clubId}/></AppShell>; }
