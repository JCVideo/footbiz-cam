import { createFileRoute } from '@tanstack/react-router';
import { ClubsPage } from '@/components/footbiz/clubs';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/clubs/')({
 head: () => pageHead('Réseau de clubs', 'Annuaire des 14 clubs camerounais · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
 validateSearch:(s:Record<string,unknown>):{q?:string}=>typeof s['q']==='string'&&s['q']?{q:s['q']}:{},
});
function Page() { return <AppShell><ClubsPage/></AppShell>; }
