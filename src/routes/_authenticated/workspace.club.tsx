import { createFileRoute } from '@tanstack/react-router';
import { OrganizationPage } from '@/components/footbiz/workspace-core';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/_authenticated/workspace/club')({
  head: () => pageHead('Organisation', 'Profil, publication et membres · FOOTBIZ CAM.'),
  component: OrganizationPage,
});