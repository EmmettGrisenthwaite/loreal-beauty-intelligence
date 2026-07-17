const STORAGE_KEY = "loreal-beauty-intelligence-history";
const WELCOME_MESSAGE = {
  role: "assistant",
  content:
    "Welcome to Beauty Intelligence. Tell me what you want to solve, the finish you love, or the routine you already use - and I will help you find a thoughtful L'Oreal match.",
};

const messagesElement = document.querySelector("#messages");
const latestQuestionElement = document.querySelector("#latest-question");
const statusElement = document.querySelector("#status");
const formElement = document.querySelector("#chat-form");
const inputElement = document.querySelector("#beauty-question");
const sendButton = document.querySelector("#send-button");
const clearButton = document.querySelector("#clear-chat");
const promptButtons = document.querySelectorAll("#quick-prompts button");

let messages = loadHistory();

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved)) {
      const valid = saved.filter(
        (message) =>
          (message?.role === "user" || message?.role === "assistant") &&
          typeof message.content === "string",
      );
      if (valid.length) return valid.slice(-24);
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return [WELCOME_MESSAGE];
}

function saveHistory() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
}

function renderMessages() {
  messagesElement.replaceChildren();
  for (const message of messages) {
    const article = document.createElement("article");
    article.className = `message ${message.role}`;

    const label = document.createElement("span");
    label.className = "message-label";
    label.textContent = message.role === "assistant" ? "BEAUTY INTELLIGENCE" : "YOU";

    const content = document.createElement("p");
    content.textContent = message.content;

    article.append(label, content);
    messagesElement.append(article);
  }
  messagesElement.scrollTop = messagesElement.scrollHeight;
}

function rememberedName() {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const match = message.content.match(/\b(?:my name is|i'm|i am)\s+([a-z][a-z'-]{1,24})\b/i);
    if (match) return match[1];
  }
  return null;
}

function demoReply(question) {
  const normalized = question.toLowerCase();
  const name = rememberedName();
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

function sendMessage(question) {
  const trimmed = question.trim();
  if (!trimmed) return;

  messages.push({ role: "user", content: trimmed });
  latestQuestionElement.textContent = trimmed;
  inputElement.value = "";
  sendButton.disabled = true;
  statusElement.textContent = "Curating your answer...";
  renderMessages();

  const reply = demoReply(trimmed);
  window.setTimeout(() => {
    messages.push({ role: "assistant", content: reply });
    messages = messages.slice(-24);
    statusElement.textContent = "Curated demo guidance";
    renderMessages();
    saveHistory();
  }, 250);
}

formElement.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(inputElement.value);
});

inputElement.addEventListener("input", () => {
  sendButton.disabled = !inputElement.value.trim();
});

clearButton.addEventListener("click", () => {
  messages = [WELCOME_MESSAGE];
  latestQuestionElement.textContent = "Start with a goal, concern, or favorite finish.";
  statusElement.textContent = "Ready to personalize";
  localStorage.removeItem(STORAGE_KEY);
  renderMessages();
});

for (const button of promptButtons) {
  button.addEventListener("click", () => sendMessage(button.textContent || ""));
}

const previousQuestion = [...messages].reverse().find((message) => message.role === "user");
if (previousQuestion) latestQuestionElement.textContent = previousQuestion.content;
renderMessages();
