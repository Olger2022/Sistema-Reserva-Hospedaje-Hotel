import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-primary border border-primary/20",
        accent: "bg-accent/15 text-accent border border-accent/25",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20",
        success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
        warning: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25",
        outline: "border border-border text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
