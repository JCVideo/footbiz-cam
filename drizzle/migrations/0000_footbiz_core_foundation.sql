
-- ========== ENUMS ==========
CREATE TYPE public.app_role AS ENUM ('platform_admin','verification_officer');
CREATE TYPE public.org_type AS ENUM ('club','company','supplier');
CREATE TYPE public.member_role AS ENUM ('club_manager','financial_officer','sporting_manager','president','company_user','supplier_user');
CREATE TYPE public.member_status AS ENUM ('active','suspended');
CREATE TYPE public.verification_status AS ENUM ('unverified','submitted','under_review','verified','rejected');
CREATE TYPE public.tx_type AS ENUM ('income','expense');
CREATE TYPE public.tx_status AS ENUM ('draft','submitted','approved','rejected','paid','cancelled');
CREATE TYPE public.bonus_status AS ENUM ('proposed','reviewed','approved','rejected','paid');
CREATE TYPE public.proposal_status AS ENUM ('submitted','under_review','negotiation','accepted','rejected','active','completed');
CREATE TYPE public.order_status AS ENUM ('pending','confirmed','processing','shipped','completed','cancelled');

-- ========== PROFILES & PLATFORM ROLES ==========
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1), ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========== ORGANIZATIONS ==========
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.org_type NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  alias text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  founded text NOT NULL DEFAULT '',
  stadium text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT false,
  verification_status public.verification_status NOT NULL DEFAULT 'unverified',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX organizations_type_idx ON public.organizations(type);

CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.member_role NOT NULL,
  status public.member_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id, role)
);
CREATE INDEX organization_members_user_idx ON public.organization_members(user_id);

-- Membership and permission helpers (security definer avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_member(_org uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = _org AND user_id = _user AND status = 'active')
$$;

CREATE OR REPLACE FUNCTION public.role_permissions(_role public.member_role)
RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _role
    WHEN 'club_manager' THEN ARRAY['club.update','players.view','players.manage','finance.view','finance.create','sporting.manage','sponsorship.manage','news.manage','members.manage','products.manage','orders.manage']
    WHEN 'financial_officer' THEN ARRAY['players.view','finance.view','finance.create','finance.record_payment','bonuses.review']
    WHEN 'sporting_manager' THEN ARRAY['players.view','players.manage','sporting.manage','bonuses.propose']
    WHEN 'president' THEN ARRAY['club.update','players.view','finance.view','finance.approve','sponsorship.manage','members.manage','news.manage']
    WHEN 'company_user' THEN ARRAY['org.update','sponsorship.propose','members.manage']
    WHEN 'supplier_user' THEN ARRAY['org.update','products.manage','orders.manage','members.manage']
  END
$$;

CREATE OR REPLACE FUNCTION public.has_permission(_org uuid, _user uuid, _perm text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_members m
    WHERE m.organization_id = _org AND m.user_id = _user AND m.status = 'active'
      AND _perm = ANY (public.role_permissions(m.role))
  )
$$;

GRANT SELECT ON public.organizations TO anon;
GRANT SELECT, INSERT, UPDATE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "published orgs are public" ON public.organizations FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "members read own org" ON public.organizations FOR SELECT TO authenticated USING (public.is_member(id, auth.uid()));
CREATE POLICY "platform staff read orgs" ON public.organizations FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'platform_admin') OR public.has_role(auth.uid(),'verification_officer'));
CREATE POLICY "authorized members update org" ON public.organizations FOR UPDATE TO authenticated
  USING (public.has_permission(id, auth.uid(), 'club.update') OR public.has_permission(id, auth.uid(), 'org.update'))
  WITH CHECK (public.has_permission(id, auth.uid(), 'club.update') OR public.has_permission(id, auth.uid(), 'org.update'));

-- Prevent members from self-verifying
CREATE OR REPLACE FUNCTION public.protect_org_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_setting('app.trusted', true) IS DISTINCT FROM 'on' THEN
    NEW.verification_status := OLD.verification_status;
    NEW.type := OLD.type;
    NEW.created_by := OLD.created_by;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER organizations_protect BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.protect_org_columns();

GRANT SELECT ON public.organization_members TO authenticated;
GRANT ALL ON public.organization_members TO service_role;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own memberships" ON public.organization_members FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "members see team" ON public.organization_members FOR SELECT TO authenticated USING (public.is_member(organization_id, auth.uid()));
CREATE POLICY "platform admin sees memberships" ON public.organization_members FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'platform_admin'));

-- ========== AUDIT ==========
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_org_idx ON public.audit_logs(organization_id, created_at DESC);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org leaders read audit" ON public.audit_logs FOR SELECT TO authenticated
  USING (organization_id IS NOT NULL AND (public.has_permission(organization_id, auth.uid(), 'members.manage') OR public.has_permission(organization_id, auth.uid(), 'finance.view')));
CREATE POLICY "platform admin reads platform audit" ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'platform_admin') AND resource_type IN ('organization','membership','verification'));

CREATE OR REPLACE FUNCTION public.write_audit(_org uuid, _action text, _type text, _id uuid, _meta jsonb DEFAULT '{}'::jsonb)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.audit_logs(actor_id, organization_id, action, resource_type, resource_id, metadata)
  VALUES (auth.uid(), _org, _action, _type, _id, COALESCE(_meta,'{}'::jsonb))
$$;
REVOKE EXECUTE ON FUNCTION public.write_audit(uuid,text,text,uuid,jsonb) FROM PUBLIC, anon, authenticated;

-- ========== CLUB: PLAYERS & MATCHES ==========
CREATE TABLE public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  position text NOT NULL DEFAULT 'Milieu',
  shirt_number int CHECK (shirt_number BETWEEN 1 AND 99),
  status text NOT NULL DEFAULT 'Disponible',
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX players_org_idx ON public.players(organization_id);
GRANT SELECT ON public.players TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.players TO authenticated;
GRANT ALL ON public.players TO service_role;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public players of published clubs" ON public.players FOR SELECT TO anon, authenticated
  USING (is_public AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = organization_id AND o.is_published));
CREATE POLICY "members view players" ON public.players FOR SELECT TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'players.view'));
CREATE POLICY "managers insert players" ON public.players FOR INSERT TO authenticated WITH CHECK (public.has_permission(organization_id, auth.uid(), 'players.manage'));
CREATE POLICY "managers update players" ON public.players FOR UPDATE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'players.manage')) WITH CHECK (public.has_permission(organization_id, auth.uid(), 'players.manage'));
CREATE POLICY "managers delete players" ON public.players FOR DELETE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'players.manage'));

CREATE TABLE public.matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  opponent text NOT NULL CHECK (char_length(opponent) BETWEEN 2 AND 100),
  match_date date NOT NULL,
  competition text NOT NULL DEFAULT '',
  is_home boolean NOT NULL DEFAULT true,
  goals_for int CHECK (goals_for >= 0),
  goals_against int CHECK (goals_against >= 0),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','played','cancelled')),
  recorded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX matches_org_idx ON public.matches(organization_id, match_date DESC);
GRANT SELECT, INSERT, UPDATE ON public.matches TO authenticated;
GRANT ALL ON public.matches TO service_role;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members view matches" ON public.matches FOR SELECT TO authenticated USING (public.is_member(organization_id, auth.uid()));
CREATE POLICY "sporting inserts matches" ON public.matches FOR INSERT TO authenticated WITH CHECK (public.has_permission(organization_id, auth.uid(), 'sporting.manage'));
CREATE POLICY "sporting updates matches" ON public.matches FOR UPDATE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'sporting.manage')) WITH CHECK (public.has_permission(organization_id, auth.uid(), 'sporting.manage'));

-- ========== FINANCE ==========
CREATE TABLE public.financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  type public.tx_type NOT NULL,
  amount numeric(16,0) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'XAF',
  category text NOT NULL,
  description text NOT NULL CHECK (char_length(description) BETWEEN 2 AND 300),
  tx_date date NOT NULL DEFAULT current_date,
  status public.tx_status NOT NULL DEFAULT 'submitted',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  approved_by uuid, approved_at timestamptz,
  paid_by uuid, paid_at timestamptz,
  source_bonus_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX financial_transactions_org_idx ON public.financial_transactions(organization_id, tx_date DESC);
GRANT SELECT, INSERT ON public.financial_transactions TO authenticated;
GRANT ALL ON public.financial_transactions TO service_role;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "finance roles view" ON public.financial_transactions FOR SELECT TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'finance.view'));
CREATE POLICY "finance roles create" ON public.financial_transactions FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'finance.create') AND status IN ('draft','submitted') AND created_by = auth.uid() AND approved_by IS NULL AND paid_by IS NULL AND source_bonus_id IS NULL);

CREATE TABLE public.bonus_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  player_ids uuid[] NOT NULL,
  amount_per_player numeric(16,0) NOT NULL CHECK (amount_per_player > 0),
  total numeric(16,0) GENERATED ALWAYS AS (amount_per_player * cardinality(player_ids)) STORED,
  status public.bonus_status NOT NULL DEFAULT 'proposed',
  proposed_by uuid, reviewed_by uuid, reviewed_at timestamptz,
  decided_by uuid, decided_at timestamptz,
  paid_by uuid, paid_at timestamptz,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.bonus_proposals TO authenticated;
GRANT ALL ON public.bonus_proposals TO service_role;
ALTER TABLE public.bonus_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bonus visible to finance and sporting" ON public.bonus_proposals FOR SELECT TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'finance.view') OR public.has_permission(organization_id, auth.uid(), 'bonuses.propose'));

-- ========== COMMERCIAL ==========
CREATE TABLE public.sponsorship_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  budget_note text NOT NULL DEFAULT 'Budget à convenir',
  has_jersey_preview boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.sponsorship_opportunities TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sponsorship_opportunities TO authenticated;
GRANT ALL ON public.sponsorship_opportunities TO service_role;
ALTER TABLE public.sponsorship_opportunities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "published opportunities public" ON public.sponsorship_opportunities FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "club manages opportunities read" ON public.sponsorship_opportunities FOR SELECT TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'sponsorship.manage'));
CREATE POLICY "club manages opportunities insert" ON public.sponsorship_opportunities FOR INSERT TO authenticated WITH CHECK (public.has_permission(organization_id, auth.uid(), 'sponsorship.manage'));
CREATE POLICY "club manages opportunities update" ON public.sponsorship_opportunities FOR UPDATE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'sponsorship.manage')) WITH CHECK (public.has_permission(organization_id, auth.uid(), 'sponsorship.manage'));
CREATE POLICY "club manages opportunities delete" ON public.sponsorship_opportunities FOR DELETE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'sponsorship.manage'));

CREATE TABLE public.sponsorship_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid REFERENCES public.sponsorship_opportunities(id) ON DELETE SET NULL,
  club_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  objective text NOT NULL CHECK (char_length(objective) BETWEEN 5 AND 1000),
  budget numeric(16,0) CHECK (budget > 0),
  duration text NOT NULL DEFAULT '',
  status public.proposal_status NOT NULL DEFAULT 'submitted',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.sponsorship_proposals TO authenticated;
GRANT ALL ON public.sponsorship_proposals TO service_role;
ALTER TABLE public.sponsorship_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company sees own proposals" ON public.sponsorship_proposals FOR SELECT TO authenticated USING (public.is_member(company_id, auth.uid()));
CREATE POLICY "club sees received proposals" ON public.sponsorship_proposals FOR SELECT TO authenticated USING (public.has_permission(club_id, auth.uid(), 'sponsorship.manage'));
CREATE POLICY "company submits proposals" ON public.sponsorship_proposals FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(company_id, auth.uid(), 'sponsorship.propose') AND status = 'submitted' AND created_by = auth.uid()
    AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = club_id AND o.type = 'club'));

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Général',
  price numeric(16,0) NOT NULL CHECK (price > 0),
  currency text NOT NULL DEFAULT 'XAF',
  stock int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_org_idx ON public.products(organization_id);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "published products public" ON public.products FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "sellers read products" ON public.products FOR SELECT TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'products.manage'));
CREATE POLICY "sellers insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.has_permission(organization_id, auth.uid(), 'products.manage'));
CREATE POLICY "sellers update products" ON public.products FOR UPDATE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'products.manage')) WITH CHECK (public.has_permission(organization_id, auth.uid(), 'products.manage'));
CREATE POLICY "sellers delete products" ON public.products FOR DELETE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'products.manage'));

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL,
  seller_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  status public.order_status NOT NULL DEFAULT 'pending',
  total numeric(16,0) NOT NULL CHECK (total >= 0),
  currency text NOT NULL DEFAULT 'XAF',
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  unit_price numeric(16,0) NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0)
);
GRANT SELECT ON public.orders, public.order_items TO authenticated;
GRANT ALL ON public.orders, public.order_items TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "buyer sees orders" ON public.orders FOR SELECT TO authenticated USING (buyer_id = auth.uid());
CREATE POLICY "seller sees orders" ON public.orders FOR SELECT TO authenticated USING (public.has_permission(seller_id, auth.uid(), 'orders.manage'));
CREATE POLICY "items follow order" ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.buyer_id = auth.uid() OR public.has_permission(o.seller_id, auth.uid(), 'orders.manage'))));

-- ========== COMMUNITY ==========
CREATE TABLE public.news_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  body text NOT NULL CHECK (char_length(body) BETWEEN 3 AND 10000),
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.news_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_posts TO authenticated;
GRANT ALL ON public.news_posts TO service_role;
ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "published news public" ON public.news_posts FOR SELECT TO anon, authenticated
  USING (is_published AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = organization_id AND o.is_published));
CREATE POLICY "editors read news" ON public.news_posts FOR SELECT TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'news.manage'));
CREATE POLICY "editors insert news" ON public.news_posts FOR INSERT TO authenticated WITH CHECK (public.has_permission(organization_id, auth.uid(), 'news.manage') AND created_by = auth.uid());
CREATE POLICY "editors update news" ON public.news_posts FOR UPDATE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'news.manage')) WITH CHECK (public.has_permission(organization_id, auth.uid(), 'news.manage'));
CREATE POLICY "editors delete news" ON public.news_posts FOR DELETE TO authenticated USING (public.has_permission(organization_id, auth.uid(), 'news.manage'));

-- ========== VERIFICATION ==========
CREATE TABLE public.verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  status public.verification_status NOT NULL DEFAULT 'submitted',
  message text NOT NULL DEFAULT '',
  decision_note text NOT NULL DEFAULT '',
  submitted_by uuid NOT NULL DEFAULT auth.uid(),
  decided_by uuid, decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.verification_requests TO authenticated;
GRANT ALL ON public.verification_requests TO service_role;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members see own verification" ON public.verification_requests FOR SELECT TO authenticated USING (public.is_member(organization_id, auth.uid()));
CREATE POLICY "staff see verifications" ON public.verification_requests FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'platform_admin') OR public.has_role(auth.uid(),'verification_officer'));

-- ========== WORKFLOW RPCs ==========
CREATE OR REPLACE FUNCTION public.create_organization(_type public.org_type, _name text, _city text, _region text, _description text, _role public.member_role)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Authentification requise'; END IF;
  IF (_type = 'club' AND _role NOT IN ('club_manager','president'))
     OR (_type = 'company' AND _role <> 'company_user')
     OR (_type = 'supplier' AND _role <> 'supplier_user') THEN
    RAISE EXCEPTION 'Rôle incompatible avec ce type d''organisation';
  END IF;
  INSERT INTO organizations(type, name, city, region, description, created_by)
  VALUES (_type, trim(_name), trim(COALESCE(_city,'')), trim(COALESCE(_region,'')), trim(COALESCE(_description,'')), _uid)
  RETURNING id INTO _id;
  INSERT INTO organization_members(organization_id, user_id, role) VALUES (_id, _uid, _role);
  PERFORM write_audit(_id, 'organization.created', 'organization', _id, jsonb_build_object('type', _type));
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.add_member_by_email(_org uuid, _email text, _role public.member_role)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _target uuid; _t public.org_type; _id uuid;
BEGIN
  IF NOT has_permission(_org, auth.uid(), 'members.manage') THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  SELECT type INTO _t FROM organizations WHERE id = _org;
  IF (_t = 'club' AND _role IN ('company_user','supplier_user')) OR (_t = 'company' AND _role <> 'company_user') OR (_t = 'supplier' AND _role <> 'supplier_user') THEN
    RAISE EXCEPTION 'Rôle incompatible avec ce type d''organisation';
  END IF;
  SELECT id INTO _target FROM auth.users WHERE lower(email) = lower(trim(_email));
  IF _target IS NULL THEN RAISE EXCEPTION 'Aucun compte avec cet e-mail. La personne doit d''abord créer un compte.'; END IF;
  INSERT INTO organization_members(organization_id, user_id, role) VALUES (_org, _target, _role)
  ON CONFLICT (organization_id, user_id, role) DO UPDATE SET status = 'active'
  RETURNING id INTO _id;
  PERFORM write_audit(_org, 'membership.added', 'membership', _id, jsonb_build_object('role', _role));
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.set_member_status(_member uuid, _status public.member_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _org uuid; _user uuid;
BEGIN
  SELECT organization_id, user_id INTO _org, _user FROM organization_members WHERE id = _member;
  IF _org IS NULL OR NOT has_permission(_org, auth.uid(), 'members.manage') THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  IF _user = auth.uid() THEN RAISE EXCEPTION 'Vous ne pouvez pas modifier votre propre accès'; END IF;
  UPDATE organization_members SET status = _status WHERE id = _member;
  PERFORM write_audit(_org, 'membership.' || _status::text, 'membership', _member, '{}'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.transition_transaction(_tx uuid, _action text)
RETURNS public.tx_status LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.financial_transactions; _next public.tx_status;
BEGIN
  SELECT * INTO r FROM financial_transactions WHERE id = _tx FOR UPDATE;
  IF r.id IS NULL OR NOT has_permission(r.organization_id, auth.uid(), 'finance.view') THEN RAISE EXCEPTION 'Transaction introuvable'; END IF;
  IF _action = 'submit' AND r.status = 'draft' AND has_permission(r.organization_id, auth.uid(), 'finance.create') THEN _next := 'submitted';
  ELSIF _action IN ('approve','reject') AND r.status = 'submitted' AND has_permission(r.organization_id, auth.uid(), 'finance.approve') THEN
    _next := CASE WHEN _action = 'approve' THEN 'approved'::public.tx_status ELSE 'rejected'::public.tx_status END;
    UPDATE financial_transactions SET approved_by = auth.uid(), approved_at = now() WHERE id = _tx;
  ELSIF _action = 'pay' AND r.status = 'approved' AND has_permission(r.organization_id, auth.uid(), 'finance.record_payment') THEN
    _next := 'paid';
    UPDATE financial_transactions SET paid_by = auth.uid(), paid_at = now() WHERE id = _tx;
  ELSIF _action = 'cancel' AND r.status IN ('draft','submitted','approved') AND (has_permission(r.organization_id, auth.uid(), 'finance.approve') OR r.created_by = auth.uid()) THEN
    _next := 'cancelled';
  ELSE
    RAISE EXCEPTION 'Action non autorisée pour votre rôle ou pour ce statut';
  END IF;
  UPDATE financial_transactions SET status = _next WHERE id = _tx;
  PERFORM write_audit(r.organization_id, 'finance.' || _action, 'financial_transaction', _tx, jsonb_build_object('from', r.status, 'to', _next, 'amount', r.amount));
  RETURN _next;
END $$;

CREATE OR REPLACE FUNCTION public.record_match_result(_match uuid, _for int, _against int)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _org uuid;
BEGIN
  SELECT organization_id INTO _org FROM matches WHERE id = _match;
  IF _org IS NULL OR NOT has_permission(_org, auth.uid(), 'sporting.manage') THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  IF _for < 0 OR _against < 0 THEN RAISE EXCEPTION 'Score invalide'; END IF;
  UPDATE matches SET goals_for = _for, goals_against = _against, status = 'played', recorded_by = auth.uid() WHERE id = _match;
  PERFORM write_audit(_org, 'sporting.result_recorded', 'match', _match, jsonb_build_object('score', _for || '-' || _against));
END $$;

CREATE OR REPLACE FUNCTION public.propose_bonus(_match uuid, _players uuid[], _amount numeric, _note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _org uuid; _status text; _id uuid; _valid int;
BEGIN
  SELECT organization_id, status INTO _org, _status FROM matches WHERE id = _match;
  IF _org IS NULL OR NOT has_permission(_org, auth.uid(), 'bonuses.propose') THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  IF _status <> 'played' THEN RAISE EXCEPTION 'Le résultat du match doit d''abord être enregistré'; END IF;
  IF _amount IS NULL OR _amount <= 0 OR _amount <> trunc(_amount) THEN RAISE EXCEPTION 'Montant invalide'; END IF;
  IF cardinality(_players) = 0 THEN RAISE EXCEPTION 'Sélectionnez au moins un joueur'; END IF;
  SELECT count(*) INTO _valid FROM players WHERE id = ANY(_players) AND organization_id = _org;
  IF _valid <> cardinality(_players) THEN RAISE EXCEPTION 'Joueurs invalides pour ce club'; END IF;
  INSERT INTO bonus_proposals(organization_id, match_id, player_ids, amount_per_player, proposed_by, note)
  VALUES (_org, _match, _players, _amount, auth.uid(), COALESCE(_note,'')) RETURNING id INTO _id;
  PERFORM write_audit(_org, 'bonus.proposed', 'bonus_proposal', _id, jsonb_build_object('players', cardinality(_players), 'amount_per_player', _amount));
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.transition_bonus(_bonus uuid, _action text)
RETURNS public.bonus_status LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bonus_proposals; _next public.bonus_status;
BEGIN
  SELECT * INTO b FROM bonus_proposals WHERE id = _bonus FOR UPDATE;
  IF b.id IS NULL THEN RAISE EXCEPTION 'Prime introuvable'; END IF;
  IF _action = 'review' AND b.status = 'proposed' AND has_permission(b.organization_id, auth.uid(), 'bonuses.review') THEN
    _next := 'reviewed'; UPDATE bonus_proposals SET reviewed_by = auth.uid(), reviewed_at = now() WHERE id = _bonus;
  ELSIF _action IN ('approve','reject') AND b.status = 'reviewed' AND has_permission(b.organization_id, auth.uid(), 'finance.approve') THEN
    _next := CASE WHEN _action='approve' THEN 'approved'::public.bonus_status ELSE 'rejected'::public.bonus_status END;
    UPDATE bonus_proposals SET decided_by = auth.uid(), decided_at = now() WHERE id = _bonus;
  ELSIF _action = 'pay' AND b.status = 'approved' AND has_permission(b.organization_id, auth.uid(), 'finance.record_payment') THEN
    _next := 'paid'; UPDATE bonus_proposals SET paid_by = auth.uid(), paid_at = now() WHERE id = _bonus;
    INSERT INTO financial_transactions(organization_id, type, amount, category, description, status, created_by, approved_by, approved_at, paid_by, paid_at, source_bonus_id)
    VALUES (b.organization_id, 'expense', b.total, 'Primes de match', 'Paiement enregistré de prime de match', 'paid', auth.uid(), b.decided_by, b.decided_at, auth.uid(), now(), b.id);
  ELSE
    RAISE EXCEPTION 'Action non autorisée pour votre rôle ou pour ce statut';
  END IF;
  UPDATE bonus_proposals SET status = _next WHERE id = _bonus;
  PERFORM write_audit(b.organization_id, 'bonus.' || _action, 'bonus_proposal', _bonus, jsonb_build_object('from', b.status, 'to', _next, 'total', b.total));
  RETURN _next;
END $$;

CREATE OR REPLACE FUNCTION public.transition_proposal(_proposal uuid, _next public.proposal_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.sponsorship_proposals; ok boolean := false;
BEGIN
  SELECT * INTO p FROM sponsorship_proposals WHERE id = _proposal FOR UPDATE;
  IF p.id IS NULL OR NOT has_permission(p.club_id, auth.uid(), 'sponsorship.manage') THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  ok := (p.status = 'submitted' AND _next IN ('under_review','rejected'))
     OR (p.status = 'under_review' AND _next IN ('negotiation','accepted','rejected'))
     OR (p.status = 'negotiation' AND _next IN ('accepted','rejected'))
     OR (p.status = 'accepted' AND _next = 'active')
     OR (p.status = 'active' AND _next = 'completed');
  IF NOT ok THEN RAISE EXCEPTION 'Transition non autorisée'; END IF;
  UPDATE sponsorship_proposals SET status = _next, updated_at = now() WHERE id = _proposal;
  PERFORM write_audit(p.club_id, 'sponsorship.' || _next::text, 'sponsorship_proposal', _proposal, jsonb_build_object('from', p.status));
END $$;

CREATE OR REPLACE FUNCTION public.place_order(_items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _seller uuid; _order uuid; _total numeric := 0; it jsonb; pr public.products; q int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Connectez-vous pour commander'; END IF;
  IF jsonb_array_length(_items) = 0 THEN RAISE EXCEPTION 'Le panier est vide'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    q := (it->>'quantity')::int;
    SELECT * INTO pr FROM products WHERE id = (it->>'product_id')::uuid AND is_published FOR UPDATE;
    IF pr.id IS NULL THEN RAISE EXCEPTION 'Produit indisponible'; END IF;
    IF q IS NULL OR q < 1 OR q > pr.stock THEN RAISE EXCEPTION 'Stock insuffisant pour %', pr.name; END IF;
    IF _seller IS NULL THEN _seller := pr.organization_id; ELSIF _seller <> pr.organization_id THEN RAISE EXCEPTION 'Une commande ne peut concerner qu''un seul vendeur'; END IF;
    _total := _total + pr.price * q;
  END LOOP;
  INSERT INTO orders(buyer_id, seller_id, total) VALUES (_uid, _seller, _total) RETURNING id INTO _order;
  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    q := (it->>'quantity')::int;
    SELECT * INTO pr FROM products WHERE id = (it->>'product_id')::uuid;
    INSERT INTO order_items(order_id, product_id, product_name, unit_price, quantity) VALUES (_order, pr.id, pr.name, pr.price, q);
    UPDATE products SET stock = stock - q WHERE id = pr.id;
  END LOOP;
  PERFORM write_audit(_seller, 'order.placed', 'order', _order, jsonb_build_object('total', _total));
  RETURN _order;
END $$;

CREATE OR REPLACE FUNCTION public.transition_order(_order uuid, _next public.order_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders; ok boolean;
BEGIN
  SELECT * INTO o FROM orders WHERE id = _order FOR UPDATE;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Commande introuvable'; END IF;
  IF o.buyer_id = auth.uid() AND o.status = 'pending' AND _next = 'cancelled' THEN ok := true;
  ELSIF has_permission(o.seller_id, auth.uid(), 'orders.manage') THEN
    ok := (o.status = 'pending' AND _next IN ('confirmed','cancelled'))
       OR (o.status = 'confirmed' AND _next IN ('processing','cancelled'))
       OR (o.status = 'processing' AND _next IN ('shipped','cancelled'))
       OR (o.status = 'shipped' AND _next = 'completed');
  ELSE ok := false; END IF;
  IF NOT ok THEN RAISE EXCEPTION 'Transition non autorisée'; END IF;
  UPDATE orders SET status = _next, updated_at = now() WHERE id = _order;
  IF _next = 'cancelled' THEN
    UPDATE products p SET stock = p.stock + i.quantity FROM order_items i WHERE i.order_id = _order AND i.product_id = p.id;
  END IF;
  PERFORM write_audit(o.seller_id, 'order.' || _next::text, 'order', _order, jsonb_build_object('from', o.status));
END $$;

CREATE OR REPLACE FUNCTION public.submit_verification(_org uuid, _message text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF NOT (has_permission(_org, auth.uid(), 'club.update') OR has_permission(_org, auth.uid(), 'org.update')) THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  IF EXISTS (SELECT 1 FROM verification_requests WHERE organization_id = _org AND status IN ('submitted','under_review')) THEN RAISE EXCEPTION 'Une demande est déjà en cours'; END IF;
  INSERT INTO verification_requests(organization_id, message) VALUES (_org, COALESCE(_message,'')) RETURNING id INTO _id;
  PERFORM set_config('app.trusted','on',true);
  UPDATE organizations SET verification_status = 'submitted' WHERE id = _org;
  PERFORM write_audit(_org, 'verification.submitted', 'verification', _id, '{}'::jsonb);
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.decide_verification(_request uuid, _decision public.verification_status, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v public.verification_requests;
BEGIN
  IF NOT (has_role(auth.uid(),'platform_admin') OR has_role(auth.uid(),'verification_officer')) THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  IF _decision NOT IN ('under_review','verified','rejected') THEN RAISE EXCEPTION 'Décision invalide'; END IF;
  SELECT * INTO v FROM verification_requests WHERE id = _request FOR UPDATE;
  IF v.id IS NULL OR v.status NOT IN ('submitted','under_review') THEN RAISE EXCEPTION 'Demande non modifiable'; END IF;
  UPDATE verification_requests SET status = _decision, decision_note = COALESCE(_note,''), decided_by = auth.uid(), decided_at = now() WHERE id = _request;
  PERFORM set_config('app.trusted','on',true);
  UPDATE organizations SET verification_status = _decision WHERE id = v.organization_id;
  PERFORM write_audit(v.organization_id, 'verification.' || _decision::text, 'verification', _request, jsonb_build_object('note', _note));
END $$;

CREATE OR REPLACE FUNCTION public.platform_overview()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (has_role(auth.uid(),'platform_admin') OR has_role(auth.uid(),'verification_officer')) THEN RAISE EXCEPTION 'Permission refusée'; END IF;
  RETURN jsonb_build_object(
    'users', (SELECT count(*) FROM profiles),
    'clubs', (SELECT count(*) FROM organizations WHERE type='club'),
    'companies', (SELECT count(*) FROM organizations WHERE type='company'),
    'suppliers', (SELECT count(*) FROM organizations WHERE type='supplier'),
    'pending_verifications', (SELECT count(*) FROM verification_requests WHERE status IN ('submitted','under_review'))
  );
END $$;

-- ========== STORAGE (private documents, path = <organization_id>/<file>) ==========
CREATE POLICY "members read org documents" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'private-documents' AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()));
CREATE POLICY "members upload org documents" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'private-documents' AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()));
CREATE POLICY "members delete org documents" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'private-documents' AND public.is_member(((storage.foldername(name))[1])::uuid, auth.uid()));

-- ========== SEED: 14 provided clubs as unverified public profiles ==========
INSERT INTO public.organizations (type, name, alias, city, region, description, founded, is_published) VALUES
('club','Aigle Royal de la Menoua','Aigle Royal du Moungo — alias à confirmer','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','APEJES Academy','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','AS Fortuna Mfou','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Canon Yaoundé','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Colombe du Dja et Lobo','Colombe Sportive — alias à confirmer','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Coton Sport de Garoua','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Dynamo de Douala','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Gazelle de Garoua','Gazelle FA — alias à confirmer','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Jeunes Fauves','Fauve Azur Elite — alias à confirmer','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Panthère du Ndé','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','PWD de Bamenda','PWD Bamenda','Bamenda','Nord-Ouest','Bamenda au cœur. Connecté au-delà des frontières. Un club historique et une communauté qui dépasse les frontières du Cameroun.','1962',true),
('club','Stade Renard de Melong','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Unisport de Bafang','','','','Profil public à compléter et à vérifier auprès du club.','',true),
('club','Victoria United FC','','','','Profil public à compléter et à vérifier auprès du club.','',true);
