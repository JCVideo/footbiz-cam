import { createFileRoute } from '@tanstack/react-router';
import { MerchandisePage } from '@/components/footbiz/merchandise';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/merchandise/orders')({
 head: () => pageHead('Commandes', 'Commandes · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><MerchandisePage view="orders"/></AppShell>; }
