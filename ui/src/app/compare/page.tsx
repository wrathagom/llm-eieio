"use client";

import { useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { useRunDetail, useRunMentions, useRunsByPrompt } from "@/lib/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProviderBadge, StatusBadge } from "@/components/shared/StatusBadge";
import { ResponseViewer } from "@/components/detail/ResponseViewer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

function RunColumn({ runId }: { runId: string }) {
  const { data: run } = useRunDetail(runId);
  const { data: mentions } = useRunMentions(runId);

  if (!run) return <div className="text-sm text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <ProviderBadge providerId={run.providerId} />
        <span className="text-xs font-mono">{run.modelId}</span>
        <StatusBadge status={run.status} />
      </div>
      <div className="text-xs text-muted-foreground">
        {run.responseTimeMs}ms | {run.outputTokens} tokens | ${run.estimatedCostUsd.toFixed(4)}
      </div>
      {run.rawResponse && (
        <div className="border rounded-md p-3 max-h-[600px] overflow-y-auto">
          <ResponseViewer content={run.rawResponse} mentions={mentions ?? []} />
        </div>
      )}
      {mentions && mentions.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Entities mentioned:</p>
          <div className="flex flex-wrap gap-1">
            {mentions.map((m, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {m.entityName}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CompareContent() {
  const searchParams = useSearchParams();
  const runsParam = searchParams.get("runs");
  const promptIdParam = searchParams.get("promptId");

  const [selectedRuns, setSelectedRuns] = useState<string[]>(
    runsParam ? runsParam.split(",") : []
  );

  const { data: promptRuns } = useRunsByPrompt(promptIdParam || "", 90);

  function addRun(runId: string | null) {
    if (runId && !selectedRuns.includes(runId) && selectedRuns.length < 4) {
      setSelectedRuns((prev) => [...prev, runId]);
    }
  }

  function removeRun(runId: string) {
    setSelectedRuns((prev) => prev.filter((id) => id !== runId));
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Compare Runs</h2>

      {promptIdParam && promptRuns && (
        <Card>
          <CardHeader>
            <CardTitle>Select runs to compare</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Select onValueChange={addRun}>
                <SelectTrigger className="w-[300px]">
                  <SelectValue placeholder="Add a run..." />
                </SelectTrigger>
                <SelectContent>
                  {promptRuns
                    .filter((r) => !selectedRuns.includes(r.runId))
                    .map((r) => (
                      <SelectItem key={r.runId} value={r.runId}>
                        {r.providerId} / {r.modelId} -{" "}
                        {new Date(r.timestamp).toLocaleDateString("en-US", { timeZone: "UTC" })}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {selectedRuns.map((id) => (
                <Badge
                  key={id}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => removeRun(id)}
                >
                  {id.slice(0, 8)}... x
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedRuns.length > 0 ? (
        <div
          className={`grid gap-4 ${
            selectedRuns.length === 1
              ? "grid-cols-1"
              : selectedRuns.length === 2
                ? "grid-cols-2"
                : selectedRuns.length === 3
                  ? "grid-cols-3"
                  : "grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {selectedRuns.map((runId) => (
            <Card key={runId}>
              <CardContent className="pt-4">
                <RunColumn runId={runId} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-center py-8">
          Select runs to compare, or navigate here from a run detail page.
        </p>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
      <CompareContent />
    </Suspense>
  );
}
