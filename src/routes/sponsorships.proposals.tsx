import { createFileRoute } from '@tanstack/react-router';
import { ProposalsPage } from '@/components/footbiz/sponsorships';
import { AppShell } from '@/components/footbiz/shell';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/sponsorships/proposals')({
 head: () => pageHead('Propositions', 'Propositions commerciales · FOOTBIZ CAM, démonstration locale.'),
 component: Page,
});
function Page() { return <AppShell><ProposalsPage/></AppShell>; }
