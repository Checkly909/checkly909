import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getMissingSupabaseKeys } from "@/lib/config/env";
import { ProtectedGuardNotice } from "@/components/auth/AuthFormCard";
import { CustomerShell } from "@/components/dashboard/CustomerShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <ProtectedGuardNotice
        title="Customer Dashboard Requires Supabase Setup"
        description="Checkly uses Supabase Authentication and PostgreSQL Row Level Security to protect customer accounts and order history. Configure your Supabase credentials to activate the dashboard."
        missingKeys={getMissingSupabaseKeys()}
        actionHref="/products"
        actionLabel="Browse Products"
      />
    );
  }

  if (!auth.user) {
    redirect("/auth/login?next=/dashboard");
  }

  let unreadCount = 0;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id)
      .eq("is_read", false);
    unreadCount = count ?? 0;
  }

  return (
    <CustomerShell user={auth.user} unreadCount={unreadCount}>
      {children}
    </CustomerShell>
  );
}
