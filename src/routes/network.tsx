import { createFileRoute } from '@tanstack/react-router';
import { NetworkPage } from '@/components/footbiz/ecosystem';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/network')({
 head: () => pageHead('Réseau', 'Annonces entre clubs · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><NetworkPage/></AppShell>; }
