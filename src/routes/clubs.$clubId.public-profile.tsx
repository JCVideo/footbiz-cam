import { createFileRoute } from '@tanstack/react-router';
import { PublicClubPage } from '@/components/footbiz/public';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/clubs/$clubId/public-profile')({
  head: () => pageHead('Profil public du club', 'Profil public et commercial du club · FOOTBIZ CAM.'),
  component: Page,
});

function Page() {
  return <PublicClubPage clubId={Route.useParams().clubId} />;
}
