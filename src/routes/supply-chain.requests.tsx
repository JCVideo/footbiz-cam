import { createFileRoute } from '@tanstack/react-router';
import { SupplyPage } from '@/components/footbiz/ecosystem';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/supply-chain/requests')({
 head: () => pageHead('Demandes de devis', 'Demandes de devis · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><SupplyPage view="requests"/></AppShell>; }
