"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  eventId: string | null;
};

type Box = {
  _mode?: "current" | "fallback";
  header?: any;
  competitors?: any[];
  leaders?: any[];
  teamStats?: any[];
  lastGames?: Array<{
    eventId: string;
    header: any;
    competitors: any[];
    leaders: any[];
    teamStats: any[];
  }>;
};

export default function GameSheet({ open, onOpenChange, eventId }: Props) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [box, setBox] = React.useState<Box | null>(null);

  React.useEffect(() => {
    if (!open || !eventId) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      setBox(null);
      try {
        // Try our summary API (shows live box if available,
        // otherwise last game summaries per team)
        const res = await fetch(`/api/nfl/summary?event=${eventId}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(
            `Summary fetch failed (${res.status}) ${txt?.slice(0, 120)}`
          );
        }
        const data = (await res.json()) as Box;
        if (!cancelled) setBox(data);
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Failed to load summary");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, eventId]);

  const renderTeamRow = (c: any, alignRight = false) => {
    const name =
      c?.team?.shortDisplayName ||
      c?.team?.displayName ||
      c?.team?.abbreviation ||
      "Team";
    const score = c?.score ?? "";
    const logo = c?.team?.logos?.[0]?.href ?? c?.team?.logo;
    return (
      <div
        className={`flex items-center gap-2 ${alignRight ? "justify-end" : ""}`}
      >
        {logo && !alignRight && (
          <img src={logo} alt={name} className="size-6 rounded-sm" />
        )}
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground ml-2">{score}</span>
        {logo && alignRight && (
          <img src={logo} alt={name} className="size-6 rounded-sm ml-2" />
        )}
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Game Details</SheetTitle>
          <SheetDescription>
            Live box score if available; otherwise last-game summaries per team.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {loading && (
            <div className="text-sm text-muted-foreground">Loading…</div>
          )}
          {error && (
            <div className="text-sm text-destructive break-words">
              {error}
              <div className="text-xs mt-1">
                (Planned feature — live box may only be available nearer to
                kickoff. We’ll fall back to each team’s last game.)
              </div>
            </div>
          )}

          {!loading && !error && box && (
            <>
              {/* Header teams */}
              {Array.isArray(box.competitors) && box.competitors.length >= 2 && (
                <div className="grid grid-cols-3 items-center">
                  <div>{renderTeamRow(box.competitors.find((c) => c.homeAway === "away"))}</div>
                  <div className="text-center text-sm text-muted-foreground">
                    {box.header?.competitions?.[0]?.status?.type?.shortDetail ??
                      ""}
                  </div>
                  <div className="flex justify-end">
                    {renderTeamRow(
                      box.competitors.find((c) => c.homeAway === "home"),
                      true
                    )}
                  </div>
                </div>
              )}

              <Separator />

              {/* Team stats (current or combined) */}
              {Array.isArray(box.teamStats) && box.teamStats.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">Team Stats</h3>
                  <div className="space-y-1">
                    {box.teamStats.map((s: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted-foreground">
                          {s.displayName ?? s.name}
                        </span>
                        <span className="font-medium">
                          {s.away ?? s.displayValue ?? ""}
                        </span>
                        <span className="font-medium">
                          {s.home ?? ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Leaders if present */}
              {Array.isArray(box.leaders) && box.leaders.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mt-4 mb-2">Leaders</h3>
                  <div className="space-y-2 text-sm">
                    {box.leaders.map((l: any, i: number) => (
                      <div key={i}>
                        <div className="text-muted-foreground">
                          {l?.name ?? l?.displayName ?? "Category"}
                        </div>
                        <div className="font-medium">
                          {l?.leaders?.[0]?.athlete?.displayName ??
                            l?.leaders?.[0]?.displayName ??
                            ""}
                          {l?.leaders?.[0]?.displayValue
                            ? ` — ${l.leaders[0].displayValue}`
                            : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fallback: last games per team */}
              {box._mode === "fallback" &&
                Array.isArray(box.lastGames) &&
                box.lastGames.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mt-4 mb-2">
                      Recent Games
                    </h3>
                    <div className="space-y-3">
                      {box.lastGames.map((g, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border p-3 bg-white/60"
                        >
                          <div className="text-xs text-muted-foreground mb-1">
                            Event {g.eventId}
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="font-medium">
                              {g.competitors?.[0]?.team?.shortDisplayName ??
                                g.competitors?.[0]?.team?.abbreviation ??
                                "Team"}{" "}
                              {g.competitors?.[0]?.score ?? ""}
                            </div>
                            <div className="font-medium">
                              {g.competitors?.[1]?.team?.shortDisplayName ??
                                g.competitors?.[1]?.team?.abbreviation ??
                                "Team"}{" "}
                              {g.competitors?.[1]?.score ?? ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
