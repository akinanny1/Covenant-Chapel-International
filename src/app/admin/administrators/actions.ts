
"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/admin";
import { createServiceClient } from "@/lib/supabase/service";
import { createClient } from "@/lib/supabase/server";

const allowedRoles = [
  "super_admin",
  "national_admin",
  "state_coordinator",
  "lga_coordinator",
  "programme_manager",
] as const;

type AdminRole = (typeof allowedRoles)[number];

export async function inviteAdministrator(formData: FormData) {
  try {
    const currentAdmin = await requireAdmin();

    if (currentAdmin.role !== "super_admin") {
      return {
        success: false,
        message:
          "Only a super administrator can create administrator accounts.",
      };
    }

    const fullName = String(formData.get("full_name") ?? "").trim();
    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();
    const role = String(formData.get("role") ?? "") as AdminRole;

    const stateId = String(formData.get("state_id") ?? "").trim();
    const lgaId = String(formData.get("lga_id") ?? "").trim();
    const programmeId = String(
      formData.get("programme_id") ?? ""
    ).trim();

    if (!fullName || fullName.length > 120) {
      return {
        success: false,
        message: "Enter a name between 1 and 120 characters.",
      };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        success: false,
        message: "Enter a valid email address.",
      };
    }

    if (!allowedRoles.includes(role)) {
      return {
        success: false,
        message: "Select a valid administrator role.",
      };
    }

    if (role === "state_coordinator" && !stateId) {
      return {
        success: false,
        message: "A state must be assigned to a state coordinator.",
      };
    }

    if (role === "lga_coordinator" && !lgaId) {
      return {
        success: false,
        message: "An LGA must be assigned to an LGA coordinator.",
      };
    }

    if (role === "programme_manager" && !programmeId) {
      return {
        success: false,
        message: "A programme must be assigned to a programme manager.",
      };
    }

    const supabase = createServiceClient();

    // Validate the selected state.
    if (role === "state_coordinator") {
      const { data, error } = await supabase
        .from("states")
        .select("id")
        .eq("id", stateId)
        .maybeSingle();

      if (error || !data) {
        return {
          success: false,
          message: "The selected state could not be found.",
        };
      }
    }

    // Validate the selected LGA.
    if (role === "lga_coordinator") {
      const { data, error } = await supabase
        .from("lgas")
        .select("id")
        .eq("id", lgaId)
        .maybeSingle();

      if (error || !data) {
        return {
          success: false,
          message: "The selected LGA could not be found.",
        };
      }
    }

    // Validate the selected programme.
    if (role === "programme_manager") {
      const { data, error } = await supabase
        .from("programmes")
        .select("id")
        .eq("id", programmeId)
        .maybeSingle();

      if (error || !data) {
        return {
          success: false,
          message: "The selected programme could not be found.",
        };
      }
    }

    // Send an invitation to the administrator.
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

if (!siteUrl) {
  return {
    success: false,
    message: "The application URL is not configured.",
  };
}

const { data: invitation, error: invitationError } =
  await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl}/auth/confirm?next=/admin/accept-invitation`,
    data: {
      full_name: fullName,
    },
  });

    if (invitationError || !invitation.user) {
      return {
        success: false,
        message:
          invitationError?.message ??
          "Unable to create the administrator invitation.",
      };
    }

    // Create the administrator record.
    const { error: insertError } = await supabase
      .from("admins")
      .insert({
        user_id: invitation.user.id,
        full_name: fullName,
        role,
        state_id: role === "state_coordinator" ? stateId : null,
        lga_id: role === "lga_coordinator" ? lgaId : null,
        programme_id:
          role === "programme_manager" ? programmeId : null,
        active: true,
      });

    if (insertError) {
      // Remove the newly invited Auth user if the admin record fails.
      await supabase.auth.admin.deleteUser(invitation.user.id);

      return {
        success: false,
        message: `Administrator record could not be saved: ${insertError.message}`,
      };
    }

    revalidatePath("/admin/administrators");

    return {
      success: true,
      message: `An invitation has been sent to ${email}.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "An unexpected error occurred.",
    };
  }
}

export async function updateAdministratorStatus(
  adminId: string,
  active: boolean
) {
  try {
    const currentAdmin = await requireAdmin();

    if (currentAdmin.role !== "super_admin") {
      return {
        success: false,
        message: "Only a super administrator can manage accounts.",
      };
    }

    const supabase = await createClient();

    const { error } = await supabase.rpc(
      "admin_update_administrator_status",
      {
        p_admin_id: adminId,
        p_active: active,
      }
    );

    if (error) {
      return {
        success: false,
        message: error.message,
      };
    }

    revalidatePath("/admin/administrators");

    return {
      success: true,
      message: active
        ? "Administrator account activated successfully."
        : "Administrator account deactivated successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to update administrator account.",
    };
  }
}
