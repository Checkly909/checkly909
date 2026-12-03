import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/supabase/auth";
import { getMissingSupabaseKeys } from "@/lib/config/env";
import { ProtectedGuardNotice } from "@/components/auth/AuthFormCard";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthContext();

  if (!auth.configured) {
    return (
      <ProtectedGuardNotice
        title="Admin Dashboard Requires Supabase Configuration"
        description="The Checkly Admin Dashboard is protected by server-side Supabase Authentication and role verification in the user_roles table. Configure Supabase credentials and assign an admin role to access operational controls."
        missingKeys={getMissingSupabaseKeys()}
        actionHref="/"
        actionLabel="Return Home"
      />
    );
  }

  if (!auth.user) {
    redirect("/auth/login?next=/admin");
  }

  if (!auth.isAdmin) {
    return (
      <ProtectedGuardNotice
        title="Administrator Access Required"
        description="Your account does not have administrator permissions for Checkly. If you are the business owner, assign the 'admin' role to your user ID in Supabase's user_roles table."
        actionHref="/dashboard"
        actionLabel="Go to Customer Dashboard"
      />
    );
  }

  return <AdminShell user={auth.user}>{children}</AdminShell>;
}
