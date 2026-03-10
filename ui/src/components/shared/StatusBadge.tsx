import { Badge } from "@/components/ui/badge";

const statusColors: Record<string, string> = {
  success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  timeout: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

const providerColors: Record<string, string> = {
  anthropic: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  openai: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  google: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
};

const sentimentColors: Record<string, string> = {
  positive: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  neutral: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  negative: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="secondary" className={statusColors[status] || ""}>
      {status}
    </Badge>
  );
}

export function ProviderBadge({ providerId }: { providerId: string }) {
  return (
    <Badge variant="secondary" className={providerColors[providerId] || ""}>
      {providerId}
    </Badge>
  );
}

export function SentimentBadge({ sentiment }: { sentiment: string }) {
  return (
    <Badge variant="secondary" className={sentimentColors[sentiment] || ""}>
      {sentiment}
    </Badge>
  );
}
