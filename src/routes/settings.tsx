import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/components/footbiz/ecosystem';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/settings')({
 head: () => pageHead('Paramètres', 'Paramètres du compte · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><SettingsPage/></AppShell>; }
