
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const allowedRoles = [
  "super_admin",
  "national_admin",
  "state_coordinator",
  "lga_coordinator",
  "programme_manager",
];

export async function requireAdmin() {
  const supabase = await createClient();

  // Verify the authenticated user with Supabase.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  // Retrieve this user's administrator record.
  const { data, error } = await supabase.rpc("get_current_admin");

  if (error || !data || data.length === 0) {
    await supabase.auth.signOut();
    redirect("/admin/login");
  }

  const admin = data[0];

  // Reject inactive or unrecognized administrator accounts.
  if (!admin.active || !allowedRoles.includes(admin.role)) {
    await supabase.auth.signOut();
    redirect("/admin/login");
  }

  return {
    id: user.id,
    email: user.email,
    fullName: admin.full_name,
    role: admin.role,
  };
}
