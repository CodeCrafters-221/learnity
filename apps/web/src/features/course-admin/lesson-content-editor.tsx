"use client";

import type {
  CodeLanguage,
  EditorContent,
  UploadedImage,
  UploadRequest,
  UploadTicket,
} from "@learnity/core";
import { Alert, AlertDescription, Button, cn, Input } from "@learnity/ui";
import Highlight from "@tiptap/extension-highlight";
import {
  EditorContent as TiptapContent,
  useEditor,
  useEditorState,
  type Editor,
  type JSONContent,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import type { MediaActionResult } from "@/actions/media-admin";
import { Field } from "@/components/form/field";
import { fr } from "@/messages/fr";

import { useReportEditorStatus } from "./editor-status";
import { FilePicker } from "./file-picker";
import { Callout, LessonImage, normalizeContent } from "./lesson-content-extensions";
import { UploadProgress } from "./upload-progress";
import { isAbort, uploadFile } from "./upload-file";

const t = fr.admin.courses.content;

/** Délai après la dernière frappe avant l'enregistrement (comme les autres champs). */
const DEBOUNCE_MS = 700;

type LessonContentEditorProps = {
  initial: EditorContent;
  languages: readonly CodeLanguage[];
  imageAccept: string;
  save: (json: string) => Promise<MediaActionResult>;
  imageActions: {
    request: (file: UploadRequest) => Promise<MediaActionResult<{ ticket: UploadTicket }>>;
    complete: (assetId: string) => Promise<MediaActionResult<{ image: UploadedImage }>>;
  };
};

type ImageStep =
  | { step: "idle" }
  | { step: "uploading"; filename: string; percent: number }
  | { step: "describing"; image: UploadedImage; filename: string };

const toolButton =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[8px] border-0 px-2.5 text-[15px] leading-none text-ink hover:bg-surface-sunken aria-pressed:bg-surface-sunken aria-pressed:ring-[1.5px] aria-pressed:ring-ink disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Barre d'outils au clavier (motif ARIA « toolbar ») : un seul arrêt de tabulation, les flèches
 * gauche et droite passent d'un outil à l'autre.
 */
function useRovingToolbar() {
  const [active, setActive] = useState(0);
  const items = (index: number) => ({
    "data-toolbar-item": index,
    tabIndex: index === active ? 0 : -1,
    onFocus: () => setActive(index),
  });
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const all = [
      ...event.currentTarget.querySelectorAll<HTMLElement>("[data-toolbar-item]"),
    ].filter((element) => !element.hasAttribute("disabled"));
    const current = all.findIndex((element) => element === document.activeElement);
    if (current === -1) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? all.length - 1
          : (current + (event.key === "ArrowRight" ? 1 : -1) + all.length) % all.length;
    all[next]?.focus();
  }
  return { items, onKeyDown };
}

/**
 * ADM-06 : « Résumé de la leçon » (maquette « Éditeur de cours ») : gras, italique, titre, bloc de
 * code avec son langage, encadré « À retenir », surligneur, et images (ajout validé le 12/12).
 * Les listes se créent en tapant « - » ou « 1. ». Enregistrement automatique.
 */
export function LessonContentEditor({
  initial,
  languages,
  imageAccept,
  save,
  imageActions,
}: LessonContentEditorProps) {
  const labelId = useId();
  const hintId = useId();
  const toolbar = useRovingToolbar();
  const [saving, setSaving] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [image, setImage] = useState<ImageStep>({ step: "idle" });
  const [imageError, setImageError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [language, setLanguage] = useState<CodeLanguage>(languages[0] ?? "jsx");
  const latest = useRef<JSONContent | null>(null);
  const timer = useRef<number | null>(null);
  const queue = useRef(Promise.resolve());
  const upload = useRef<AbortController | null>(null);
  const saveRef = useRef(save);
  useReportEditorStatus(saving > 0 || image.step === "uploading", error !== null);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  /** Envoie le dernier état du document ; les envois partent dans l'ordre. */
  function flush() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    const content = latest.current;
    if (!content) return;
    latest.current = null;
    setSaving((count) => count + 1);
    queue.current = queue.current.then(async () => {
      const result = await saveRef.current(JSON.stringify(content));
      setError(result.ok ? null : result.message);
      setSaving((count) => count - 1);
    });
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] },
        codeBlock: { defaultLanguage: languages[0] ?? "jsx" },
        // Hors de la barre de la maquette : refusés aussi par le serveur.
        blockquote: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: false,
      }),
      Highlight,
      Callout,
      LessonImage,
    ],
    content: initial,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        "aria-describedby": hintId,
        class: "lesson-content min-h-[110px] p-4 outline-none",
      },
    },
    onUpdate: ({ editor: current }) => {
      latest.current = normalizeContent(current.getJSON(), languages);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, DEBOUNCE_MS);
    },
    onBlur: () => {
      if (timer.current !== null) flush();
    },
  });

  // Quitter la leçon (autre leçon, autre page) enregistre ce qui attendait encore.
  useEffect(
    () => () => {
      upload.current?.abort();
      if (latest.current) void saveRef.current(JSON.stringify(latest.current));
    },
    [],
  );

  const state = useEditorState({
    editor,
    selector: ({ editor: current }: { editor: Editor | null }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      heading: current?.isActive("heading", { level: 2 }) ?? false,
      codeBlock: current?.isActive("codeBlock") ?? false,
      callout: current?.isActive("callout") ?? false,
      highlight: current?.isActive("highlight") ?? false,
      codeLanguage: current?.getAttributes("codeBlock")["language"],
    }),
  });
  const activeLanguage =
    languages.find((item) => state?.codeBlock && item === state.codeLanguage) ?? language;

  async function startImage(file: File) {
    if (!editor || image.step !== "idle") return;
    setImageError(null);
    setImage({ step: "uploading", filename: file.name, percent: 0 });
    const announced = await imageActions.request({ filename: file.name, sizeBytes: file.size });
    if (!announced.ok) {
      setImage({ step: "idle" });
      setImageError(announced.message);
      return;
    }
    upload.current = new AbortController();
    try {
      await uploadFile(announced.ticket, file, {
        signal: upload.current.signal,
        onProgress: (percent) => setImage({ step: "uploading", filename: file.name, percent }),
      });
    } catch (failure) {
      setImage({ step: "idle" });
      if (!isAbort(failure)) setImageError(fr.admin.courses.media.failed);
      return;
    } finally {
      upload.current = null;
    }
    const confirmed = await imageActions.complete(announced.ticket.assetId);
    if (!confirmed.ok) {
      setImage({ step: "idle" });
      setImageError(confirmed.message);
      return;
    }
    setImage({ step: "describing", image: confirmed.image, filename: file.name });
  }

  function insertImage(alt: string) {
    if (!editor || image.step !== "describing") return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: "image",
        attrs: { src: image.image.url, alt, assetId: image.image.assetId },
      })
      .run();
    setImage({ step: "idle" });
    setAnnouncement(t.imageAdded);
  }

  const run = (command: (editor: Editor) => void) => () => {
    if (editor) command(editor);
  };

  let index = 0;
  const tool = () => toolbar.items(index++);

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-[14px] leading-none font-semibold">
        {t.label}
      </span>
      <div className="overflow-hidden rounded-[12px] border-[1.5px] border-line-strong bg-surface">
        <div
          role="toolbar"
          aria-label={t.toolbar}
          onKeyDown={toolbar.onKeyDown}
          className="flex flex-wrap items-center gap-1 border-b border-line bg-bg p-2"
        >
          <button
            type="button"
            {...tool()}
            aria-label={t.bold}
            aria-pressed={state?.bold ?? false}
            onClick={run((e) => e.chain().focus().toggleBold().run())}
            className={cn(toolButton, "font-bold")}
          >
            B
          </button>
          <button
            type="button"
            {...tool()}
            aria-label={t.italic}
            aria-pressed={state?.italic ?? false}
            onClick={run((e) => e.chain().focus().toggleItalic().run())}
            className={cn(toolButton, "font-[Georgia,serif] font-medium italic")}
          >
            I
          </button>
          <button
            type="button"
            {...tool()}
            aria-label={t.heading}
            aria-pressed={state?.heading ?? false}
            onClick={run((e) => e.chain().focus().toggleHeading({ level: 2 }).run())}
            className={cn(toolButton, "text-[14px] font-bold")}
          >
            H2
          </button>
          <button
            type="button"
            {...tool()}
            aria-label={t.codeBlock}
            aria-pressed={state?.codeBlock ?? false}
            onClick={run((e) =>
              e.chain().focus().toggleCodeBlock({ language: activeLanguage }).run(),
            )}
            className={cn(
              toolButton,
              "bg-ink font-mono text-[13px] font-semibold text-on-ink hover:bg-ink aria-pressed:bg-ink aria-pressed:ring-2 aria-pressed:ring-declic",
            )}
          >
            {t.codeBlockLabel}
          </button>
          <label className="inline-flex items-center gap-1.5 text-[12px] leading-none font-semibold text-ink-muted">
            {t.language}
            <select
              {...tool()}
              value={activeLanguage}
              onChange={(event) => {
                const next = languages.find((item) => item === event.target.value);
                if (!next) return;
                setLanguage(next);
                if (state?.codeBlock) {
                  editor?.chain().focus().updateAttributes("codeBlock", { language: next }).run();
                }
              }}
              className="min-h-11 rounded-[8px] border-[1.5px] border-line-strong bg-surface px-2 font-mono text-[13px] font-medium text-ink"
            >
              {languages.map((item) => (
                <option key={item} value={item}>
                  {t.languages[item]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            {...tool()}
            aria-label={t.calloutAria}
            aria-pressed={state?.callout ?? false}
            onClick={run((e) => e.chain().focus().toggleWrap("callout").run())}
            className={cn(
              toolButton,
              "bg-declic-soft text-[13px] font-semibold text-on-declic-soft hover:bg-declic-soft aria-pressed:bg-declic-soft",
            )}
          >
            {t.callout}
          </button>
          <button
            type="button"
            {...tool()}
            aria-label={t.highlight}
            aria-pressed={state?.highlight ?? false}
            onClick={run((e) => e.chain().focus().toggleHighlight().run())}
            className={cn(
              toolButton,
              "bg-surligneur text-[13px] font-semibold hover:bg-surligneur aria-pressed:bg-surligneur",
            )}
          >
            {t.highlight}
          </button>
          <FilePicker
            {...tool()}
            accept={imageAccept}
            onFile={(file) => void startImage(file)}
            disabled={image.step !== "idle"}
            aria-label={t.imageAria}
            variant="ghost"
            size="sm"
            className={cn(
              toolButton,
              "border-[1.5px] border-line-strong bg-surface text-[13px] font-semibold",
            )}
          >
            {t.image}
          </FilePicker>
        </div>
        {image.step === "uploading" ? (
          <div className="border-b border-line p-4">
            <UploadProgress
              state={{ phase: "uploading", filename: image.filename, percent: image.percent }}
              onCancel={() => upload.current?.abort()}
            />
          </div>
        ) : null}
        {image.step === "describing" ? (
          <ImageAltForm
            image={image.image}
            filename={image.filename}
            onInsert={insertImage}
            onCancel={() => setImage({ step: "idle" })}
          />
        ) : null}
        <TiptapContent editor={editor} />
      </div>
      <p id={hintId} className="m-0 text-[13px] leading-[1.5] text-ink-muted">
        {t.shortcuts}
      </p>
      {imageError ? <EditorAlert>{imageError}</EditorAlert> : null}
      {error ? <EditorAlert>{error}</EditorAlert> : null}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function EditorAlert({ children }: { children: ReactNode }) {
  return (
    <Alert variant="error">
      <AlertDescription className="text-body">{children}</AlertDescription>
    </Alert>
  );
}

/** Après l'envoi : le texte alternatif est obligatoire avant d'insérer l'image. */
function ImageAltForm({
  image,
  filename,
  onInsert,
  onCancel,
}: {
  image: UploadedImage;
  filename: string;
  onInsert: (alt: string) => void;
  onCancel: () => void;
}) {
  const [alt, setAlt] = useState("");
  const [missing, setMissing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  return (
    <div className="flex flex-wrap items-start gap-4 border-b border-line bg-bg p-4">
      {/* Aperçu de l'image qui vient d'être envoyée : sa description est saisie à côté. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- URL signée du stockage, déjà dimensionnée */}
      <img src={image.url} alt="" className="h-20 w-28 rounded-[8px] object-cover" />
      <div className="flex min-w-[220px] flex-1 flex-col gap-3">
        <Field
          id={`alt-${image.assetId}`}
          label={t.imageAlt}
          hint={t.imageAltHint}
          error={missing ? t.imageAltRequired : undefined}
        >
          <Input
            ref={input}
            value={alt}
            maxLength={300}
            onChange={(event) => {
              setAlt(event.target.value);
              setMissing(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (alt.trim()) onInsert(alt.trim());
                else setMissing(true);
              }
            }}
          />
        </Field>
        <p className="m-0 text-[13px] break-all text-ink-muted">{filename}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => (alt.trim() ? onInsert(alt.trim()) : setMissing(true))}
          >
            {t.imageInsert}
          </Button>
          <Button type="button" variant="secondary" size="md" onClick={onCancel}>
            {t.imageCancel}
          </Button>
        </div>
      </div>
    </div>
  );
}
