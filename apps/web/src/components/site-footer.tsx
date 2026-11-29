import { Logo } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

const columns = [
  {
    title: fr.footer.learn.title,
    links: [
      { href: routes.formations, label: fr.footer.learn.web },
      { href: routes.formations, label: fr.footer.learn.mobile },
      { href: routes.renforcement, label: fr.footer.learn.renforcement },
    ],
  },
  {
    title: fr.footer.company.title,
    links: [
      { href: routes.about, label: fr.footer.company.about },
      { href: routes.blog, label: fr.footer.company.blog },
      { href: routes.contact, label: fr.footer.company.contact },
    ],
  },
  {
    title: fr.footer.legal.title,
    links: [
      { href: routes.terms, label: fr.footer.legal.terms },
      { href: routes.privacy, label: fr.footer.legal.privacy },
    ],
  },
];

/** Pied de page de la maquette : fond encre, logo négatif, trois colonnes de liens. */
export function SiteFooter() {
  return (
    <footer className="bg-ink text-inverse-muted">
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-12 px-4 pt-16 pb-10 md:px-6">
        <div className="flex flex-[1_1_280px] flex-col items-start gap-4">
          <Logo variant="negative" className="h-8.5" />
          <p className="m-0 max-w-[300px] text-small">{fr.footer.tagline}</p>
        </div>
        <nav
          aria-label={fr.footer.label}
          className="grid flex-[2_1_480px] grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-8 text-small"
        >
          {columns.map((column) => (
            <div key={column.title} className="flex flex-col gap-1">
              <p className="m-0 mb-1 font-semibold text-on-ink">{column.title}</p>
              <ul className="m-0 flex list-none flex-col p-0">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {/* min-h-11 : cible tactile de 44 px même pour un lien de pied de page. */}
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-inverse-muted no-underline hover:text-on-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-3 border-t border-inverse-line px-4 pt-5 pb-8 text-small md:px-6">
        <span>{fr.footer.copyright}</span>
        <span>{fr.footer.payments}</span>
      </div>
    </footer>
  );
}
