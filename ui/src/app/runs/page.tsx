"use client";

import { useState } from "react";
import { useRunList } from "@/lib/hooks";
import { FilterBar } from "@/components/layout/FilterBar";
import { StatusBadge, ProviderBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation";

const PAGE_SIZE = 25;

export default function RunsPage() {
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const router = useRouter();

  const { data: runs, isLoading } = useRunList({
    providerId: provider || undefined,
    modelId: model || undefined,
    status: status || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  function toggleSelect(runId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(runId)) next.delete(runId);
      else next.add(runId);
      return next;
    });
  }

  function handleCompare() {
    const ids = [...selected].join(",");
    router.push(`/compare?runs=${ids}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Runs Explorer</h2>
        {selected.size >= 2 && (
          <Button onClick={handleCompare}>
            Compare {selected.size} runs
          </Button>
        )}
      </div>

      <FilterBar
        selectedProvider={provider}
        selectedModel={model}
        selectedStatus={status}
        onProviderChange={setProvider}
        onModelChange={setModel}
        onStatusChange={setStatus}
      />

      <Card>
        <CardHeader>
          <CardTitle>
            {isLoading ? "Loading..." : `Runs (page ${page + 1})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {runs && runs.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 pr-2 w-8"></th>
                      <th className="pb-2 pr-4">Date</th>
                      <th className="pb-2 pr-4">Prompt</th>
                      <th className="pb-2 pr-4">Provider</th>
                      <th className="pb-2 pr-4">Model</th>
                      <th className="pb-2 pr-4">Status</th>
                      <th className="pb-2 pr-4">Time</th>
                      <th className="pb-2 pr-4">Tokens</th>
                      <th className="pb-2">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run, i) => (
                      <tr
                        key={`${run.runId}-${run.modelId}-${i}`}
                        className="border-b last:border-0 hover:bg-muted/50 cursor-pointer"
                        onClick={() => router.push(`/runs/${run.runId}?modelId=${encodeURIComponent(run.modelId)}`)}
                      >
                        <td className="py-2 pr-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selected.has(run.runId)}
                            onChange={() => toggleSelect(run.runId)}
                            className="rounded"
                          />
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {new Date(run.timestamp).toLocaleDateString("en-US", { timeZone: "UTC" })}
                        </td>
                        <td className="py-2 pr-4 max-w-[200px] truncate">
                          {run.promptText.slice(0, 50)}...
                        </td>
                        <td className="py-2 pr-4">
                          <ProviderBadge providerId={run.providerId} />
                        </td>
                        <td className="py-2 pr-4 text-xs font-mono">
                          {run.modelId}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusBadge status={run.status} />
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {run.responseTimeMs}ms
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {run.inputTokens + run.outputTokens}
                        </td>
                        <td className="py-2">${run.estimatedCostUsd.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between items-center mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={runs.length < PAGE_SIZE}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {isLoading ? "Loading..." : "No runs found"}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
