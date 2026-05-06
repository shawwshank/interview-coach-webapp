/**
 * Lightweight stagger entrance: wrap each grid/list child to fade + slide up
 * with a per-index delay. Uses tw-animate-css utilities (already loaded by
 * shadcn init) — no JS runtime cost.
 */
export default function StaggerItem({
  index,
  children,
  className = "",
}: {
  index: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 ${className}`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {children}
    </div>
  );
}
