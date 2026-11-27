import { createFileRoute } from '@tanstack/react-router';
import { AccountPage } from '@/components/footbiz/workspace-core';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/_authenticated/workspace/settings')({
  head: () => pageHead('Compte & sécurité', 'Profil et sécurité du compte · FOOTBIZ CAM.'),
  component: AccountPage,
});