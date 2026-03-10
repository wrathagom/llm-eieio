"use client";

import { use } from "react";
import { useEntityContexts, useMentionTimeline } from "@/lib/hooks";
import { MentionTrend } from "@/components/charts/MentionTrend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProviderBadge, SentimentBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function EntityDetailPage({
  params,
}: {
  params: Promise<{ entityName: string }>;
}) {
  const { entityName: rawEntityName } = use(params);
  const entityName = decodeURIComponent(rawEntityName);

  const { data: contexts, isLoading } = useEntityContexts({ entityName });
  const { data: timeline } = useMentionTimeline({ entityName });

  // Compute stats
  const totalMentions = contexts?.length ?? 0;
  const avgPosition =
    totalMentions > 0
      ? (contexts!.reduce((s, c) => s + c.position, 0) / totalMentions).toFixed(1)
      : "N/A";
  const recommendedRate =
    totalMentions > 0
      ? ((contexts!.filter((c) => c.recommended).length / totalMentions) * 100).toFixed(0)
      : "0";
  const providers = [...new Set(contexts?.map((c) => c.providerId) ?? [])];

  // Group contexts by provider
  const byProvider = new Map<string, typeof contexts>();
  for (const ctx of contexts ?? []) {
    if (!byProvider.has(ctx.providerId)) byProvider.set(ctx.providerId, []);
    byProvider.get(ctx.providerId)!.push(ctx);
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{entityName}</h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-2">
            <p className="text-xs text-muted-foreground">Total Mentions</p>
            <p className="text-2xl font-bold">{totalMentions}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-2">
            <p className="text-xs text-muted-foreground">Avg Position</p>
            <p className="text-2xl font-bold">{avgPosition}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-2">
            <p className="text-xs text-muted-foreground">Recommended Rate</p>
            <p className="text-2xl font-bold">{recommendedRate}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-2">
            <p className="text-xs text-muted-foreground">Providers</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {providers.map((p) => (
                <ProviderBadge key={p} providerId={p} />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {timeline && timeline.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mention Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <MentionTrend data={timeline} entities={[entityName]} />
          </CardContent>
        </Card>
      )}

      {[...byProvider.entries()].map(([providerId, ctxs]) => (
        <Card key={providerId}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ProviderBadge providerId={providerId} />
              <span className="text-sm text-muted-foreground">
                ({ctxs!.length} mentions)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {ctxs!.map((ctx, i) => (
                <div key={i} className="border rounded-md p-3 text-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <SentimentBadge sentiment={ctx.sentiment} />
                    {ctx.recommended && (
                      <Badge className="bg-green-100 text-green-800">Recommended</Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      Position: {ctx.position}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(ctx.timestamp).toLocaleDateString("en-US", { timeZone: "UTC" })}
                    </span>
                    <Link
                      href={`/runs/${ctx.runId}`}
                      className="text-xs text-primary hover:underline"
                    >
                      View run
                    </Link>
                  </div>
                  <p className="text-muted-foreground italic">&ldquo;{ctx.context}&rdquo;</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {isLoading && (
        <p className="text-muted-foreground text-center">Loading...</p>
      )}
    </div>
  );
}
