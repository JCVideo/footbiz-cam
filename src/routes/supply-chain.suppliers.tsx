import { createFileRoute } from '@tanstack/react-router';
import { SupplyPage } from '@/components/footbiz/ecosystem';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/supply-chain/suppliers')({
 head: () => pageHead('Fournisseurs', 'Fournisseurs · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><SupplyPage view="suppliers"/></AppShell>; }
