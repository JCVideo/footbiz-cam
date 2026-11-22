import { createFileRoute } from '@tanstack/react-router';
import { FinancesPage } from '@/components/footbiz/finances';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/finances/expenses')({
 head: () => pageHead('Dépenses', 'Finances · Dépenses · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><FinancesPage view="expenses"/></AppShell>; }
