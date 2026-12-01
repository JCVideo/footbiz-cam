import { createFileRoute } from '@tanstack/react-router';
import { LandingPage } from '@/components/footbiz/public';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/')({
  head: () => pageHead('Accueil', 'FOOTBIZ CAM — infrastructure business du football camerounais. Connecting Football. Building Opportunities.'),
  component: LandingPage,
});
