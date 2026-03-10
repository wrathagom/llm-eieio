"use client";

import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { VisibilityRow } from "@/lib/types";

const MODEL_COLORS: Record<string, string> = {
  "claude-sonnet-4-6": "#f97316",
  "claude-opus-4-6": "#a855f7",
  "gpt-4o": "#10b981",
  "gpt-5.4": "#14b8a6",
  "gemini-2.0-flash": "#3b82f6",
};

interface Props {
  data: VisibilityRow[];
}

export function VisibilityTrend({ data }: Props) {
  const models = [...new Set(data.map((d) => d.modelId))];

  // Pivot: one row per date with mentionRate per model + aggregated totalMentions
  const byDate = new Map<string, Record<string, unknown>>();

  for (const row of data) {
    if (!byDate.has(row.date)) byDate.set(row.date, { date: row.date, totalMentions: 0 });
    const entry = byDate.get(row.date)!;
    entry[row.modelId] = row.mentionRate;
    entry.totalMentions = (entry.totalMentions as number) + row.totalMentions;
  }

  const chartData = [...byDate.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 12 }}
          tickFormatter={(v) =>
            new Date(v).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })
          }
        />
        <YAxis
          yAxisId="rate"
          tick={{ fontSize: 12 }}
          domain={[0, 100]}
          label={{ value: "Mention Rate %", angle: -90, position: "insideLeft" }}
        />
        <YAxis
          yAxisId="count"
          orientation="right"
          tick={{ fontSize: 12 }}
          label={{ value: "Total Mentions", angle: 90, position: "insideRight" }}
        />
        <Tooltip />
        <Legend />
        <Bar
          yAxisId="count"
          dataKey="totalMentions"
          fill="#e5e7eb"
          name="Total Mentions"
          opacity={0.5}
        />
        {models.map((model) => (
          <Line
            key={model}
            yAxisId="rate"
            type="monotone"
            dataKey={model}
            stroke={MODEL_COLORS[model] || "#888"}
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls
            name={`${model} %`}
          />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
