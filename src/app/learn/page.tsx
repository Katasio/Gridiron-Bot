"use client";

import { useMemo, useState } from "react";
import Fuse from "fuse.js";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { LearnCard } from "@/components/learn-card";
import { Search, ChevronLeft } from "lucide-react";

import { scoring } from "@/data/scoring";
import { downs } from "@/data/downs";
import { penalties } from "@/data/penalties";
import { plays } from "@/data/plays";
import { coverages } from "@/data/coverages";

export default function LearnPage() {
  const [search, setSearch] = useState("");

  const groups = useMemo(
    () => [
      { label: "Scoring", items: scoring },
      { label: "Downs", items: downs },
      { label: "Common Penalties", items: penalties },
      { label: "Popular Plays", items: plays },
      { label: "Coverages", items: coverages },
    ],
    []
  );

  const fuse = useMemo(
    () =>
      new Fuse(
        groups.flatMap((g) => g.items.map((it) => ({ ...it, group: g.label }))),
        { includeScore: true, threshold: 0.35, keys: ["title", "text", "group", "side"] }
      ),
    [groups]
  );

  const results = search ? fuse.search(search).slice(0, 12).map((r) => r.item) : [];

  return (
    <main className="min-h-screen py-6 sm:py-8">
      <div className="mx-auto w-full max-w-screen-2xl px-5 sm:px-8">
        <div className="flex items-center gap-2 mb-3">
          <Button variant="ghost" asChild className="text-sm px-2">
            <a href="/"><ChevronLeft className="w-4 h-4 mr-1" /> Back to Chat</a>
          </Button>
        </div>

        <Card className="bg-white border border-neutral-200 rounded-2xl shadow-sm">
          <CardContent className="p-5">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Fast Knowledge</h1>
            <p className="text-sm text-neutral-600">Search and browse football concepts quickly.</p>

            <Separator className="my-4 bg-neutral-200" />

            <div className="mb-4 flex gap-2">
              <Input
                placeholder="Search rules, plays, penalties, coverages…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-white border border-neutral-300 h-11"
              />
              <Button variant="secondary" onClick={() => setSearch(search)} className="h-11">
                <Search className="w-4 h-4 mr-1" /> Search
              </Button>
            </div>

            {results.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                <LearnCard heading="Results" items={results} />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {groups.map((g) => (
                <LearnCard key={g.label} heading={g.label} items={g.items} />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
