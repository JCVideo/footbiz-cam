import { createFileRoute } from '@tanstack/react-router';
import { BonusesWorkspacePage } from '@/components/footbiz/workspace-sporting';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/_authenticated/workspace/bonuses')({
  head: () => pageHead('Primes de match', 'Workflow sportif et financier des primes · FOOTBIZ CAM.'),
  component: BonusesWorkspacePage,
});