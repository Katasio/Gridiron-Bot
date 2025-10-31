import { Card, CardContent } from "@/components/ui/card";

export function LearnCard({
  heading,
  items,
}: {
  heading: string;
  items: { title: string; text?: string; points?: number | string; yards?: number | string; side?: string }[];
}) {
  return (
    <Card className="bg-white border border-neutral-200 rounded-2xl shadow-sm">
      <CardContent className="p-5">
        <h3 className="text-lg font-semibold mb-4">{heading}</h3>
        <ul className="space-y-3 text-[15px] text-neutral-800">
          {items.map((it, i) => (
            <li
              key={i}
              className="rounded-xl border border-neutral-200 p-3 hover:bg-neutral-50 transition"
            >
              <div className="font-medium">{it.title}</div>
              <div className="mt-0.5 text-sm text-neutral-600 space-x-3">
                {it.side && <span>Type: {it.side}</span>}
                {it.points !== undefined && <span>Points: {it.points}</span>}
                {it.yards !== undefined && <span>Yards: {it.yards}</span>}
              </div>
              {it.text && <div className="mt-1.5 text-neutral-700">{it.text}</div>}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
