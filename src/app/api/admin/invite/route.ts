
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: Request) {
  let invitedUserId: string | null = null;

  try {
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      console.error("Invitation authentication failed:", authError);

      return NextResponse.json(
        { error: "Invalid session" },
        { status: 401 }
      );
    }

    console.log("Invitation requested by user:", user.id);

    const { data: admin, error: adminError } =
      await supabaseAdmin
        .from("admin_users")
        .select("user_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminError) {
      console.error(
        "ADMIN DATABASE ERROR DETAILS:",
        JSON.stringify({
          code: adminError.code,
          message: adminError.message,
          details: adminError.details,
          hint: adminError.hint,
        })
      );

      return NextResponse.json(
        { error: "Database lookup failed. Check server logs." },
        { status: 500 }
      );
    }

    if (!admin) {
      console.error("No admin record found:", user.id);

      return NextResponse.json(
        { error: "Your account was not found in the admin table." },
        { status: 403 }
      );
    }

    console.log("Admin record found:", admin);

    const body = await request.json().catch(() => null);
    const email = body?.email;

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const { data, error: inviteError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(
        email.trim()
      );

    if (inviteError || !data.user) {
      console.error(
        "SUPABASE INVITATION ERROR:",
        JSON.stringify({
          message: inviteError?.message,
          status: inviteError?.status,
          code: inviteError?.code,
        })
      );

      return NextResponse.json(
        {
          error: inviteError?.message || "Invitation could not be sent.",
        },
        { status: 400 }
      );
    }

    invitedUserId = data.user.id;

    const { error: insertError } =
      await supabaseAdmin
        .from("admin_users")
        .insert({
          user_id: invitedUserId,
          role: "admin",
          area_id: null,
        });

    if (insertError) {
      console.error(
        "ADMIN INSERT ERROR DETAILS:",
        JSON.stringify({
          code: insertError.code,
          message: insertError.message,
          details: insertError.details,
          hint: insertError.hint,
        })
      );

      throw insertError;
    }

    return NextResponse.json({
      success: true,
      message: "Admin invitation sent successfully.",
    });

  } catch (error) {
    console.error(
      "ADMIN INVITATION CATCH ERROR:",
      JSON.stringify({
        message: error instanceof Error ? error.message : String(error),
        code: (error as { code?: string })?.code,
        details: (error as { details?: string })?.details,
        hint: (error as { hint?: string })?.hint,
      })
    );

    if (invitedUserId) {
      const { error: deleteRecordError } =
        await supabaseAdmin
          .from("admin_users")
          .delete()
          .eq("user_id", invitedUserId);

      if (deleteRecordError) {
        console.error("CLEANUP RECORD ERROR:", deleteRecordError);
      }

      const { error: deleteUserError } =
        await supabaseAdmin.auth.admin.deleteUser(invitedUserId);

      if (deleteUserError) {
        console.error("CLEANUP AUTH USER ERROR:", deleteUserError);
      }
    }

    return NextResponse.json(
      { error: "Could not complete the admin invitation." },
      { status: 500 }
    );
  }
}
