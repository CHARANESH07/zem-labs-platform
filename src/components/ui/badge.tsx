import { clsx } from "clsx";

type Tone = "blue" | "green" | "amber" | "red" | "gray" | "navy";

const tones: Record<Tone, string> = {
  blue: "bg-blue-50 text-[#0066FF] border-blue-100",
  green: "bg-emerald-50 text-[#10B981] border-emerald-100",
  amber: "bg-amber-50 text-[#F59E0B] border-amber-100",
  red: "bg-red-50 text-[#EF4444] border-red-100",
  gray: "bg-gray-100 text-gray-600 border-gray-200",
  navy: "bg-[#1A1F3A]/5 text-[#1A1F3A] border-[#1A1F3A]/10",
};

export const STATUS_TONE: Record<string, Tone> = {
  ACTIVE: "green",
  APPROVED: "green",
  SUCCEEDED: "green",
  GENERATED: "blue",
  SUBMITTED: "blue",
  PENDING_REVIEW: "amber",
  NEEDS_REVISION: "amber",
  DRAFT: "gray",
  PENDING: "gray",
  ON_HOLD: "amber",
  PARTIALLY_PAID: "amber",
  IN_PROGRESS: "amber",
  COMPLETED: "green",
  PAID: "green",
  REJECTED: "red",
  FAILED: "red",
  CANCELLED: "red",
  DISABLED: "red",
  OVERDUE: "red",
  ARCHIVED: "gray",
  TESTING: "amber",
  DEPRECATED: "gray",
  SUPERSEDED: "gray",
};

export function Badge({ children, tone = "gray", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone = STATUS_TONE[status] ?? "gray";
  return <Badge tone={tone}>{humanize(status)}</Badge>;
}

export function humanize(s: string): string {
  return s
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
