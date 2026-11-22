import { createFileRoute } from '@tanstack/react-router';
import { AnalyticsPage } from '@/components/footbiz/analytics';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/analytics/commercial')({
 head: () => pageHead('Analyse commerciale', 'Analyse commerciale · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><AnalyticsPage view="commercial"/></AppShell>; }
