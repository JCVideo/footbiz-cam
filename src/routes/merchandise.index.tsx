import { createFileRoute } from '@tanstack/react-router';
import { MerchandisePage } from '@/components/footbiz/merchandise';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/merchandise/')({
 head: () => pageHead('Boutique', 'Boutique des clubs · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><MerchandisePage/></AppShell>; }
