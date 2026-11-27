import { createFileRoute } from '@tanstack/react-router';
import { PlayersWorkspacePage } from '@/components/footbiz/workspace-sporting';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/_authenticated/workspace/players')({
  head: () => pageHead('Effectif & joueurs', 'Gestion de l’effectif du club · FOOTBIZ CAM.'),
  component: PlayersWorkspacePage,
});