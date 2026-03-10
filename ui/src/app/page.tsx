"use client";

import { useConfig, useVisibility, useRuns, useUsage, useRunList } from "@/lib/hooks";
import { StatCard } from "@/components/shared/StatCard";
import { VisibilityTrend } from "@/components/charts/VisibilityTrend";
import { RunsOverTime } from "@/components/charts/RunsOverTime";
import { StatusBadge, ProviderBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export default function DashboardPage() {
  const { data: config } = useConfig();
  const targetEntity = config?.targetEntity ?? "…";
  const { data: visibility } = useVisibility({ days: 30, entityName: config?.targetEntity });
  const { data: runs } = useRuns({ days: 30 });
  const { data: usage } = useUsage({ days: 30 });
  const { data: recentRuns } = useRunList({ limit: 10 });

  // Compute stats
  const totalRuns = runs?.reduce((s, r) => s + r.totalRuns, 0) ?? 0;
  const totalSuccesses = runs?.reduce((s, r) => s + r.successes, 0) ?? 0;
  const successRate = totalRuns > 0 ? ((totalSuccesses / totalRuns) * 100).toFixed(1) : "0";
  const totalCost = usage?.reduce((s, r) => s + r.totalCostUsd, 0) ?? 0;

  // Target entity mention rate: % of prompts that mentioned the entity across all models
  const totalPrompts = visibility?.reduce((s, r) => s + r.totalPrompts, 0) ?? 0;
  const mentionedPrompts = visibility?.reduce((s, r) => s + r.mentionedPrompts, 0) ?? 0;
  const mentionRate =
    totalPrompts > 0
      ? ((mentionedPrompts / totalPrompts) * 100).toFixed(1)
      : "0";

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Runs" value={totalRuns} />
        <StatCard label="Success Rate" value={`${successRate}%`} />
        <StatCard label={`${targetEntity} Mention Rate`} value={`${mentionRate}%`} />
        <StatCard
          label="Total Cost"
          value={`$${totalCost.toFixed(4)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{targetEntity} Visibility Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {visibility && visibility.length > 0 ? (
              <VisibilityTrend data={visibility} />
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No visibility data yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Runs Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            {runs && runs.length > 0 ? (
              <RunsOverTime data={runs} />
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No run data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Runs</CardTitle>
        </CardHeader>
        <CardContent>
          {recentRuns && recentRuns.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4">Date</th>
                    <th className="pb-2 pr-4">Prompt</th>
                    <th className="pb-2 pr-4">Provider</th>
                    <th className="pb-2 pr-4">Status</th>
                    <th className="pb-2 pr-4">Time</th>
                    <th className="pb-2">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRuns.map((run, i) => (
                    <tr key={`${run.runId}-${run.modelId}-${i}`} className="border-b last:border-0">
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {new Date(run.timestamp).toLocaleDateString("en-US", { timeZone: "UTC" })}
                      </td>
                      <td className="py-2 pr-4 max-w-[200px] truncate">
                        <Link
                          href={`/runs/${run.runId}?modelId=${encodeURIComponent(run.modelId)}`}
                          className="text-primary hover:underline"
                        >
                          {run.promptText.slice(0, 60)}...
                        </Link>
                      </td>
                      <td className="py-2 pr-4">
                        <ProviderBadge providerId={run.providerId} />
                      </td>
                      <td className="py-2 pr-4">
                        <StatusBadge status={run.status} />
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {run.responseTimeMs}ms
                      </td>
                      <td className="py-2">${run.estimatedCostUsd.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No runs yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
