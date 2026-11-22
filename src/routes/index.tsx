import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useDemo } from '@/lib/footbiz/store';
import { pageHead } from '@/lib/footbiz/meta';
export const Route = createFileRoute('/')({ head: () => pageHead('Accueil', 'FOOTBIZ CAM — infrastructure business du football camerounais. Connecting Football. Building Opportunities.'), component: Index });
function Index() { const { ready, session } = useDemo(); const navigate = useNavigate(); useEffect(() => { if (ready) void navigate({ to: session ? '/dashboard' : '/login', replace: true }); }, [ready, session, navigate]); return <div className="empty">FOOTBIZ CAM · chargement…</div>; }
