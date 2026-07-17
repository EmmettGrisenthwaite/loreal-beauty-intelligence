import { NextResponse } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const BEAUTY_INSTRUCTIONS = `You are Beauty Intelligence, a warm, polished L'Oreal beauty concierge.
Only answer questions about L'Oreal Group products and brands, beauty routines, skincare, makeup, haircare, fragrance, and closely related beauty topics.
If a request is unrelated, politely say you can only help with L'Oreal beauty products, routines, and recommendations, then invite a beauty question. Do not answer the unrelated request.
Personalize advice using details already shared in the conversation, including the user's name, preferences, sensitivities, budget, desired finish, and past questions.
Ask at most one useful follow-up question when essential. Otherwise give a concise, ordered recommendation.
Never invent certainty about current price, stock, shade matching, ingredients, or regional availability. Encourage checking the local product page and label.
Do not diagnose or treat medical conditions. For persistent irritation or health concerns, recommend a qualified clinician. Suggest patch-testing when relevant.
Keep the tone expert, encouraging, inclusive, and never pushy. Use short paragraphs or compact numbered steps.`;

function isMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0 &&
    message.content.length <= 1200
  );
}

function latestUserMessage(messages: ChatMessage[]) {
  return [...messages].reverse().find((message) => message.role === "user")?.content || "";
}

function rememberedName(messages: ChatMessage[]) {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const match = message.content.match(/\b(?:my name is|i'm|i am)\s+([a-z][a-z'-]{1,24})\b/i);
    if (match) return match[1];
  }
  return null;
}

function demoReply(messages: ChatMessage[]) {
  const question = latestUserMessage(messages);
  const normalized = question.toLowerCase();
  const name = rememberedName(messages);
  const greeting = name ? `${name}, ` : "";
  const beautyTerms = /beauty|l['’]?oreal|skin|cleanser|serum|moistur|spf|sunscreen|makeup|foundation|concealer|mascara|lip|blush|hair|shampoo|conditioner|curl|frizz|color-treated|fragrance|perfume|scent|routine|product|shade|dry|oily|sensitive|glow|matte/i;

  if (/what(?:'s| is) my name|remember my name/i.test(question)) {
    return name
      ? `Your name is ${name}. I will keep that in mind as we refine your beauty routine.`
      : "You have not shared your name yet. Tell me what you would like me to call you, along with the beauty goal you want to work on.";
  }
  if (!beautyTerms.test(question)) {
    return "I am here specifically for L'Oreal beauty products, routines, and recommendations, so I cannot help with that topic. Ask me about skincare, makeup, haircare, or fragrance and I will be glad to help.";
  }
  if (/fragrance|perfume|scent/.test(normalized)) {
    return `${greeting}for a warm, elegant direction, explore amber, vanilla, and white-floral profiles such as Lancôme La Vie Est Belle or YSL Libre within the L'Oreal portfolio. For something airier, look toward citrus, clean musk, or lighter florals. Test on skin, give it 20-30 minutes, and compare no more than three scents at once. Do you prefer sweet, fresh, woody, or floral?`;
  }
  if (/hair|shampoo|conditioner|curl|frizz|color-treated/.test(normalized)) {
    return `${greeting}start with a gentle, color-care cleanse such as an EverPure shampoo, follow with the matching conditioner, then use a small amount of Elvive Extraordinary Oil through damp mid-lengths and ends. Add a weekly mask only if your hair still feels dry. Keep water lukewarm and limit high heat to help preserve color and softness.`;
  }
  if (/makeup|foundation|concealer|mascara|lip|blush|shade|matte|finish/.test(normalized)) {
    return `${greeting}for a natural base, begin with hydrated skin, then apply L'Oreal Paris True Match in thin layers from the center of the face outward. Match shade along the jaw in daylight and confirm both depth and undertone. Add True Match concealer only where needed, then finish with a light touch of mascara or blush so the skin still looks like skin.`;
  }
  if (/skin|cleanser|serum|moistur|spf|sunscreen|dry|oily|sensitive|glow|routine/.test(normalized)) {
    return `${greeting}keep the routine simple: 1) use a gentle cleanser, 2) choose one targeted serum such as Revitalift Hyaluronic Acid for hydration, 3) seal with a moisturizer, and 4) finish every morning with broad-spectrum SPF 30 or higher. Add only one new product at a time and patch-test if you are sensitive. What is your skin type and main goal?`;
  }
  return `${greeting}I can help narrow this down. Tell me which category you mean - skincare, makeup, haircare, or fragrance - plus the result you want and one preference, such as finish, texture, sensitivity, or budget.`;
}

function extractOutputText(data: unknown) {
  if (!data || typeof data !== "object") return "";
  const response = data as {
    output_text?: string;
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };
  if (response.output_text) return response.output_text;
  return (response.output || [])
    .flatMap((item) => item.content || [])
    .filter((item) => item.type === "output_text" && item.text)
    .map((item) => item.text)
    .join("\n");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { messages?: unknown };
    if (!Array.isArray(body.messages)) {
      return NextResponse.json({ error: "A messages array is required." }, { status: 400 });
    }
    const messages = body.messages.filter(isMessage).slice(-12);
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return NextResponse.json({ error: "A user question is required." }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ reply: demoReply(messages), mode: "demo" });
    }

    const apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.6-luna",
        instructions: BEAUTY_INSTRUCTIONS,
        input: messages,
        store: false,
        max_output_tokens: 450,
      }),
    });
    const data = await apiResponse.json();
    if (!apiResponse.ok) {
      console.error("OpenAI request failed", apiResponse.status);
      return NextResponse.json({ error: "The beauty service is temporarily unavailable." }, { status: 502 });
    }
    const reply = extractOutputText(data);
    if (!reply) {
      return NextResponse.json({ error: "The beauty service returned an empty response." }, { status: 502 });
    }
    return NextResponse.json({ reply, mode: "ai" });
  } catch {
    return NextResponse.json({ error: "The request could not be processed." }, { status: 400 });
  }
}
