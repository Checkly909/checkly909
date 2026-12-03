-- ============================================================================
-- Checkly — Migration 0003: Table Privileges for the API Roles
--
-- WHY THIS EXISTS
-- Supabase's API roles (anon, authenticated, service_role) can only reach a table
-- if they hold a table-level privilege on it. Supabase normally grants these
-- automatically for tables created by `postgres`, but a project can differ
-- (tables created by another role, default privileges changed, hardened project).
-- Without this script the app sees: "permission denied for table products".
--
-- Row Level Security (migration 0001) still decides exactly WHICH rows each role
-- can read or change — privileges are only the outer gate.
--
-- HOW TO RUN
-- Run this in the same place / with the same database role you used for
-- 0001 and 0002 (e.g. Supabase Dashboard -> SQL Editor -> Run).
-- Re-running it is safe.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Catalog data: readable by everyone; RLS limits rows to is_active = TRUE
-- ----------------------------------------------------------------------------
GRANT SELECT ON TABLE
  public.products,
  public.product_form_fields,
  public.delivery_options,
  public.exchange_rates
TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- Customer-owned data: customers act only on their own rows (enforced by RLS)
-- ----------------------------------------------------------------------------
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE public.user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.delivery_addresses TO authenticated;
GRANT SELECT, INSERT ON TABLE public.orders TO authenticated;
GRANT SELECT, INSERT ON TABLE public.order_items TO authenticated;
GRANT SELECT ON TABLE public.payments TO authenticated;
GRANT SELECT ON TABLE public.order_status_history TO authenticated;
GRANT SELECT ON TABLE public.shipping_tracking TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.notifications TO authenticated;
GRANT SELECT ON TABLE public.admin_settings TO authenticated;

-- ----------------------------------------------------------------------------
-- Server-side operations (order/payment verification, admin actions).
-- service_role bypasses RLS; it is only ever used on the server (API routes).
-- ----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.user_roles,
  public.products,
  public.product_form_fields,
  public.exchange_rates,
  public.cart_items,
  public.delivery_options,
  public.delivery_addresses,
  public.orders,
  public.order_items,
  public.payments,
  public.payment_audit_logs,
  public.order_status_history,
  public.shipping_tracking,
  public.notifications,
  public.admin_settings
TO service_role;

-- ----------------------------------------------------------------------------
-- Helper function used inside RLS policies
-- ----------------------------------------------------------------------------
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Report: table owners + effective privileges, so a failed GRANT is explainable
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
  owner_name text;
BEGIN
  RAISE NOTICE 'Running as role: %', current_user;
  FOREACH tbl IN ARRAY ARRAY[
    'profiles','user_roles','products','product_form_fields','exchange_rates',
    'cart_items','delivery_options','delivery_addresses','orders','order_items',
    'payments','payment_audit_logs','order_status_history','shipping_tracking',
    'notifications','admin_settings'
  ] LOOP
    SELECT t.tableowner INTO owner_name
    FROM pg_tables t
    WHERE t.schemaname = 'public' AND t.tablename = tbl;

    IF owner_name IS NULL THEN
      RAISE WARNING '%: table does not exist (run 0001 first)', tbl;
    ELSIF owner_name <> current_user THEN
      RAISE WARNING '%: owned by "%" but you are "%" — if the GRANTs above were skipped for this table, re-run this script as "%"', tbl, owner_name, current_user, owner_name;
    END IF;
  END LOOP;
END $$;
