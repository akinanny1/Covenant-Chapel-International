
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next") || "/reset-password";
  const cookieStore = await cookies();

console.log(
  "AUTH CALLBACK COOKIE NAMES:",
  cookieStore.getAll().map((cookie) => cookie.name)
);

  const safeNext =
    next.startsWith("/") && !next.startsWith("//")
      ? next
      : "/reset-password";

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(
        new URL(safeNext, requestUrl.origin)
      );
    }

    console.error("AUTH CALLBACK CODE ERROR:", error.message);
  }

  if (tokenHash && type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "recovery",
    });

    if (!error) {
      return NextResponse.redirect(
        new URL(safeNext, requestUrl.origin)
      );
    }

    console.error("AUTH CALLBACK RECOVERY ERROR:", error.message);
  }

  return NextResponse.redirect(
    new URL("/admin/login?error=recovery_failed", requestUrl.origin)
  );
}
