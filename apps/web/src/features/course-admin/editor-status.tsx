"use client";

import {
  createContext,
  startTransition,
  useActionState,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { initialFormState, type FormState } from "@/components/form/form-state";

// État d'enregistrement de l'éditeur de cours, partagé entre les formulaires enregistrés
// automatiquement (réglages, leçon, chapitre) et l'en-tête (« enregistré automatiquement »).

type SourceStatus = { pending: boolean; failed: boolean };
type EditorStatus = { pending: boolean; failed: boolean };

const StatusContext = createContext<{
  status: EditorStatus;
  report: (source: string, status: SourceStatus | null) => void;
} | null>(null);

export function EditorStatusProvider({ children }: { children: ReactNode }) {
  const [sources, setSources] = useState<Record<string, SourceStatus>>({});
  const report = useCallback((source: string, status: SourceStatus | null) => {
    setSources((current) =>
      status
        ? { ...current, [source]: status }
        : Object.fromEntries(Object.entries(current).filter(([key]) => key !== source)),
    );
  }, []);
  const value = useMemo(() => {
    const all = Object.values(sources);
    return {
      status: { pending: all.some((s) => s.pending), failed: all.some((s) => s.failed) },
      report,
    };
  }, [sources, report]);
  return <StatusContext.Provider value={value}>{children}</StatusContext.Provider>;
}

export function useEditorStatus(): EditorStatus {
  return useContext(StatusContext)?.status ?? { pending: false, failed: false };
}

/** Signale à l'en-tête une opération qui n'est pas un formulaire (envoi d'un fichier). */
export function useReportEditorStatus(pending: boolean, failed: boolean) {
  const source = useId();
  const report = useContext(StatusContext)?.report;
  useEffect(() => {
    report?.(source, { pending, failed });
  }, [report, source, pending, failed]);
  useEffect(() => () => report?.(source, null), [report, source]);
}

/** Délai après la dernière frappe avant l'enregistrement. */
const DEBOUNCE_MS = 700;

/**
 * Enregistrement automatique d'un formulaire : chaque modification déclenche l'action après un
 * court délai ; quitter le champ (blur) ou appuyer sur Entrée enregistre tout de suite.
 * Les envois passent par la file de `useActionState` : ils arrivent au serveur dans l'ordre.
 */
export function useAutosave(
  action: (previous: FormState, formData: FormData) => Promise<FormState>,
) {
  const [state, dispatch, pending] = useActionState(action, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<number | null>(null);
  const source = useId();
  const report = useContext(StatusContext)?.report;

  const save = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    startTransition(() => dispatch(data));
  }, [dispatch]);

  useEffect(() => {
    report?.(source, { pending, failed: state.status === "error" });
  }, [report, source, pending, state.status]);
  useEffect(
    () => () => {
      report?.(source, null);
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [report, source],
  );

  return {
    state,
    pending,
    formProps: {
      ref: formRef,
      noValidate: true,
      onChange: () => {
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(save, DEBOUNCE_MS);
      },
      onBlur: () => {
        if (timer.current !== null) save();
      },
      onSubmit: (event: React.FormEvent) => {
        event.preventDefault();
        save();
      },
    },
  };
}
