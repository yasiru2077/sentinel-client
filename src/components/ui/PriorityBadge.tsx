import type { Priority } from '@/types';

const PRIORITY_MAP: Record<Priority, { label: string; color: string }> = {
  LOW: { label: "P3", color: "var(--muted)" },
  NORMAL: { label: "P2", color: "var(--blue)" },
  HIGH: { label: "P1", color: "var(--amber)" },
  URGENT: { label: "P0", color: "var(--red)" },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITY_MAP[priority];
  if (!p) return null;
  return (
    <span
      style={{ color: p.color, borderColor: p.color + "55", background: p.color + "14" }}
      className="text-[10px] px-1.5 py-0.5 rounded border tracking-wide"
    >
      [{p.label}]
    </span>
  );
}
