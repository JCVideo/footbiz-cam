import { createFileRoute } from '@tanstack/react-router';
import { SponsorshipsPage } from '@/components/footbiz/sponsorships';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/sponsorships/packages')({
 head: () => pageHead('Formules', 'Formules de partenariat · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><SponsorshipsPage view="packages"/></AppShell>; }
