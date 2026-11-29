import { buttonVariants, Logo } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

export default function NotFound() {
  return (
    <main
      id="contenu"
      className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-start justify-center gap-5 px-4"
    >
      <Link href={routes.home} aria-label={fr.common.homeLabel} className="inline-flex">
        <Logo title={null} className="h-8" />
      </Link>
      <h1 className="text-h1">{fr.pages.notFound.title}</h1>
      <p className="m-0 text-body-l text-ink-muted">{fr.pages.notFound.intro}</p>
      <Link href={routes.home} className={buttonVariants({ variant: "primary", size: "lg" })}>
        {fr.pages.notFound.back}
      </Link>
    </main>
  );
}
