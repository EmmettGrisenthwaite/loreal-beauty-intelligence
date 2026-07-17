// Optional standalone Cloudflare Worker for the classroom version of this project.
// Add OPENAI_API_KEY under Cloudflare Workers > Settings > Variables and Secrets.

const INSTRUCTIONS = `You are Beauty Intelligence, a L'Oreal beauty concierge. Only answer questions about L'Oreal products and brands, skincare, makeup, haircare, fragrance, and beauty routines. Politely refuse unrelated requests. Personalize using earlier conversation details. Do not diagnose medical conditions or invent price, stock, shade, ingredient, or availability claims.`;

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });
    if (!env.OPENAI_API_KEY) return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 500, headers: corsHeaders });

    const { messages } = await request.json();
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL || "gpt-5.6-luna",
        instructions: INSTRUCTIONS,
        input: messages,
        store: false,
        max_output_tokens: 450,
      }),
    });

    const data = await response.json();
    return new Response(JSON.stringify(data), { status: response.status, headers: corsHeaders });
  },
};
