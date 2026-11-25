import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { getClubSnapshot, getWorkspace } from '@/lib/footbiz/cloud.functions';
import type { ClubSnapshot, Workspace, WorkspaceMembership } from '@/lib/footbiz/cloud.types';

export const workspaceQueryOptions = queryOptions({ queryKey: ['cloud-workspace'], queryFn: () => getWorkspace() });

type WorkspaceContextValue = {
  workspace: Workspace;
  active: WorkspaceMembership | null;
  setActiveId: (id: string) => void;
  snapshot: ClubSnapshot | undefined;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
};
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions);
  const [activeId, setActiveId] = useState('');
  const queryClient = useQueryClient();
  const active = workspace.memberships.find((membership) => membership.organizationId === activeId) ?? workspace.memberships[0] ?? null;
  useEffect(() => {
    if (active && active.organizationId !== activeId) setActiveId(active.organizationId);
  }, [active, activeId]);
  const snapshotQuery = useQuery({
    queryKey: ['club-snapshot', active?.organizationId],
    enabled: Boolean(active),
    queryFn: () => getClubSnapshot({ data: { organizationId: active!.organizationId } }),
    retry: false,
  });
  const value = useMemo<WorkspaceContextValue>(() => ({
    workspace,
    active,
    setActiveId,
    snapshot: snapshotQuery.data,
    loading: snapshotQuery.isLoading,
    error: snapshotQuery.error,
    refresh: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['cloud-workspace'] }), queryClient.invalidateQueries({ queryKey: ['club-snapshot', active?.organizationId] })]);
    },
  }), [workspace, active, snapshotQuery.data, snapshotQuery.isLoading, snapshotQuery.error, queryClient]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('WorkspaceProvider is required');
  return value;
}
