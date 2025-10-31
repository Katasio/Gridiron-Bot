import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/nfl/scoreboard?date=YYYYMMDD
 * - If no date, default to today in ET (so it always matches the “current day” slate).
 * - Returns { date, events: [normalized], raw } so UI can use normalized safely.
 */

function formatYYYYMMDD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function todayET(): string {
  const now = new Date();
  // formatToParts trick to get ET wall-clock pieces
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const rec: Record<string, string> = {};
  parts.forEach((p) => (rec[p.type] = p.value));
  const dt = new Date(`${rec.month}/${rec.day}/${rec.year} 12:00:00`);
  return formatYYYYMMDD(dt);
}

function teamLogo(t: any): string {
  return (
    t?.logo ||
    t?.logos?.[0]?.href ||
    t?.logos?.[0]?.url ||
    ""
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date");
  const date = dateParam && /^\d{8}$/.test(dateParam) ? dateParam : todayET();

  const candidates = [
    "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard",
    "https://site.api.espn.com/apis/v2/sports/football/nfl/scoreboard",
  ].map((b) => `${b}?dates=${date}`);

  let raw: any = null;

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        next: { revalidate: 60 },
        headers: {
          "User-Agent": "Mozilla/5.0 (GridironCoach)",
          Accept: "application/json",
        },
      });
      if (res.ok) {
        raw = await res.json();
        break;
      }
    } catch {
      /* try next */
    }
  }

  if (!raw || !Array.isArray(raw?.events)) {
    return NextResponse.json(
      { error: "Failed to fetch ESPN scoreboard", date },
      { status: 404 }
    );
  }

  const normalized = raw.events.map((ev: any) => {
    const comp = ev?.competitions?.[0] ?? {};
    const v = comp?.venue?.fullName ?? "";
    const net =
      comp?.broadcasts?.[0]?.names?.[0] ??
      comp?.broadcasts?.[0]?.market ?? "";

    // order as [away, home]
    const comps = Array.isArray(comp?.competitors) ? comp.competitors.slice() : [];
    comps.sort((a: any, b: any) => (a.homeAway === "away" ? -1 : 1));
    const away = comps[0] ?? {};
    const home = comps[1] ?? {};

    const awayTeam = away?.team ?? {};
    const homeTeam = home?.team ?? {};

    return {
      id: String(ev?.id ?? comp?.id ?? ""),
      date: ev?.date ?? "",
      status:
        comp?.status?.type?.shortDetail ??
        comp?.status?.type?.name ??
        ev?.status?.type?.shortDetail ??
        "",
      network: net,
      venue: v,
      away: {
        id: awayTeam?.id ?? "",
        name: awayTeam?.displayName ?? awayTeam?.name ?? "",
        abbr: awayTeam?.abbreviation ?? "",
        logo: teamLogo(awayTeam),
        score: away?.score != null ? String(away.score) : "",
      },
      home: {
        id: homeTeam?.id ?? "",
        name: homeTeam?.displayName ?? homeTeam?.name ?? "",
        abbr: homeTeam?.abbreviation ?? "",
        logo: teamLogo(homeTeam),
        score: home?.score != null ? String(home.score) : "",
      },
    };
  });

  return NextResponse.json({ date, events: normalized, raw }, { status: 200 });
}
