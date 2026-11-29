import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

const alertVariants = cva("flex gap-3 rounded-md border-[1.5px] p-4 text-body", {
  variants: {
    variant: {
      info: "border-line bg-declic-soft text-ink [&>svg]:text-on-declic-soft",
      success: "border-success bg-success-soft text-ink [&>svg]:text-success",
      warning: "border-warning bg-surface text-ink [&>svg]:text-warning",
      error: "border-error bg-error-soft text-ink [&>svg]:text-error",
    },
  },
  defaultVariants: { variant: "info" },
});

// Un état n'est jamais signalé par la couleur seule : chaque variante a son icône.
const icons: Record<NonNullable<VariantProps<typeof alertVariants>["variant"]>, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
};

export type AlertProps = ComponentProps<"div"> & VariantProps<typeof alertVariants>;

export function Alert({ className, variant, children, role, ...props }: AlertProps) {
  const Icon = icons[variant ?? "info"];
  return (
    <div
      data-slot="alert"
      // Les erreurs sont annoncées tout de suite ; les autres messages poliment.
      role={role ?? (variant === "error" ? "alert" : "status")}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon aria-hidden="true" strokeWidth={2} className="mt-0.5 size-5 shrink-0" />
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: ComponentProps<"p">) {
  return <p data-slot="alert-title" className={cn("font-semibold", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-description" className={cn("text-small", className)} {...props} />;
}
