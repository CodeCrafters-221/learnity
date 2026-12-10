"use client";

// Types seulement : @learnity/core embarque le client PostgreSQL, il ne doit pas partir au navigateur.
import type { Tag } from "@learnity/core";
import { Button, Input } from "@learnity/ui";
import { X } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";

import { createTagAction, deleteTagAction } from "@/actions/catalog-admin";
import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.admin.tags;

/**
 * ADM-08 : « TAGS » en bas de l'arbre des catégories, comme la maquette : pastilles, puis
 * « + Ajouter un tag » qui ouvre un champ sur place. La croix retire le tag de tous les cours.
 */
export function TagsBlock({ tags }: { tags: Tag[] }) {
  const [adding, setAdding] = useState(false);
  const [state, formAction] = useActionState(createTagAction, initialFormState);
  const inputRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [lastState, setLastState] = useState(state);
  // Tag ajouté : le champ se referme ; une erreur le garde ouvert.
  if (state !== lastState) {
    setLastState(state);
    if (state.status === "success") setAdding(false);
  }
  // Le focus suit le champ quand il s'ouvre, et revient sur « + Ajouter un tag » quand il se ferme.
  const opened = useRef(false);
  useEffect(() => {
    if (adding) {
      opened.current = true;
      inputRef.current?.focus();
    } else if (opened.current) {
      addRef.current?.focus();
    }
  }, [adding]);

  return (
    <div
      role="group"
      aria-labelledby="tags-titre"
      className="flex flex-col gap-2.5 border-t border-line p-4"
    >
      <h2
        id="tags-titre"
        className="m-0 font-mono text-[12px] leading-none font-semibold tracking-[1.5px] text-ink-muted"
      >
        {t.title}
      </h2>
      <ul className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
        {tags.length === 0 ? <li className="text-small text-ink-muted">{t.empty}</li> : null}
        {tags.map((tag) => (
          <li
            key={tag.id}
            className="flex items-center gap-1 rounded-[7px] bg-surface-sunken py-1.5 pr-1 pl-[9px] text-[12px] leading-none font-semibold whitespace-nowrap text-ink"
          >
            {tag.name}
            {/* Pastille compacte comme la maquette : la zone cliquable de la croix fait 44 px. */}
            <form action={deleteTagAction} className="flex">
              <input type="hidden" name="id" value={tag.id} />
              <button
                type="submit"
                aria-label={t.remove(tag.name)}
                title={t.remove(tag.name)}
                className="relative flex size-5 cursor-pointer items-center justify-center rounded-[5px] text-ink-muted after:absolute after:-inset-3 after:content-[''] hover:bg-line hover:text-ink"
              >
                <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
              </button>
            </form>
          </li>
        ))}
        {adding ? null : (
          <li>
            <button
              ref={addRef}
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex min-h-11 cursor-pointer items-center bg-transparent text-[14px] leading-none font-semibold text-declic-text hover:text-on-declic-soft"
            >
              {t.add}
            </button>
          </li>
        )}
      </ul>
      {adding ? (
        <form action={formAction} noValidate className="flex flex-col gap-3">
          <FormMessage state={state} />
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-48 flex-1">
              <Field
                id="nouveau-tag"
                label={t.name}
                // Le slug est calculé depuis le nom : une erreur sur l'un ou l'autre s'affiche ici.
                error={state.fieldErrors?.name ?? state.fieldErrors?.slug}
              >
                <Input
                  ref={inputRef}
                  name="name"
                  defaultValue={state.values?.name}
                  required
                  maxLength={40}
                />
              </Field>
            </div>
            <div className="flex gap-3 sm:mt-7">
              <SubmitButton pendingLabel={t.adding} size="md" block={false}>
                {t.submit}
              </SubmitButton>
              <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
                {t.cancel}
              </Button>
            </div>
          </div>
        </form>
      ) : state.status === "success" && state.message ? (
        <p role="status" className="m-0 text-small text-success">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
