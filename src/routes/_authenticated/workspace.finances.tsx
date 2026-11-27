import { createFileRoute } from '@tanstack/react-router';
import { FinanceWorkspacePage } from '@/components/footbiz/workspace-finance';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/_authenticated/workspace/finances')({
  head: () => pageHead('Finances privées', 'Opérations et approbations financières · FOOTBIZ CAM.'),
  component: FinanceWorkspacePage,
});