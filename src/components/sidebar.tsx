"use client";

import Link from "next/link";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

export function Sidebar({ onQuickAsk }: { onQuickAsk: (q: string) => void }) {
  const quick = [
    "How do downs work?",
    "All scoring options",
    "Common penalties",
    "Popular run plays",
    "Popular pass plays",
    "What is Cover 2?",
    "What is an RPO?",
  ];

  return (
    <aside className="w-full lg:w-[320px] bg-white border border-neutral-200 rounded-2xl h-[78vh] shadow-sm">
      <ScrollArea className="p-5 h-full">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Learn</h2>
          <Button variant="ghost" asChild className="text-xs px-2 py-1">
            <Link href="/learn">Open →</Link>
          </Button>
        </div>
        <p className="text-sm text-neutral-600 mb-4">
          Tap a topic to auto-fill the chat.
        </p>
        <Separator className="mb-4 bg-neutral-200" />
        <div className="grid grid-cols-1 gap-2">
          {quick.map((q) => (
            <Button
              variant="outline"
              key={q}
              onClick={() => onQuickAsk(q)}
              className="justify-start h-10 border-neutral-300 text-neutral-800 hover:bg-neutral-50"
            >
              {q}
            </Button>
          ))}
        </div>
      </ScrollArea>
    </aside>
  );
}
