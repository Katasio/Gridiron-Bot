import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
// Make sure this route never gets cached by platform CDNs.
export const dynamic = "force-dynamic";

type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

// --- Small helpers ----------------------------------------------------------
function env(name: string, fallback?: string) {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  ms = 30_000
): Promise<Response> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
}

// Clamp the chat history so we don’t send absurd payloads.
function clampMessages(msgs: ChatMsg[], max = 18): ChatMsg[] {
  if (!Array.isArray(msgs)) return [];
  return msgs.slice(-max);
}

// --- Providers --------------------------------------------------------------
async function tryOllama(messages: ChatMsg[]) {
  const base = env("OLLAMA_BASE_URL", "http://localhost:11434")!;
  const model = env("OLLAMA_MODEL", "llama3")!;
  const url = `${base.replace(/\/$/, "")}/api/chat`;

  const res = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        options: { temperature: 0.3 },
      }),
    },
    25_000
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama ${res.status}: ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  const reply =
    data?.message?.content ??
    data?.message ??
    data?.response ??
    "";

  if (!reply) throw new Error("Ollama returned empty reply.");
  return { reply: String(reply), provider: "ollama" as const };
}

async function tryOpenAI(messages: ChatMsg[]) {
  const key = env("open ai key");
  if (!key) throw new Error("Missing OPENAI_API_KEY.");

  const model = env("OPENAI_MODEL", "gpt-4o-mini")!;
  const r = await fetchWithTimeout(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
      }),
    },
    25_000
  );

  if (!r.ok) {
    const t = await r.text();
    throw new Error(`OpenAI ${r.status}: ${t.slice(0, 300)}`);
  }

  const json = await r.json();
  const reply = json?.choices?.[0]?.message?.content ?? "";
  if (!reply) throw new Error("OpenAI returned empty reply.");
  return { reply: String(reply), provider: "openai" as const };
}

// --- Route handlers ---------------------------------------------------------
export async function OPTIONS() {
  // Helpful for local dev or embedding later.
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const raw = (body?.messages ?? []) as ChatMsg[];
    const messages = clampMessages(raw);

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Body must include { messages: ChatMsg[] }" },
        { status: 400 }
      );
    }

    // In production (Vercel), default to OpenAI only.
    const isProd = !!process.env.VERCEL;
    const defaultOrder = isProd ? "openai" : "ollama,openai";

    const order = (env("PROVIDER_ORDER", defaultOrder)!)
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    let lastErr: unknown = null;

    for (const p of order) {
      try {
        if (p === "ollama") {
          const ok = await tryOllama(messages);
          return NextResponse.json(ok, {
            headers: { "Cache-Control": "no-store" },
          });
        }
        if (p === "openai") {
          const ok = await tryOpenAI(messages);
          return NextResponse.json(ok, {
            headers: { "Cache-Control": "no-store" },
          });
        }
      } catch (e) {
        lastErr = e;
        // continue to next provider
      }
    }

    return NextResponse.json(
      {
        error: "All providers failed.",
        details:
          lastErr instanceof Error ? lastErr.message : String(lastErr ?? ""),
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return NextResponse.json(
      { error: "Chat route crashed", details: `${e}` },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
