"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { RunRow } from "@/lib/types";

interface Props {
  data: RunRow[];
}

export function RunsOverTime({ data }: Props) {
  const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={sorted}>
        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 12 }}
          tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}
        />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="successes" stackId="a" fill="#10b981" name="Success" />
        <Bar dataKey="failures" stackId="a" fill="#ef4444" name="Failure" />
        <Bar dataKey="timeouts" stackId="a" fill="#eab308" name="Timeout" />
      </BarChart>
    </ResponsiveContainer>
  );
}
