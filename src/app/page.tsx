"use client";

import { useMemo, useRef, useState } from "react";
import Fuse from "fuse.js";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Send, Search } from "lucide-react";
import { Sidebar } from "@/components/sidebar";

import { scoring } from "@/data/scoring";
import { downs } from "@/data/downs";
import { penalties } from "@/data/penalties";
import { plays } from "@/data/plays";
import { coverages } from "@/data/coverages";

type Msg = { sender: "coach" | "user"; text: string };

export default function HomePage() {
  const [messages, setMessages] = useState<Msg[]>([
    { sender: "coach", text: "Welcome! Ask about rules, plays, coverages, or scoring." },
  ]);
  const [input, setInput] = useState("");
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);

  // local KB for graceful fallback + quick facts
  const kb = useMemo(() => [...scoring, ...downs, ...penalties, ...plays, ...coverages], []);
  const fuse = useMemo(
    () =>
      new Fuse(kb, {
        includeScore: true,
        threshold: 0.35,
        keys: ["title", "text", "side"],
      }),
    [kb]
  );

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const handleSend = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    // push user
    setMessages((m) => [...m, { sender: "user", text: content }]);
    setInput("");
    setLoading(true);

    // build OpenAI message array
    const history = messages.map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    }));

    const payload = {
      messages: [
        {
          role: "system",
          content:
            "You are Gridiron Coach: a concise, friendly assistant that explains American football. Focus on rules, plays, coverages, penalties, strategy, and simple analogies when helpful. Keep answers tight and accurate.",
        },
        ...history,
        { role: "user", content: hint ? `${hint}\n\nUser: ${content}` : content },
      ],
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        // error check
        const data = await res.json().catch(() => ({}));
        const msg = data?.error
          ? `${data.error}${data.details ? ` — ${data.details}` : ""}`
          : `Chat failed with status ${res.status}`;
        setMessages((m) => [...m, { sender: "coach", text: ` ${msg}` }]);
      } else {
        const data = await res.json();
        const reply = (data?.reply as string) ?? "Sorry, I couldn't generate a reply.";
        setMessages((m) => [...m, { sender: "coach", text: reply }]);
      }
    } catch (err: any) {
      // fallback to local API/network fails
      const reply = getFallbackReply(content, fuse);
      setMessages((m) => [
        ...m,
        { sender: "coach", text: ` Network error. Fallback answer:\n\n${reply}` },
      ]);
    } finally {
      setLoading(false);
      // scroll to bottom
      setTimeout(() => scrollRef.current?.scrollTo({ top: 10_000_000, behavior: "smooth" }), 0);
    }
  };

  return (
    <main className="min-h-screen py-6 sm:py-8">
    <motion.div
    className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] 2xl:grid-cols-[360px_1fr] gap-6 lg:gap-8"
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25 }}
      >
        <Sidebar onQuickAsk={(q) => handleSend(q)} />

        <Card className="bg-white border border-neutral-200 rounded-2xl shadow-sm">
          <CardContent className="p-5 flex flex-col h-[78vh] overflow-hidden">
            <div className="flex items-center justify-between">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Gridiron Coach</h1>
              <Button variant="ghost" asChild className="text-sm px-2">
                <a href="/learn">Fast Knowledge →</a>
              </Button>
            </div>

            <Separator className="my-4 bg-neutral-200" />

            <div className="mb-4 flex gap-2">
              <Input
                placeholder="Optional: add a quick hint to your next prompt…"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                className="bg-white border border-neutral-300 h-11"
              />
              <Button
                variant="secondary"
                onClick={() => setInput((s) => (hint ? `${s}${s ? " " : ""}${hint}` : s))}
                className="h-11"
              >
                <Search className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto pr-2" ref={scrollRef}>
              <div className="flex flex-col gap-3">
                {messages.map((m, i) => (
                  <motion.div
                    key={i}
                    className={`rounded-2xl border max-w-[92%] whitespace-pre-wrap leading-[1.5] text-[15px]
                      ${
                        m.sender === "coach"
                          ? "bg-neutral-50 border-neutral-200 text-neutral-800 px-4 py-2.5"
                          : "bg-indigo-50 border-indigo-200 text-neutral-900 px-4 py-2.5 self-end ml-auto"
                      }`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <span className="font-medium mr-1">{m.sender === "coach" ? "Coach:" : "You:"}</span>
                    {m.text}
                  </motion.div>
                ))}

                {loading && (
                  <div className="rounded-2xl border bg-neutral-50 border-neutral-200 text-neutral-700 px-4 py-2.5 w-fit">
                    Coach is typing…
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Input
                className="bg-white border border-neutral-300 h-12"
                placeholder="Ask about downs, plays, scoring…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !loading && handleSend()}
              />
              <Button onClick={() => handleSend()} className="h-12 px-5" disabled={loading}>
                <Send className="w-4 h-4 mr-1" /> {loading ? "Sending..." : "Send"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}

/** Simple fallback if API borks (or you’re offline) */
function getFallbackReply(q: string, fuse: Fuse<any>) {
  const query = q.toLowerCase();
  if (query.includes("down")) return "Offense has 4 downs to gain 10 yards. Convert = new first down; fail = usually punt or turnover on downs.";
  if (query.includes("touchdown")) return "Touchdown = 6 points; then kick for 1 or attempt a 2-point try.";
  if (query.includes("field goal")) return "Field goal = 3 points through the uprights.";
  if (query.includes("safety")) return "Safety = 2 points when the offense is downed in its own end zone.";
  if (query.includes("cover 2")) return "Cover 2 has two deep safeties; seams/deep middle can be stressed.";
  if (query.includes("rpo")) return "RPO: QB reads a defender post-snap; handoff if box light, quick throw if that defender commits to run.";

  const hit = fuse.search(q)[0]?.item;
  if (hit) return `${hit.title}${hit.side ? ` (${hit.side})` : ""}: ${hit.text ?? ""}`.trim();
  return "Try asking about scoring, downs, penalties, plays, or coverages — or open Fast Knowledge for quick browse.";
}
