import { Clock, Database, DollarSign, Zap } from "lucide-react";
import { cacheHitRate, estimateCostUsd, formatCost, totalTokens, type Usage } from "@/lib/cost";
import { Badge } from "@/components/ui/badge";

export default function CallStats({
  usage,
  durationMs,
}: {
  usage: Usage | null;
  durationMs: number | null;
}) {
  if (!usage && durationMs == null) return null;

  const cost = usage ? estimateCostUsd(usage) : 0;
  const total = usage ? totalTokens(usage) : 0;
  const hit = usage ? cacheHitRate(usage) : 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {durationMs != null && (
        <Stat
          icon={<Clock className="h-3 w-3" />}
          label={`${(durationMs / 1000).toFixed(1)}s`}
          tooltip="End-to-end latency"
        />
      )}
      {usage && (
        <>
          <Stat
            icon={<DollarSign className="h-3 w-3" />}
            label={formatCost(cost)}
            tooltip="Estimated cost (Sonnet 4.6 pricing)"
          />
          <Stat
            icon={<Database className="h-3 w-3" />}
            label={`${(total / 1000).toFixed(1)}K tokens`}
            tooltip={`${usage.input_tokens ?? 0} in / ${usage.output_tokens ?? 0} out / ${usage.cache_creation_input_tokens ?? 0} cache write / ${usage.cache_read_input_tokens ?? 0} cache read`}
          />
          {hit > 0 && (
            <Stat
              icon={<Zap className="h-3 w-3 text-emerald-600" />}
              label={`${Math.round(hit * 100)}% cached`}
              tooltip="Share of input tokens served from prompt cache"
            />
          )}
        </>
      )}
    </div>
  );
}

function Stat({
  icon,
  label,
  tooltip,
}: {
  icon: React.ReactNode;
  label: string;
  tooltip: string;
}) {
  return (
    <Badge variant="outline" className="gap-1 font-normal" title={tooltip}>
      {icon}
      <span className="tabular-nums">{label}</span>
    </Badge>
  );
}
