import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY") || "";

interface DirectoryResult {
  programs: Array<{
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
  }>;
  total_found: number;
  source_url: string;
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

    console.log("[scrape-directory] Fetching directory:", url);

    // Fetch the directory page
    let html: string;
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
      console.error("[scrape-directory] Failed to fetch URL:", err);
      return new Response(
        JSON.stringify({ error: "Failed to fetch the URL. The site may be blocking automated access." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract all links from the page
    const linkMatches = html.match(/<a[^>]+href="([^"]+)"[^>]*>/gi) || [];
    const baseUrl = new URL(url);
    const links: string[] = [];

    for (const match of linkMatches) {
      const hrefMatch = match.match(/href="([^"]+)"/i);
      if (!hrefMatch) continue;

      let href = hrefMatch[1];
      // Skip non-HTTP links, anchors, javascript
      if (href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("mailto:")) continue;

      // Resolve relative URLs
      try {
        href = new URL(href, baseUrl).href;
      } catch {
        continue;
      }

      // Only include same-domain links
      if (new URL(href).hostname !== baseUrl.hostname) continue;

      // Skip common non-content pages
      const skipPatterns = [
        "/login", "/signup", "/cart", "/checkout", "/account",
        "/search", "/cdn-cgi", "/wp-admin", "/wp-login", "/feed",
        "/rss", "/xmlrpc", "/tag/", "/category/", "/author/",
        "/page/", "?s=", "?search=", "#", ".jpg", ".png", ".gif",
        ".pdf", ".css", ".js", ".json",
      ];
      if (skipPatterns.some((p) => href.includes(p))) continue;

      if (!links.includes(href)) {
        links.push(href);
      }
    }

    console.log("[scrape-directory] Found", links.length, "links on the page");

    // Limit to 20 links to avoid overwhelming the API
    const linksToScrape = links.slice(0, 20);

    // Extract text from the directory page itself for context
    const pageText = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 8000);

    // Use DeepSeek to identify which links are program pages and extract data
    const programs = await extractProgramsFromDirectory(pageText, linksToScrape, url);

    const result: DirectoryResult = {
      programs,
      total_found: programs.length,
      source_url: url,
    };

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[scrape-directory] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function extractProgramsFromDirectory(
  pageText: string,
  links: string[],
  sourceUrl: string
): Promise<DirectoryResult["programs"]> {
  if (!DEEPSEEK_API_KEY) {
    console.log("[scrape-directory] No DeepSeek API key — returning empty");
    return [];
  }

  const linksList = links.map((l, i) => `${i + 1}. ${l}`).join("\n");

  const prompt = `You are a theater program directory analyzer. Given text from a theater directory/listing page and a list of links found on that page, identify which links point to individual theater training programs, apprenticeships, fellowships, summer stocks, or workshops.

For each program link you identify, extract the following information from the page text and the link URL itself. Return a JSON array of program objects.

IMPORTANT GUIDELINES:
- Only include links that clearly point to theater training/education programs (not general pages, about pages, ticket sales, etc.)
- If the page text doesn't have enough detail for a field, use null or reasonable defaults
- Infer theater name and location from the URL domain and page context
- Look for keywords: "training", "apprentice", "fellowship", "conservatory", "summer", "intensive", "workshop", "education", "young artist", "internship"

Return ONLY valid JSON array, no other text.

[
  {
    "name": "Program name/title",
    "theater": "Theater company name",
    "location": "City, State",
    "type": "One of: Summer Stock, Regional Theater, Training Conservatory, Apprenticeship, Workshop, Fellowship",
    "description": "Brief program description (1-2 sentences from the page text)",
    "vocal_range_needed": ["Array of vocal ranges: Soprano, Mezzo-Soprano, Alto, Tenor, Baritone, Bass, Countertenor"],
    "age_min": 18,
    "age_max": 35,
    "experience_level": "One of: Beginner, Intermediate, Advanced, Professional",
    "is_scholarship": false,
    "scholarship_details": null,
    "deadline": "YYYY-MM-DD or null",
    "start_date": "YYYY-MM-DD or null",
    "duration": "e.g., '10 weeks' or null",
    "stipend": "e.g., '$350/week' or null",
    "tuition": "e.g., '$5,000' or null",
    "url": "The full URL of the program page",
    "image_url": "",
    "confidence": 50
  }
]

Source URL: ${sourceUrl}

Page text content:
${pageText.substring(0, 6000)}

Links found on the page:
${linksList}`;

  console.log("[scrape-directory] Calling DeepSeek with", links.length, "links");

  const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: "You are a precise data extraction assistant. Return only valid JSON arrays." },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("[scrape-directory] DeepSeek API error:", response.status, errText);
    return [];
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "[]";
  console.log("[scrape-directory] DeepSeek response (first 300 chars):", content.substring(0, 300));

  try {
    const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(jsonStr);

    if (!Array.isArray(parsed)) {
      console.log("[scrape-directory] DeepSeek returned non-array, wrapping");
      return [];
    }

    // Boost confidence based on filled fields
    return parsed.map((p: any) => {
      let filledFields = 0;
      if (p.name && p.name !== "Untitled Program") filledFields++;
      if (p.theater && p.theater !== "Unknown Theater") filledFields++;
      if (p.location && p.location !== "Unknown Location") filledFields++;
      if (p.description && p.description.length > 20) filledFields++;
      if (p.vocal_range_needed?.length > 0) filledFields++;
      if (p.duration && p.duration !== "Unknown") filledFields++;
      if (p.stipend) filledFields++;
      if (p.deadline) filledFields++;

      const boostedConfidence = Math.min(95, Math.max(p.confidence || 30, filledFields * 15 + 15));

      return {
        name: p.name || "Untitled Program",
        theater: p.theater || "Unknown Theater",
        location: p.location || "Unknown Location",
        type: p.type || "Workshop",
        description: p.description || "",
        vocal_range_needed: p.vocal_range_needed || [],
        age_min: p.age_min || 18,
        age_max: p.age_max || 35,
        experience_level: p.experience_level || "Intermediate",
        is_scholarship: p.is_scholarship || false,
        scholarship_details: p.scholarship_details || null,
        deadline: p.deadline || new Date().toISOString().split("T")[0],
        start_date: p.start_date || new Date().toISOString().split("T")[0],
        duration: p.duration || "Unknown",
        stipend: p.stipend || null,
        tuition: p.tuition || null,
        url: p.url || "",
        image_url: p.image_url || "",
        confidence: boostedConfidence,
      };
    });
  } catch (err) {
    console.error("[scrape-directory] Failed to parse DeepSeek response:", err);
    return [];
  }
}
