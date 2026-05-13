import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY") || "";

interface ScrapedProgram {
  name: string;
  theater: string;
  location: string;
  type: string;
  description: string;
  vocal_range_needed: string[];
  age_min: number;
  age_max: number;
  experience_level: string;
  is_scholarship: boolean;
  scholarship_details: string | null;
  deadline: string;
  start_date: string;
  duration: string;
  stipend: string | null;
  tuition: string | null;
  url: string;
  image_url: string;
  confidence: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ error: "URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[scrape-program] Fetching URL:", url);

    // Fetch the page HTML
    let html: string;
    let fetchError: string | null = null;
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });
      html = await response.text();
    } catch (err) {
      console.error("[scrape-program] Failed to fetch URL:", err);
      return new Response(
        JSON.stringify({ error: "Failed to fetch the URL. The site may be blocking automated access." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if the page requires JavaScript
    const isJsRequired = html.includes("JavaScript to be enabled") ||
      html.includes("JavaScript is required") ||
      html.includes("enable JavaScript") ||
      html.includes("js-enabled") ||
      html.includes("noscript") && html.length < 5000;

    // Try to extract useful info from meta tags and structured data even on JS sites
    let textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 12000);

    // Extract meta description and title for JS-required sites
    const metaDescription = (html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i) ||
      html.match(/<meta[^>]+content="([^"]+)"[^>]+name="description"/i))?.[1] || "";

    const ogDescription = (html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i) ||
      html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:description"/i))?.[1] || "";

    const ogTitle = (html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i) ||
      html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:title"/i))?.[1] || "";

    const titleTag = (html.match(/<title[^>]*>([^<]+)<\/title>/i))?.[1] || "";

    // Build enriched text from meta tags
    const metaText = [
      titleTag,
      ogTitle,
      metaDescription,
      ogDescription,
    ].filter(Boolean).join(". ");

    if (metaText) {
      textContent = metaText + " | " + textContent;
    }

    console.log("[scrape-program] Extracted text length:", textContent.length);
    console.log("[scrape-program] JS-required site:", isJsRequired);
    console.log("[scrape-program] Meta text found:", metaText.substring(0, 200));

    // If no DeepSeek key, use basic extraction
    if (!DEEPSEEK_API_KEY) {
      console.log("[scrape-program] No DeepSeek API key — using basic extraction");
      const basicResult = basicExtraction(textContent, url);
      return new Response(
        JSON.stringify(basicResult),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use DeepSeek to extract structured data
    console.log("[scrape-program] Calling DeepSeek for extraction");
    const extracted = await extractWithDeepSeek(textContent, url);

    return new Response(
      JSON.stringify(extracted),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[scrape-program] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function extractWithDeepSeek(text: string, sourceUrl: string): Promise<ScrapedProgram> {
  const prompt = `You are a theater program data extractor. Given text from a theater program webpage (which may be limited meta tags if the site uses JavaScript), extract information in JSON format. Use the URL itself for clues about the theater and program. If a field is not found, use null or reasonable defaults.

IMPORTANT: Extract the theater name and location from the URL domain and any visible text. For example:
- "goodmantheatre.org" → Goodman Theatre, Chicago, IL
- "steppenwolf.org" → Steppenwolf Theatre Company, Chicago, IL
- "arenastage.org" → Arena Stage, Washington, DC

Return ONLY valid JSON, no other text.

{
  "name": "Program name/title",
  "theater": "Theater company or organization name (infer from URL if needed)",
  "location": "City, State format (infer from theater if needed, e.g., 'Chicago, IL')",
  "type": "One of: Summer Stock, Regional Theater, Training Conservatory, Apprenticeship, Workshop, Fellowship",
  "description": "Full program description (2-4 sentences summarizing the opportunity)",
  "vocal_range_needed": ["Array of vocal ranges from: Soprano, Mezzo-Soprano, Alto, Tenor, Baritone, Bass, Countertenor"],
  "age_min": minimum age (number, default 18),
  "age_max": maximum age (number, default 35),
  "experience_level": "One of: Beginner, Intermediate, Advanced, Professional",
  "is_scholarship": true/false - does it mention scholarships, no tuition, stipends, or free programs?,
  "scholarship_details": "Details about scholarships, stipends, or financial aid (or null)",
  "deadline": "Application deadline in YYYY-MM-DD format (or null if not found)",
  "start_date": "Program start date in YYYY-MM-DD format (or null if not found)",
  "duration": "Program duration (e.g., '10 weeks', '12 months')",
  "stipend": "Stipend amount if mentioned (e.g., '$350/week') or null",
  "tuition": "Tuition cost if mentioned (e.g., '$5,000') or null if free",
  "url": "${sourceUrl}",
  "image_url": "",
  "confidence": number 0-100 indicating how confident you are in the extraction
}

Key things to look for:
- "no tuition", "tuition-free", "fully funded", "full scholarship" → is_scholarship: true
- "stipend", "weekly stipend", "paid" → note in stipend field
- Age requirements often appear as "ages 18-30" or "18 to 30 years old"
- Vocal ranges: soprano, mezzo, alto, tenor, baritone, bass, countertenor
- Deadlines often near words like "apply by", "deadline", "submissions due"

Source URL: ${sourceUrl}

Webpage text content:
${text}`;

  const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: "You are a precise data extraction assistant. Return only valid JSON." },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("[scrape-program] DeepSeek API error:", response.status, errText);
    return basicExtraction(text, sourceUrl);
  }

  const data = await response.json();
  console.log("[scrape-program] DeepSeek response received, choices:", data.choices?.length || 0);
  const content = data.choices?.[0]?.message?.content || "{}";
  console.log("[scrape-program] DeepSeek raw content (first 300 chars):", content.substring(0, 300));

  // Parse the JSON response
  let parsed: ScrapedProgram;
  try {
    // Clean up markdown code blocks if present
    const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    parsed = JSON.parse(jsonStr);
  } catch {
    console.log("[scrape-program] Failed to parse DeepSeek response, using basic extraction");
    return basicExtraction(text, sourceUrl);
  }

  // Ensure defaults
  const result = {
    name: parsed.name || "Untitled Program",
    theater: parsed.theater || "Unknown Theater",
    location: parsed.location || "Unknown Location",
    type: parsed.type || "Workshop",
    description: parsed.description || "",
    vocal_range_needed: parsed.vocal_range_needed || [],
    age_min: parsed.age_min || 18,
    age_max: parsed.age_max || 35,
    experience_level: parsed.experience_level || "Intermediate",
    is_scholarship: parsed.is_scholarship || false,
    scholarship_details: parsed.scholarship_details || null,
    deadline: parsed.deadline || new Date().toISOString().split("T")[0],
    start_date: parsed.start_date || new Date().toISOString().split("T")[0],
    duration: parsed.duration || "Unknown",
    stipend: parsed.stipend || null,
    tuition: parsed.tuition || null,
    url: sourceUrl,
    image_url: parsed.image_url || "",
    confidence: parsed.confidence || 50,
  };
  // Boost confidence based on how many fields DeepSeek filled in
  let filledFields = 0;
  if (result.name && result.name !== "Untitled Program") filledFields++;
  if (result.theater && result.theater !== "Unknown Theater") filledFields++;
  if (result.location && result.location !== "Unknown Location") filledFields++;
  if (result.description && result.description.length > 20) filledFields++;
  if (result.vocal_range_needed.length > 0) filledFields++;
  if (result.duration && result.duration !== "Unknown") filledFields++;
  if (result.stipend) filledFields++;
  if (result.tuition) filledFields++;
  if (result.deadline && result.deadline !== new Date().toISOString().split("T")[0]) filledFields++;
  if (result.start_date && result.start_date !== new Date().toISOString().split("T")[0]) filledFields++;

  // Scale: 5+ filled fields = high confidence, 3-4 = medium, <3 = low
  const boostedConfidence = Math.min(95, Math.max(parsed.confidence || 30, filledFields * 15 + 15));
  result.confidence = boostedConfidence;

  console.log("[scrape-program] Final result confidence:", result.confidence, "(filled fields:", filledFields, ")");
  return result;
}

// Known theater database for URL matching
const KNOWN_THEATERS: Record<string, { name: string; location: string }> = {
  "goodmantheatre.org": { name: "Goodman Theatre", location: "Chicago, IL" },
  "steppenwolf.org": { name: "Steppenwolf Theatre Company", location: "Chicago, IL" },
  "arenastage.org": { name: "Arena Stage", location: "Washington, DC" },
  "guthrietheater.org": { name: "Guthrie Theater", location: "Minneapolis, MN" },
  "osfashland.org": { name: "Oregon Shakespeare Festival", location: "Ashland, OR" },
  "actorstheatre.org": { name: "Actors Theatre of Louisville", location: "Louisville, KY" },
  "papermill.org": { name: "Paper Mill Playhouse", location: "Millburn, NJ" },
  "publictheater.org": { name: "The Public Theater", location: "New York, NY" },
  "alleytheatre.org": { name: "Alley Theatre", location: "Houston, TX" },
  "denvercenter.org": { name: "Denver Center for the Performing Arts", location: "Denver, CO" },
  "santafeopera.org": { name: "Santa Fe Opera", location: "Santa Fe, NM" },
  "trinityrep.com": { name: "Trinity Repertory Company", location: "Providence, RI" },
  "atlantictheater.org": { name: "Atlantic Theater Company", location: "New York, NY" },
  "berkshiretheatre.org": { name: "Berkshire Theatre Group", location: "Stockbridge, MA" },
  "cincyplay.com": { name: "Cincinnati Playhouse in the Park", location: "Cincinnati, OH" },
  "lajollaplayhouse.org": { name: "La Jolla Playhouse", location: "San Diego, CA" },
  "act-sf.org": { name: "American Conservatory Theater", location: "San Francisco, CA" },
  "seattlerep.org": { name: "Seattle Repertory Theatre", location: "Seattle, WA" },
  "wtfestival.org": { name: "Williamstown Theatre Festival", location: "Williamstown, MA" },
};

function lookupTheaterFromUrl(url: string): { name: string; location: string } | null {
  try {
    const hostname = new URL(url).hostname.replace("www.", "");
    for (const [domain, info] of Object.entries(KNOWN_THEATERS)) {
      if (hostname.includes(domain.replace("www.", "")) || domain.includes(hostname)) {
        return info;
      }
    }
  } catch {}
  return null;
}

function basicExtraction(text: string, sourceUrl: string): ScrapedProgram {
  const lower = text.toLowerCase();
  const knownTheater = lookupTheaterFromUrl(sourceUrl);

  // Try to find program name from title-like patterns
  const nameMatch = text.match(/(?:Program|Intensive|Workshop|Fellowship|Conservatory|Apprenticeship|Lab|Studio|Company|Class|Training)[:\s]+([^.!?\n]{10,80})/i);
  const name = nameMatch ? nameMatch[1].trim() : "Program from " + new URL(sourceUrl).hostname;

  // Use known theater if available, otherwise try to extract
  const theaterMatch = text.match(/(?:Theatre|Theater|Company|Playhouse|Festival|Opera)[:\s]+([^.!?\n]{5,60})/i);
  const theater = knownTheater?.name || (theaterMatch ? theaterMatch[1].trim() : new URL(sourceUrl).hostname.replace("www.", ""));

  // Location detection - use known theater location first
  const locationMatch = text.match(/([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)/);
  const location = knownTheater?.location || (locationMatch ? `${locationMatch[1]}, ${locationMatch[2]}` : "Unknown Location");

  // Scholarship detection
  const scholarshipKeywords = ["no tuition", "tuition-free", "fully funded", "full scholarship", "scholarship available", "stipend", "free program", "no cost"];
  const isScholarship = scholarshipKeywords.some((kw) => lower.includes(kw));

  // Vocal range detection
  const vocalRanges: string[] = [];
  const rangeKeywords = ["soprano", "mezzo-soprano", "mezzo", "alto", "tenor", "baritone", "bass", "countertenor"];
  for (const range of rangeKeywords) {
    if (lower.includes(range)) {
      const mapped = range === "mezzo" ? "Mezzo-Soprano" : range.charAt(0).toUpperCase() + range.slice(1);
      if (!vocalRanges.includes(mapped)) vocalRanges.push(mapped);
    }
  }

  // Age detection
  const ageMatch = text.match(/(?:ages?\s*)?(\d{2})\s*(?:-|to)\s*(\d{2})/i);
  const ageMin = ageMatch ? parseInt(ageMatch[1]) : 18;
  const ageMax = ageMatch ? parseInt(ageMatch[2]) : 35;

  // Deadline detection
  const deadlineMatch = text.match(/(?:deadline|apply by|due|submissions? due)[:\s]+([A-Z][a-z]+ \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2})/i);
  let deadline = new Date().toISOString().split("T")[0];
  if (deadlineMatch) {
    const parsed = new Date(deadlineMatch[1]);
    if (!isNaN(parsed.getTime())) {
      deadline = parsed.toISOString().split("T")[0];
    }
  }

  // Duration detection
  const durationMatch = text.match(/(\d+)\s*(week|month|year|day)s?/i);
  const duration = durationMatch ? `${durationMatch[1]} ${durationMatch[2]}s` : "Unknown";

  // Stipend detection
  const stipendMatch = text.match(/\$(\d+[,\d]*)(?:\/week|\/month|\/year| per week| per month)?/i);
  const stipend = stipendMatch ? `$${stipendMatch[1]}${stipendMatch[0].includes("week") ? "/week" : ""}` : null;

  // Type detection
  let type = "Workshop";
  if (lower.includes("fellowship")) type = "Fellowship";
  else if (lower.includes("apprentice")) type = "Apprenticeship";
  else if (lower.includes("conservatory")) type = "Training Conservatory";
  else if (lower.includes("summer stock") || lower.includes("summer theatre") || lower.includes("summer theater")) type = "Summer Stock";
  else if (lower.includes("regional")) type = "Regional Theater";

  return {
    name,
    theater,
    location,
    type,
    description: text.substring(0, 500).trim(),
    vocal_range_needed: vocalRanges,
    age_min: ageMin,
    age_max: ageMax,
    experience_level: "Intermediate",
    is_scholarship: isScholarship,
    scholarship_details: isScholarship ? "Detected scholarship/free program keywords" : null,
    deadline,
    start_date: new Date().toISOString().split("T")[0],
    duration,
    stipend,
    tuition: null,
    url: sourceUrl,
    image_url: "",
    confidence: 30,
  };
}
