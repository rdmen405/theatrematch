import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY") || "";
const FROM_EMAIL = "alerts@theatrematch.com";
const FROM_NAME = "TheatreMatch";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
    );

    const { type, entity_id, entity_name, theater_name, location, test_email } = await req.json();

    if (!type || !entity_id || !entity_name) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[send-alerts] Processing alert for:", type, entity_name);

    // If test_email is provided, send directly to that email
    if (test_email && test_email.includes("@")) {
      console.log("[send-alerts] Test mode — sending directly to:", test_email);
      const subject = `🧪 TEST: New Program — ${entity_name} at ${theater_name}`;
      const htmlBody = `
        <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #fdf8f0; border: 2px solid #8b1a1a; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #8b1a1a, #c4a23a); padding: 30px; text-align: center;">
            <h1 style="color: #fdf8f0; margin: 0; font-size: 24px;">🧪 Test Alert</h1>
            <p style="color: #fdf8f0; margin: 8px 0 0; opacity: 0.9;">This is a test — TheatreMatch alerts are working!</p>
          </div>
          <div style="padding: 30px;">
            <h2 style="color: #8b1a1a; margin: 0 0 4px;">${entity_name}</h2>
            <p style="color: #5a4a3a; margin: 0 0 20px; font-size: 16px;">${theater_name} — ${location}</p>
            <div style="text-align: center; margin-bottom: 20px;">
              <a href="https://theatrematch.com/dashboard" style="display: inline-block; background: #8b1a1a; color: #fdf8f0; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 16px; font-weight: bold;">View on TheatreMatch</a>
            </div>
            <div style="border-top: 1px solid #d4c4a8; padding-top: 16px;">
              <p style="color: #5a4a3a; font-size: 12px; margin: 0;">This was a test alert. You received this because an admin triggered a test from the TheatreMatch admin panel.</p>
            </div>
          </div>
        </div>
      `;

      if (BREVO_API_KEY) {
        const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "api-key": BREVO_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sender: { email: FROM_EMAIL, name: FROM_NAME },
            to: [{ email: test_email }],
            subject,
            htmlContent: htmlBody,
          }),
        });

        if (brevoResponse.ok) {
          console.log("[send-alerts] Test email sent to:", test_email);
          return new Response(
            JSON.stringify({ test_sent: true, message: "Test email sent" }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        } else {
          const errText = await brevoResponse.text();
          console.error("[send-alerts] Brevo error for test:", brevoResponse.status, errText);
          return new Response(
            JSON.stringify({ error: `Brevo error: ${brevoResponse.status} — ${errText}` }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      } else {
        console.log("[send-alerts] MOCK TEST EMAIL to:", test_email);
        console.log("[send-alerts] Subject:", subject);
        return new Response(
          JSON.stringify({ test_sent: true, mock: true, message: "BREVO_API_KEY not set — mock test email logged" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("*")
      .eq("alerts_enabled", true);

    if (profilesError) {
      console.error("[send-alerts] Error fetching profiles:", profilesError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch profiles" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!profiles || profiles.length === 0) {
      console.log("[send-alerts] No profiles with alerts enabled");
      return new Response(
        JSON.stringify({ sent: 0, message: "No profiles with alerts enabled" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[send-alerts] Found", profiles.length, "profiles with alerts enabled");

    let sentCount = 0;
    const errors: string[] = [];

    for (const profile of profiles) {
      try {
        if (type === "new_program" && !profile.alert_for_programs) continue;
        if (type === "new_audition" && !profile.alert_for_auditions) continue;

        const email = profile.alert_email;
        if (!email || !email.includes("@")) {
          console.log("[send-alerts] Skipping profile without valid email:", profile.id);
          continue;
        }

        const profileLocation = (profile.location || "").toLowerCase();
        const entityLocation = (location || "").toLowerCase();
        const locationMatch = profileLocation.includes(entityLocation.split(",")[0]?.trim()) ||
          entityLocation.includes(profileLocation.split(",")[0]?.trim());

        const subject = type === "new_program"
          ? `New Program: ${entity_name} at ${theater_name}`
          : `New Audition: ${entity_name} at ${theater_name}`;

        const locationBadge = locationMatch
          ? `<span style="display: inline-block; background: #2d7a2d; color: #fff; padding: 4px 12px; border-radius: 12px; font-size: 12px; margin-left: 8px;">Near You</span>`
          : "";

        const htmlBody = `
          <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #fdf8f0; border: 2px solid #8b1a1a; border-radius: 12px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #8b1a1a, #c4a23a); padding: 30px; text-align: center;">
              <h1 style="color: #fdf8f0; margin: 0; font-size: 24px;">${type === "new_program" ? "New Program Added" : "New Audition Posted"}</h1>
              <p style="color: #fdf8f0; margin: 8px 0 0; opacity: 0.9;">A new opportunity matching your interests</p>
            </div>
            <div style="padding: 30px;">
              <h2 style="color: #8b1a1a; margin: 0 0 4px;">${entity_name}${locationBadge}</h2>
              <p style="color: #5a4a3a; margin: 0 0 20px; font-size: 16px;">${theater_name} — ${location}</p>
              <div style="text-align: center; margin-bottom: 20px;">
                <a href="https://theatrematch.com/dashboard" style="display: inline-block; background: #8b1a1a; color: #fdf8f0; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 16px; font-weight: bold;">View on TheatreMatch</a>
              </div>
              <div style="border-top: 1px solid #d4c4a8; padding-top: 16px;">
                <p style="color: #5a4a3a; font-size: 12px; margin: 0;">You received this alert because you enabled notifications on TheatreMatch. Manage your preferences in your profile settings.</p>
              </div>
            </div>
          </div>
        `;

        if (BREVO_API_KEY) {
          const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
              "api-key": BREVO_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              sender: { email: FROM_EMAIL, name: FROM_NAME },
              to: [{ email }],
              subject,
              htmlContent: htmlBody,
            }),
          });

          if (brevoResponse.ok) {
            sentCount++;
            console.log("[send-alerts] Email sent to:", email);
          } else {
            const errText = await brevoResponse.text();
            console.error("[send-alerts] Brevo error for", email, ":", brevoResponse.status, errText);
            errors.push(`Failed for ${email}: ${brevoResponse.status}`);
          }
        } else {
          console.log("[send-alerts] MOCK EMAIL to:", email);
          console.log("[send-alerts] Subject:", subject);
          sentCount++;
        }

        await supabase.from("notifications").insert({
          user_id: profile.id,
          program_id: entity_id,
          program_name: entity_name,
          theater_name: theater_name,
          match_score: locationMatch ? 75 : 50,
          type: "email",
          status: "sent",
          created_at: new Date().toISOString(),
          sent_at: new Date().toISOString(),
        });

      } catch (err) {
        console.error("[send-alerts] Error processing profile:", profile.id, err);
        errors.push(`Error for ${profile.id}: ${err}`);
      }
    }

    return new Response(
      JSON.stringify({
        sent: sentCount,
        total_profiles: profiles.length,
        errors: errors.length > 0 ? errors.slice(0, 10) : [],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[send-alerts] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
