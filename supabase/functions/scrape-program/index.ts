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
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; TheatreMatchBot/1.0; +https://theatrematch.app)",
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

    // Extract visible text (strip HTML tags, scripts, styles)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 12000);

    console.log("[scrape-program] Extracted text length:", textContent.length);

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
  const prompt = `You are a theater program data extractor. Given the text content from a theater program webpage, extract the following information in JSON format. If a field is not found, use null or reasonable defaults.

Return ONLY valid JSON, no other text.

{
  "name": "Program name/title",
  "theater": "Theater company or organization name",
  "location": "City, State format (e.g., 'Chicago, IL')",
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

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "{}";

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
  return {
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
}

function basicExtraction(text: string, sourceUrl: string): ScrapedProgram {
  const lower = text.toLowerCase();

  // Try to find program name from title-like patterns
  const nameMatch = text.match(/(?:Program|Intensive|Workshop|Fellowship|Conservatory|Apprenticeship|Lab|Studio|Company)[:\s]+([^.!?\n]{10,80})/i);
  const name = nameMatch ? nameMatch[1].trim() : "Program from " + new URL(sourceUrl).hostname;

  // Try to find theater name
  const theaterMatch = text.match(/(?:Theatre|Theater|Company|Playhouse|Festival|Opera)[:\s]+([^.!?\n]{5,60})/i);
  const theater = theaterMatch ? theaterMatch[1].trim() : new URL(sourceUrl).hostname.replace("www.", "");

  // Location detection
  const locationMatch = text.match(/([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)/);
  const location = locationMatch ? `${locationMatch[1]}, ${locationMatch[2]}` : "Unknown Location";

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
