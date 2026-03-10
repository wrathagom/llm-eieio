"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { MentionTimelineRow } from "@/lib/types";

const COLORS = ["#f97316", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"];

interface Props {
  data: MentionTimelineRow[];
  entities?: string[];
}

export function MentionTrend({ data, entities }: Props) {
  // Derive top entities if not provided
  const entityList =
    entities ||
    [...new Set(data.map((d) => d.entityName))].slice(0, 5);

  // Pivot to one row per date
  const byDate = new Map<string, Record<string, unknown>>();
  for (const row of data) {
    if (!entityList.includes(row.entityName)) continue;
    if (!byDate.has(row.date)) byDate.set(row.date, { date: row.date });
    byDate.get(row.date)![row.entityName] = row.mentionCount;
  }

  const chartData = [...byDate.values()].sort((a, b) =>
    (a.date as string).localeCompare(b.date as string)
  );

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 12 }}
          tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}
        />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        {entityList.map((entity, i) => (
          <Line
            key={entity}
            type="monotone"
            dataKey={entity}
            stroke={COLORS[i % COLORS.length]}
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
