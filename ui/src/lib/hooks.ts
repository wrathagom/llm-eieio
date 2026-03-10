"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "./api";
import type {
  ConfigResponse,
  VisibilityRow,
  RunRow,
  MentionRow,
  UsageRow,
  Prompt,
  RunListRow,
  RunDetailRow,
  RunMentionRow,
  RunsByPromptRow,
  MentionTimelineRow,
  EntityContextRow,
} from "./types";

export function useConfig() {
  return useQuery({
    queryKey: ["config"],
    queryFn: () => fetchApi<ConfigResponse>("config"),
    staleTime: Infinity,
  });
}

export function useVisibility(params?: {
  days?: number;
  providerId?: string;
  modelId?: string;
  entityName?: string;
}) {
  return useQuery({
    queryKey: ["visibility", params],
    queryFn: () => fetchApi<VisibilityRow[]>("visibility", params),
  });
}

export function useRuns(params?: { days?: number; providerId?: string }) {
  return useQuery({
    queryKey: ["runs", params],
    queryFn: () => fetchApi<RunRow[]>("runs", params),
  });
}

export function useMentions(params?: {
  days?: number;
  promptId?: string;
  providerId?: string;
}) {
  return useQuery({
    queryKey: ["mentions", params],
    queryFn: () => fetchApi<MentionRow[]>("mentions", params),
  });
}

export function useUsage(params?: {
  days?: number;
  providerId?: string;
  modelId?: string;
}) {
  return useQuery({
    queryKey: ["usage", params],
    queryFn: () => fetchApi<UsageRow[]>("usage", params),
  });
}

export function usePrompts(params?: {
  authorId?: string;
  category?: string;
}) {
  return useQuery({
    queryKey: ["prompts", params],
    queryFn: () => fetchApi<Prompt[]>("prompts", params),
  });
}

export function useRunList(params?: {
  days?: number;
  providerId?: string;
  modelId?: string;
  promptId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}) {
  return useQuery({
    queryKey: ["runList", params],
    queryFn: () => fetchApi<RunListRow[]>("runList", params),
  });
}

export function useRunDetail(runId: string) {
  return useQuery({
    queryKey: ["runDetail", runId],
    queryFn: async () => {
      const rows = await fetchApi<RunDetailRow[]>("runDetail", { runId });
      return rows[0] ?? null;
    },
    enabled: !!runId,
  });
}

export function useRunMentions(runId: string) {
  return useQuery({
    queryKey: ["runMentions", runId],
    queryFn: () => fetchApi<RunMentionRow[]>("runMentions", { runId }),
    enabled: !!runId,
  });
}

export function useRunsByPrompt(promptId: string, days?: number) {
  return useQuery({
    queryKey: ["runsByPrompt", promptId, days],
    queryFn: () => fetchApi<RunsByPromptRow[]>("runsByPrompt", { promptId, days }),
    enabled: !!promptId,
  });
}

export function useMentionTimeline(params?: {
  days?: number;
  entityName?: string;
  providerId?: string;
  modelId?: string;
}) {
  return useQuery({
    queryKey: ["mentionTimeline", params],
    queryFn: () => fetchApi<MentionTimelineRow[]>("mentionTimeline", params),
  });
}

export function useEntityContexts(params: {
  entityName: string;
  days?: number;
  providerId?: string;
}) {
  return useQuery({
    queryKey: ["entityContexts", params],
    queryFn: () => fetchApi<EntityContextRow[]>("entityContexts", params),
    enabled: !!params.entityName,
  });
}
