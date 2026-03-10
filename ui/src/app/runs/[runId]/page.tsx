"use client";

import { use } from "react";
import { useRunDetail, useRunMentions } from "@/lib/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge, ProviderBadge, SentimentBadge } from "@/components/shared/StatusBadge";
import { ResponseViewer } from "@/components/detail/ResponseViewer";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function RunDetailPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = use(params);
  const { data: run, isLoading } = useRunDetail(runId);
  const { data: mentions } = useRunMentions(runId);

  if (isLoading) {
    return <p className="text-muted-foreground">Loading...</p>;
  }

  if (!run) {
    return <p className="text-muted-foreground">Run not found</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Run Detail</h2>
        <Link
          href={`/compare?promptId=${run.promptId}`}
          className="text-sm text-primary hover:underline"
        >
          Compare with other models
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Provider</p>
              <ProviderBadge providerId={run.providerId} />
            </div>
            <div>
              <p className="text-muted-foreground">Model</p>
              <p className="font-mono">{run.modelId}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Status</p>
              <StatusBadge status={run.status} />
            </div>
            <div>
              <p className="text-muted-foreground">Response Time</p>
              <p>{run.responseTimeMs}ms</p>
            </div>
            <div>
              <p className="text-muted-foreground">Input Tokens</p>
              <p>{run.inputTokens}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Output Tokens</p>
              <p>{run.outputTokens}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Cost</p>
              <p>${run.estimatedCostUsd.toFixed(4)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Timestamp</p>
              <p>{new Date(run.timestamp).toLocaleString()}</p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-muted-foreground text-sm">Prompt</p>
            <p className="mt-1 text-sm bg-muted/50 rounded-md p-3">{run.promptText}</p>
          </div>
          {run.errorMessage && (
            <div className="mt-4">
              <p className="text-muted-foreground text-sm">Error</p>
              <p className="mt-1 text-sm text-red-600 bg-red-50 dark:bg-red-950 rounded-md p-3">
                {run.errorMessage}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {run.rawResponse && (
        <Card>
          <CardHeader>
            <CardTitle>Response</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponseViewer content={run.rawResponse} mentions={mentions ?? []} />
          </CardContent>
        </Card>
      )}

      {mentions && mentions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Extracted Entities ({mentions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4">Position</th>
                    <th className="pb-2 pr-4">Entity</th>
                    <th className="pb-2 pr-4">Type</th>
                    <th className="pb-2 pr-4">Sentiment</th>
                    <th className="pb-2 pr-4">Recommended</th>
                    <th className="pb-2">Context</th>
                  </tr>
                </thead>
                <tbody>
                  {mentions.map((m, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-4">{m.position}</td>
                      <td className="py-2 pr-4 font-medium">
                        <Link
                          href={`/mentions/${encodeURIComponent(m.entityName)}`}
                          className="text-primary hover:underline"
                        >
                          {m.entityName}
                        </Link>
                      </td>
                      <td className="py-2 pr-4">
                        <Badge variant="outline">{m.entityType}</Badge>
                      </td>
                      <td className="py-2 pr-4">
                        <SentimentBadge sentiment={m.sentiment} />
                      </td>
                      <td className="py-2 pr-4">
                        {m.recommended ? (
                          <Badge className="bg-green-100 text-green-800">Yes</Badge>
                        ) : (
                          <Badge variant="secondary">No</Badge>
                        )}
                      </td>
                      <td className="py-2 text-xs text-muted-foreground max-w-[300px] truncate">
                        {m.context}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
