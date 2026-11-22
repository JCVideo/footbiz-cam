import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/footbiz/dashboard';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/dashboard')({
 head: () => pageHead('Tableau de bord', 'Vue d’ensemble du club · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><Dashboard/></AppShell>; }
