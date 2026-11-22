import { createFileRoute } from '@tanstack/react-router';
import { JerseyPage } from '@/components/footbiz/sponsorships';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/jersey-visualizer')({
 head: () => pageHead('Visualiseur de maillot', 'Simulez un emplacement de sponsor · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><JerseyPage/></AppShell>; }
