"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FilterBarProps {
  providers?: string[];
  models?: string[];
  statuses?: string[];
  selectedProvider?: string;
  selectedModel?: string;
  selectedStatus?: string;
  onProviderChange?: (value: string) => void;
  onModelChange?: (value: string) => void;
  onStatusChange?: (value: string) => void;
  children?: React.ReactNode;
}

export function FilterBar({
  providers = ["anthropic", "openai", "google"],
  models = ["claude-sonnet-4-6", "gpt-4o", "gpt-5.4", "gemini-2.0-flash"],
  statuses = ["success", "error", "timeout"],
  selectedProvider,
  selectedModel,
  selectedStatus,
  onProviderChange,
  onModelChange,
  onStatusChange,
  children,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {onProviderChange && (
        <Select value={selectedProvider || "all"} onValueChange={(v) => onProviderChange(v === "all" || !v ? "" : v)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Provider" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Providers</SelectItem>
            {providers.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {onModelChange && (
        <Select value={selectedModel || "all"} onValueChange={(v) => onModelChange(v === "all" || !v ? "" : v)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Model" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Models</SelectItem>
            {models.map((m) => (
              <SelectItem key={m} value={m}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {onStatusChange && (
        <Select value={selectedStatus || "all"} onValueChange={(v) => onStatusChange(v === "all" || !v ? "" : v)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {statuses.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {children}
    </div>
  );
}
