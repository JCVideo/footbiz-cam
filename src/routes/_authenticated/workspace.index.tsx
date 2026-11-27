import { createFileRoute } from '@tanstack/react-router';
import { WorkspaceDashboard } from '@/components/footbiz/workspace-core';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/_authenticated/workspace/')({
  head: () => pageHead('Espace de travail', 'Vue d’ensemble sécurisée de votre organisation · FOOTBIZ CAM.'),
  component: WorkspaceDashboard,
});