import { createFileRoute } from '@tanstack/react-router';
import { FinancesPage } from '@/components/footbiz/finances';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/finances/bonuses')({
 head: () => pageHead('Primes', 'Finances · Primes · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><FinancesPage view="bonuses"/></AppShell>; }
