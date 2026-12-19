import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-wrap items-start gap-4 rounded-2xl border border-dashed border-primary/25 bg-muted/45 p-4 sm:p-6">
      <Icon
        aria-hidden
        className="mt-1 size-6 shrink-0 text-primary"
        strokeWidth={1.65}
      />
      <div className="max-w-2xl flex-1 basis-60">
        <h2 className="workspace-title">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
        {action && (
          <Link
            className="workspace-action mt-3"
            href={action.href}
            prefetch={false}
          >
            {action.label} <ArrowRight aria-hidden size={16} />
          </Link>
        )}
      </div>
    </div>
  );
}
