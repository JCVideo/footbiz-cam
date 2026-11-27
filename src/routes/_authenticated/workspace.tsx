import { createFileRoute } from '@tanstack/react-router';
import { WorkspaceShell } from '@/components/footbiz/workspace-shell';
import { workspaceQueryOptions } from '@/components/footbiz/workspace-context';

export const Route = createFileRoute('/_authenticated/workspace')({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  component: WorkspaceShell,
});