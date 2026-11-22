import { createFileRoute } from '@tanstack/react-router';
import { NotificationsPage } from '@/components/footbiz/ecosystem';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/notifications')({
 head: () => pageHead('Notifications', 'Centre de notifications · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><NotificationsPage/></AppShell>; }
