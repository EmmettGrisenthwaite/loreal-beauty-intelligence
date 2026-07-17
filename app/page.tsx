"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const WELCOME_MESSAGE: ChatMessage = {
  role: "assistant",
  content:
    "Welcome to Beauty Intelligence. Tell me what you want to solve, the finish you love, or the routine you already use - and I will help you find a thoughtful L'Oreal match.",
};

const QUICK_PROMPTS = [
  "Build a simple morning skincare routine",
  "Help me find a natural-finish foundation",
  "Create a routine for dry, color-treated hair",
  "Which L'Oreal fragrances feel warm and elegant?",
];

const STORAGE_KEY = "loreal-beauty-intelligence-history";

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [latestQuestion, setLatestQuestion] = useState("Start with a goal, concern, or favorite finish.");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState("Ready to personalize");
  const [hasLoadedHistory, setHasLoadedHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ChatMessage[];
          const validHistory = parsed.filter(
            (message) =>
              (message.role === "user" || message.role === "assistant") &&
              typeof message.content === "string",
          );
          if (validHistory.length > 0) {
            setMessages(validHistory.slice(-24));
            const previousQuestion = [...validHistory]
              .reverse()
              .find((message) => message.role === "user");
            if (previousQuestion) setLatestQuestion(previousQuestion.content);
          }
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      } finally {
        setHasLoadedHistory(true);
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!hasLoadedHistory) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, hasLoadedHistory]);

  async function sendMessage(question: string) {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isLoading) return;

    const nextHistory: ChatMessage[] = [
      ...messages,
      { role: "user", content: trimmedQuestion },
    ].slice(-12);

    setMessages(nextHistory);
    setLatestQuestion(trimmedQuestion);
    setInput("");
    setIsLoading(true);
    setStatus("Curating your answer...");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextHistory }),
      });
      const data = (await response.json()) as {
        reply?: string;
        mode?: "ai" | "demo";
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(data.error || "The beauty guide could not respond.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: data.reply as string },
      ]);
      setStatus(data.mode === "ai" ? "Personalized by AI" : "Curated demo guidance");
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            "I could not reach the beauty service just now. Please try again in a moment - your conversation is saved on this device.",
        },
      ]);
      setStatus("Connection paused");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function clearConversation() {
    setMessages([WELCOME_MESSAGE]);
    setLatestQuestion("Start with a goal, concern, or favorite finish.");
    setStatus("Ready to personalize");
    window.localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <main>
      <section className="hero" id="chat">
        <header className="site-header">
          <a className="brand" href="#chat" aria-label="L'Oreal Paris Beauty Intelligence home">
            <img
              src="/loreal-logo.png"
              alt="L'Oreal Paris"
              width={500}
              height={91}
            />
            <span>Beauty Intelligence</span>
          </a>
          <nav aria-label="Primary navigation">
            <a href="#approach">How it works</a>
            <a href="#resources">Resources</a>
          </nav>
        </header>

        <div className="hero-grid">
          <div className="intro-copy">
            <p className="eyebrow">PERSONALIZED BEAUTY, CONSIDERED</p>
            <h1>Your beauty,<br />decoded.</h1>
            <p className="lede">
              Discover products and routines across skincare, makeup, haircare,
              and fragrance - guided by your goals, preferences, and pace.
            </p>
            <div className="category-row" aria-label="Supported beauty categories">
              <span>01 Skincare</span>
              <span>02 Makeup</span>
              <span>03 Haircare</span>
              <span>04 Fragrance</span>
            </div>
          </div>

          <section className="chat-card" aria-label="L'Oreal beauty chatbot">
            <div className="chat-topbar">
              <div>
                <p>YOUR BEAUTY CONCIERGE</p>
                <span className="status"><i aria-hidden="true" />{status}</span>
              </div>
              <button className="text-button" type="button" onClick={clearConversation}>
                New conversation
              </button>
            </div>

            <div className="latest-question">
              <span>LATEST QUESTION</span>
              <p>{latestQuestion}</p>
            </div>

            <div className="messages" aria-live="polite" aria-busy={isLoading}>
              {messages.map((message, index) => (
                <article className={`message ${message.role}`} key={`${message.role}-${index}`}>
                  <span className="message-label">
                    {message.role === "assistant" ? "BEAUTY INTELLIGENCE" : "YOU"}
                  </span>
                  <p>{message.content}</p>
                </article>
              ))}
              {isLoading && (
                <article className="message assistant typing" role="status">
                  <span className="message-label">BEAUTY INTELLIGENCE</span>
                  <p><span /><span /><span /><b className="sr-only">Preparing your answer</b></p>
                </article>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="quick-prompts" aria-label="Suggested questions">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  onClick={() => void sendMessage(prompt)}
                  disabled={isLoading}
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form className="composer" onSubmit={handleSubmit}>
              <label className="sr-only" htmlFor="beauty-question">Ask your beauty question</label>
              <input
                id="beauty-question"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about a product, routine, or beauty goal..."
                autoComplete="off"
                maxLength={500}
                disabled={isLoading}
              />
              <button type="submit" disabled={isLoading || !input.trim()} aria-label="Send question">
                Send <span aria-hidden="true">-&gt;</span>
              </button>
            </form>
            <p className="disclaimer">
              Beauty guidance only. Always follow product labels and patch-test when appropriate.
            </p>
          </section>
        </div>
      </section>

      <section className="approach" id="approach">
        <p className="eyebrow">A MORE USEFUL CONVERSATION</p>
        <div className="approach-heading">
          <h2>Advice that remembers<br />what matters.</h2>
          <p>
            The guide carries your preferences through the conversation, keeps your
            latest question visible, and stays focused on L&apos;Oreal beauty products and routines.
          </p>
        </div>
        <div className="feature-grid">
          <article><span>01</span><h3>Tell us your goal</h3><p>Share your skin type, hair texture, desired finish, or fragrance mood.</p></article>
          <article><span>02</span><h3>Refine together</h3><p>Continue the conversation without repeating names, needs, or earlier details.</p></article>
          <article><span>03</span><h3>Leave with a plan</h3><p>Get an ordered routine, product ideas, and practical use notes.</p></article>
        </div>
      </section>

      <footer id="resources">
        <div className="footer-brand">
          <img src="/loreal-logo.png" alt="L'Oreal Paris" width={500} height={91} loading="lazy" />
          <p>An educational AI chatbot concept. Not an official L&apos;Oreal service.</p>
        </div>
        <div className="resource-links">
          <p>PROJECT RESOURCES</p>
          <a href="https://github.com/GCA-Classroom/08-prj-loreal-chatbot/codespaces" target="_blank" rel="noreferrer">Starter Codespace <span>↗</span></a>
          <a href="https://www.futurebrand.com/our-work/loreal" target="_blank" rel="noreferrer">Brand identity study <span>↗</span></a>
          <a href="https://hello.monotype.com/rs/800-DWE-978/images/BrandReview_LOREAL.pdf" target="_blank" rel="noreferrer">Typography review <span>↗</span></a>
          <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">OpenAI API keys <span>↗</span></a>
          <a href="https://www.cloudflare.com/" target="_blank" rel="noreferrer">Cloudflare <span>↗</span></a>
        </div>
        <p className="copyright">© 2026 BEAUTY INTELLIGENCE</p>
      </footer>
    </main>
  );
}
