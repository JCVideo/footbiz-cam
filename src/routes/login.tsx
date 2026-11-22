import { createFileRoute } from '@tanstack/react-router';
import { LoginPage } from '@/components/footbiz/login';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/login')({ head: () => pageHead('Connexion', 'Accédez à la démonstration FOOTBIZ CAM.'), component: LoginPage });
