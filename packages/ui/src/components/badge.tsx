import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm px-2 py-1 text-overline whitespace-nowrap uppercase [&_svg]:size-3.5",
  {
    variants: {
      variant: {
        declic: "bg-declic-soft text-on-declic-soft",
        ink: "bg-ink text-on-ink",
        outline: "border border-line-strong text-ink",
        success: "bg-success-soft text-success",
      },
    },
    defaultVariants: { variant: "declic" },
  },
);

export type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
