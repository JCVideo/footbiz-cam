DROP POLICY IF EXISTS "published orgs are public" ON public.organizations;
REVOKE SELECT ON public.organizations FROM anon;

CREATE OR REPLACE VIEW public.public_club_profiles
WITH (security_invoker = false) AS
SELECT id, name, alias, city, region, description, founded, stadium,
       verification_status, is_published, created_at, updated_at
FROM public.organizations
WHERE type = 'club' AND is_published = true;

GRANT SELECT ON public.public_club_profiles TO anon, authenticated;
GRANT SELECT ON public.public_club_profiles TO service_role;

DROP POLICY IF EXISTS "sporting updates matches" ON public.matches;
REVOKE UPDATE ON public.matches FROM authenticated;