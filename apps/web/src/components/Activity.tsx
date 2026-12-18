import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { Transfer } from "@kiddo/sdk";
import { explorerTx, short } from "../lib/kiddo.js";

const day = (d: Date) => d.toLocaleDateString([], { weekday: "short" });

/** Money spent per day over the last 7 days. */
export function SpendChart({ transfers, owner, code }: { transfers: Transfer[]; owner: string; code: string }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const data = days.map((d) => {
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const spent = transfers
      .filter((t) => t.from === owner && t.at >= d && t.at < next)
      .reduce((s, t) => s + Number(t.amount) / 1e7, 0);
    return { day: day(d), spent };
  });
  return (
    <div className="h-40">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#75716c" }} />
          <Tooltip
            cursor={{ fill: "#f1efec" }}
            contentStyle={{ borderRadius: 12, border: "1px solid #e8e6e3", fontSize: 12 }}
            formatter={(v) => [`${Number(v).toFixed(2)} ${code}`, "Spent"]}
          />
          <Bar dataKey="spent" radius={[6, 6, 6, 6]} fill="#0c0c0c" maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityList({
  transfers,
  owner,
  code,
  names = {},
}: {
  transfers: Transfer[];
  owner: string;
  code: string;
  names?: Record<string, string>;
}) {
  if (!transfers.length) {
    return <p className="py-6 text-center text-sm text-muted">No activity in the last few days.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {transfers.slice(0, 8).map((t) => {
        const out = t.from === owner;
        const other = out ? t.to : t.from;
        const name = other === "mint" ? "Top-up" : (names[other] ?? short(other));
        return (
          <li key={t.id}>
            <a
              href={explorerTx(t.txHash)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 py-3 transition hover:opacity-70"
            >
              <span className="grid size-9 place-items-center rounded-full bg-[#f1efec]">
                {out ? <ArrowUpRight className="size-4" /> : <ArrowDownLeft className="size-4 text-good" />}
              </span>
              <span className="flex-1">
                <span className="block text-sm">{name}</span>
                <span className="block text-xs text-muted">
                  {t.at.toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
              </span>
              <span className={`tabular-nums text-sm ${out ? "" : "text-good"}`}>
                {out ? "−" : "+"}
                {(Number(t.amount) / 1e7).toFixed(2)} {code}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
