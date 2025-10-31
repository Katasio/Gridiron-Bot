import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/nfl/summary?event=401547405
 * Tries ESPN public endpoints; falls back to cdn.espn.com core JSON which contains gamepackageJSON
 */
function sanitizeEventId(raw: string | null): string | null {
  if (!raw) return null;
  const id = decodeURIComponent(raw).match(/\d+/)?.[0] ?? null;
  return id;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const eventId = sanitizeEventId(searchParams.get("event"));
  if (!eventId) {
    return NextResponse.json(
      { error: "Missing or invalid ?event id (numeric ESPN event id required)" },
      { status: 400 }
    );
  }

  // Preferred public endpoints first; many IDs work here
  const candidates = [
    {
      kind: "summary-v2",
      url: `https://site.api.espn.com/apis/v2/sports/football/nfl/summary?event=${eventId}`,
      extract: (json: any) => json, // already the summary shape
    },
    {
      kind: "summary-site-v2",
      url: `https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=${eventId}`,
      extract: (json: any) => json,
    },
    // CDN fallbacks (very reliable) – return wrapper with gamepackageJSON
    {
      kind: "cdn-game",
      url: `https://cdn.espn.com/core/nfl/game?gameId=${eventId}&xhr=1&render=false`,
      extract: (json: any) => json?.gamepackageJSON ?? null,
    },
    {
      kind: "cdn-boxscore",
      url: `https://cdn.espn.com/core/nfl/boxscore?gameId=${eventId}&xhr=1&render=false`,
      extract: (json: any) => json?.gamepackageJSON ?? null,
    },
  ];

  let lastStatus = 0;
  let lastSnippet = "";
  let lastKind = "";

  for (const c of candidates) {
    try {
      const res = await fetch(c.url, {
        headers: { Accept: "application/json" },
        // keep it fresh; box scores can update quickly
        cache: "no-store",
      });
      const ct = res.headers.get("content-type")?.toLowerCase() ?? "";
      lastStatus = res.status;
      lastKind = c.kind;

      if (!res.ok) {
        const txt = await res.text();
        lastSnippet = txt.slice(0, 200);
        // try next candidate
        continue;
      }

      // Some CDN responses return JSON with text/html content-type; handle both
      const body = ct.includes("json") ? await res.json() : JSON.parse(await res.text());
      const extracted = c.extract(body);

      if (extracted) {
        // Normalize output shape to { _source, data: <gamepackageJSON or summary> }
        return NextResponse.json({ _source: c.kind, data: extracted });
      } else {
        lastSnippet = JSON.stringify(body).slice(0, 200);
      }
    } catch (e: any) {
      lastSnippet = e?.message ?? String(e);
      continue;
    }
  }

  return NextResponse.json(
    {
      error: "No summary/boxscore found on ESPN public endpoints for this event.",
      eventId,
      lastStatus,
      lastKind,
      lastSnippet,
    },
    { status: lastStatus || 404 }
  );
}
