"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils"; // if you have a cn helper; else remove cn and className can be a string
// import GameSheet from "@/components/game-sheet"; // optional if you're keeping the sheet modal

type NormEvent = {
  id: string;
  date: string;
  status: string;
  network: string;
  venue: string;
  away: { id: string; name: string; abbr: string; logo: string; score: string };
  home: { id: string; name: string; abbr: string; logo: string; score: string };
};

type Resp = {
  date: string;      // YYYYMMDD
  events: NormEvent[];
  raw?: any;
};

function toYYYYMMDD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function showDateLabel(yyyymmdd: string) {
  if (!/^\d{8}$/.test(yyyymmdd)) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

export default function SchedulePage() {
  const [dateStr, setDateStr] = React.useState<string>(() => toYYYYMMDD(new Date()));
  const [data, setData] = React.useState<Resp | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  // calendar state
  const [calOpen, setCalOpen] = React.useState(false);
  const dateObj = React.useMemo(() => {
    const y = Number(dateStr.slice(0, 4));
    const m = Number(dateStr.slice(4, 6)) - 1;
    const d = Number(dateStr.slice(6, 8));
    return new Date(y, m, d);
  }, [dateStr]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch(`/api/nfl/scoreboard?date=${dateStr}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Scoreboard ${res.status}`);
      const j = (await res.json()) as Resp;
      setData(j);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load schedule");
    } finally {
      setLoading(false);
    }
  }, [dateStr]);

  // initial load
  React.useEffect(() => { load(); }, [load]);

  // auto-refresh every 60s
  React.useEffect(() => {
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [load]);

  // Optional modal state if using GameSheet
  // const [sheetOpen, setSheetOpen] = React.useState(false);
  // const [activeEventId, setActiveEventId] = React.useState<string | null>(null);
  // const openSheet = (id: string) => { setActiveEventId(id); setSheetOpen(true); };

  return (
    <div className="app-container py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">🏈 NFL Schedule & Scores</h1>
          <p className="text-muted-foreground text-sm">
            Pick a date to view that day’s games. Auto-refreshes every minute.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Calendar popover */}
          <Popover open={calOpen} onOpenChange={setCalOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="input-soft min-w-[170px] justify-between">
                <span>{showDateLabel(dateStr)}</span>
                <span className="text-xs text-muted-foreground">Open calendar</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="p-0 w-auto" align="end">
              <Calendar
                mode="single"
                selected={dateObj}
                onSelect={(d) => {
                  if (!d) return;
                  setDateStr(toYYYYMMDD(d));
                  setCalOpen(false);
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          <Button className="btn-soft" onClick={load} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
      </div>

      <Separator className="my-6" />

      {/* Status */}
      {err && <div className="text-sm text-destructive mb-4">{err}</div>}
      {!err && loading && <div className="text-sm text-muted-foreground mb-4">Loading…</div>}

      {/* Empty */}
      {!loading && !err && data?.events?.length === 0 && (
        <div className="text-sm text-muted-foreground">No games for {showDateLabel(dateStr)}.</div>
      )}

      {/* Grid of games */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {(data?.events ?? []).map((ev) => (
          <Card
            key={ev.id}
            className="card-soft cursor-pointer hover:scale-[1.01] transition-transform"
            // onClick={() => openSheet(ev.id)} // re-enable if using GameSheet
          >
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="text-xs text-muted-foreground">
                {ev.status}
                {ev.venue ? ` • ${ev.venue}` : ""} {ev.network ? `• ${ev.network}` : ""}
              </div>

              {/* Teams with logos */}
              <div className="space-y-3">
                <TeamRow side="away" name={ev.away.name} abbr={ev.away.abbr} logo={ev.away.logo} score={ev.away.score} />
                <TeamRow side="home" name={ev.home.name} abbr={ev.home.abbr} logo={ev.home.logo} score={ev.home.score} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sheet (optional) */}
      {/* <GameSheet open={sheetOpen} onOpenChange={setSheetOpen} eventId={activeEventId} /> */}
    </div>
  );
}

function TeamRow({
  side,
  name,
  abbr,
  logo,
  score,
}: {
  side: "home" | "away";
  name: string;
  abbr: string;
  logo: string;
  score: string;
}) {
  // fallback: initials badge if logo missing
  const initials = React.useMemo(() => {
    const src = abbr || name;
    return (src || "??").slice(0, 3).toUpperCase();
  }, [abbr, name]);

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={`${abbr} logo`} className="size-8 rounded-md border border-border object-contain bg-white" />
        ) : (
          <div className="size-8 rounded-md border border-border grid place-items-center bg-white text-xs font-semibold">
            {initials}
          </div>
        )}
        <div className="font-medium">
          {name} <span className="text-muted-foreground">({abbr})</span>
        </div>
      </div>
      <div className="text-lg font-semibold tabular-nums">{score}</div>
    </div>
  );
}
