// Outils des tests du module média (importés seulement par les *.test.ts).
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createLocalStorage } from "./local-storage";

function box(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + body.length);
  new DataView(out.buffer).setUint32(0, out.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(body, 8);
  return out;
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** MP4 minimal : ftyp, mdat, moov › mvhd (au début ou à la fin, version 0 ou 1). */
export function fakeMp4({
  seconds,
  timescale = 1000,
  version = 0,
  moovFirst = false,
}: {
  seconds: number;
  timescale?: number;
  version?: 0 | 1;
  moovFirst?: boolean;
}): Uint8Array {
  const mvhd = new Uint8Array(version === 1 ? 112 : 100);
  const view = new DataView(mvhd.buffer);
  mvhd[0] = version;
  if (version === 1) {
    view.setUint32(20, timescale);
    view.setBigUint64(24, BigInt(seconds * timescale));
  } else {
    view.setUint32(12, timescale);
    view.setUint32(16, seconds * timescale);
  }
  const ftyp = box("ftyp", new TextEncoder().encode("isom\0\0\0\0isomavc1"));
  const mdat = box("mdat", new Uint8Array(64));
  const moov = box("moov", box("mvhd", mvhd));
  return moovFirst ? concat(ftyp, moov, mdat) : concat(ftyp, mdat, moov);
}

/** Corps de requête lisible par `LocalStorage.receive`. */
export function bodyOf(bytes: Uint8Array) {
  return new Blob([new Uint8Array(bytes)]).stream();
}

export async function tempLocalStorage(now?: () => Date) {
  const dir = await mkdtemp(join(tmpdir(), "learnity-storage-"));
  return createLocalStorage({
    dir,
    secret: "secret-de-test-de-32-caracteres-minimum",
    routePath: "/api/stockage",
    now,
  });
}

/** Paramètres d'une URL signée relative (« /api/stockage?… »). */
export const queryOf = (url: string) => new URL(url, "http://localhost").searchParams;
