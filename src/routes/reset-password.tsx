import { createFileRoute } from '@tanstack/react-router';
import { ResetPasswordPage } from '@/components/footbiz/auth';
import { pageHead } from '@/lib/footbiz/meta';

export const Route = createFileRoute('/reset-password')({
  head: () => pageHead('Réinitialiser le mot de passe', 'Choisissez un nouveau mot de passe pour votre compte FOOTBIZ CAM.'),
  component: ResetPasswordPage,
});