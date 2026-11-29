import { Button } from "@learnity/ui";

import { googleSignInAction } from "@/actions/auth";
import { fr } from "@/messages/fr";

/** AUTH-03 : affiché seulement si les identifiants Google sont configurés. */
export function GoogleButton() {
  return (
    <form action={googleSignInAction}>
      <Button type="submit" variant="secondary" size="lg" block>
        {/* Marque Google : fichier externe, couleurs imposées par Google (pas des tokens Learnity). */}
        {/* eslint-disable-next-line @next/next/no-img-element -- petite icône SVG statique, pas d'optimisation utile */}
        <img src="/icons/google.svg" alt="" width={20} height={20} />
        {fr.auth.google}
      </Button>
    </form>
  );
}
