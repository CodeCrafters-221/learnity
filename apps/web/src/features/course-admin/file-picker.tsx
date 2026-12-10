"use client";

import { Button, type ButtonProps } from "@learnity/ui";
import { useRef } from "react";

type FilePickerProps = Omit<ButtonProps, "onClick" | "type"> & {
  accept: string;
  onFile: (file: File) => void;
};

/**
 * Bouton qui ouvre le sélecteur de fichiers. Le champ fichier natif reste caché : c'est le
 * bouton, avec son libellé explicite, qui reçoit le focus et le clic.
 */
export function FilePicker({ accept, onFile, children, ...button }: FilePickerProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = ""; // Choisir deux fois le même fichier relance l'envoi.
          if (file) onFile(file);
        }}
      />
      <Button type="button" onClick={() => input.current?.click()} {...button}>
        {children}
      </Button>
    </>
  );
}
