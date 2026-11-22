import { createFileRoute } from '@tanstack/react-router';
import { AnalyticsPage } from '@/components/footbiz/analytics';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/analytics/')({
 head: () => pageHead('Analyses', 'Performance sportive · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><AnalyticsPage/></AppShell>; }
