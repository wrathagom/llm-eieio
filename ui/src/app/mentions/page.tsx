"use client";

import { useState } from "react";
import { useMentions, useMentionTimeline } from "@/lib/hooks";
import { FilterBar } from "@/components/layout/FilterBar";
import { MentionTrend } from "@/components/charts/MentionTrend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function MentionsPage() {
  const [provider, setProvider] = useState("");

  const { data: mentions, isLoading } = useMentions({
    providerId: provider || undefined,
  });
  const { data: timeline } = useMentionTimeline({
    providerId: provider || undefined,
  });

  // Top 5 entities for chart
  const topEntities = mentions?.slice(0, 5).map((m) => m.entityName) ?? [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Entity Mentions</h2>

      <FilterBar
        selectedProvider={provider}
        onProviderChange={setProvider}
      />

      {timeline && timeline.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mention Trend (Top 5)</CardTitle>
          </CardHeader>
          <CardContent>
            <MentionTrend data={timeline} entities={topEntities} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {isLoading ? "Loading..." : `Entity Rankings (${mentions?.length ?? 0})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {mentions && mentions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4">#</th>
                    <th className="pb-2 pr-4">Entity</th>
                    <th className="pb-2 pr-4">Mentions</th>
                    <th className="pb-2 pr-4">Avg Position</th>
                    <th className="pb-2 pr-4">Recommended Rate</th>
                    <th className="pb-2">Providers</th>
                  </tr>
                </thead>
                <tbody>
                  {mentions.map((m, i) => {
                    const providers =
                      typeof m.providers === "string"
                        ? JSON.parse(m.providers.replace(/'/g, '"'))
                        : m.providers;
                    return (
                      <tr key={m.entityName} className="border-b last:border-0">
                        <td className="py-2 pr-4 text-muted-foreground">{i + 1}</td>
                        <td className="py-2 pr-4 font-medium">
                          <Link
                            href={`/mentions/${encodeURIComponent(m.entityName)}`}
                            className="text-primary hover:underline"
                          >
                            {m.entityName}
                          </Link>
                        </td>
                        <td className="py-2 pr-4">{m.mentionCount}</td>
                        <td className="py-2 pr-4">{Number(m.avgPosition).toFixed(1)}</td>
                        <td className="py-2 pr-4">
                          {(Number(m.recommendedRate) * 100).toFixed(0)}%
                        </td>
                        <td className="py-2">
                          <div className="flex flex-wrap gap-1">
                            {(Array.isArray(providers) ? providers : []).map(
                              (p: string) => (
                                <Badge key={p} variant="outline" className="text-xs">
                                  {p}
                                </Badge>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {isLoading ? "Loading..." : "No mentions found"}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
