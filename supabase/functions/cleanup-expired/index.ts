import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const today = new Date().toISOString().split("T")[0];
    let deletedPrograms = 0;
    let deletedAuditions = 0;

    // Delete programs whose deadline has passed
    const { error: progError, count: progCount } = await supabase
      .from("theater_programs")
      .delete({ count: "exact" })
      .lt("deadline", today);

    if (progError) {
      console.error("[cleanup-expired] Error deleting expired programs:", progError);
    } else {
      deletedPrograms = progCount ?? 0;
      console.log("[cleanup-expired] Deleted expired programs:", deletedPrograms);
    }

    // Delete auditions whose audition_date has passed
    const { error: audError, count: audCount } = await supabase
      .from("auditions")
      .delete({ count: "exact" })
      .lt("audition_date", today);

    if (audError) {
      console.error("[cleanup-expired] Error deleting expired auditions:", audError);
    } else {
      deletedAuditions = audCount ?? 0;
      console.log("[cleanup-expired] Deleted expired auditions:", deletedAuditions);
    }

    return new Response(
      JSON.stringify({
        success: true,
        deletedPrograms,
        deletedAuditions,
        date: today,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (err) {
    console.error("[cleanup-expired] Unexpected error:", err);
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
