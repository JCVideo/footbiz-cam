import { createFileRoute } from '@tanstack/react-router';
import { ClubProfile } from '@/components/footbiz/clubs';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/clubs/$clubId/public-profile')({
 head: () => pageHead('Profil commercial', 'Profil public et commercial du club · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><ClubProfile clubId={Route.useParams().clubId}/></AppShell>; }
