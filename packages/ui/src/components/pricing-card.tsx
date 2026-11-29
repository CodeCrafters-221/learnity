import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { formatFcfa } from "../lib/format";
import { cn } from "../lib/cn";
import { uiMessages } from "../messages";

export type PricingCardProps = Omit<ComponentProps<"article">, "children"> & {
  name: string;
  /** Montant en FCFA, entier, lu en base par l'appelant (jamais en dur). */
  price: number;
  period?: "month" | "year";
  description?: string;
  features: string[];
  /** Bouton ou lien d'action, fourni par la page (le tunnel dépend de l'univers). */
  action: ReactNode;
  /** Carte mise en avant : fond encre. */
  featured?: boolean;
  /** Bandeau de la carte mise en avant, ex. « Le plus avantageux · −31 % ». */
  ribbon?: string;
};

/** Carte d'offre de la maquette (accueil, /premium, /renforcement#tarifs). */
export function PricingCard({
  name,
  price,
  period,
  description,
  features,
  action,
  featured = false,
  ribbon,
  className,
  ...props
}: PricingCardProps) {
  const muted = featured ? "text-inverse-muted" : "text-ink-muted";
  return (
    <article
      data-slot="pricing-card"
      className={cn(
        "relative flex flex-col gap-5 rounded-xl p-8",
        featured ? "bg-ink text-on-ink" : "border border-line bg-surface text-ink",
        className,
      )}
      {...props}
    >
      {ribbon ? (
        <p className="absolute -top-3.5 right-6 m-0 rounded-sm border-[1.5px] border-on-declic bg-declic px-3 py-2 text-overline text-on-declic uppercase">
          {ribbon}
        </p>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className="m-0 font-display text-h3">{name}</h3>
        <p className="m-0 font-display text-h1 leading-none">
          {formatFcfa(price)}
          {period ? (
            <>
              {" "}
              {/* « / mois » reste d'un seul tenant s'il passe à la ligne. */}
              <span className={cn("font-sans text-body font-medium whitespace-nowrap", muted)}>
                {period === "month" ? uiMessages.pricing.perMonth : uiMessages.pricing.perYear}
              </span>
            </>
          ) : null}
        </p>
        {description ? <p className={cn("m-0 text-small", muted)}>{description}</p> : null}
      </div>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-body">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check
              aria-hidden="true"
              strokeWidth={2}
              className={cn("mt-0.5 size-5 shrink-0", featured ? "text-declic" : "text-success")}
            />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col">{action}</div>
    </article>
  );
}
