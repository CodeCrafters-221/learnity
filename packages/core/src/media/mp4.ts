// Durée d'un fichier MP4 / MOV (format ISO BMFF), lue dans la boîte `moov › mvhd`.
// Sert au faux hébergeur vidéo : un vrai hébergeur renvoie la durée après l'encodage.

/** Lit des octets du fichier ; moins que demandé en fin de fichier. */
export type ReadRange = (offset: number, length: number) => Promise<Uint8Array>;

const HEADER_BYTES = 16;
/** Plafond de la boîte moov lue en mémoire (les vidéos de cours en sont très loin). */
const MAX_MOOV_BYTES = 8 * 1024 * 1024;

function ascii(bytes: Uint8Array, start: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + 4));
}

/** Taille et type d'une boîte, et longueur de son en-tête ; `null` si illisible. */
function boxHeader(
  bytes: Uint8Array,
  fileSize: number,
  offset: number,
): { size: number; type: string; headerBytes: number } | null {
  if (bytes.length < 8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let size = view.getUint32(0);
  let headerBytes = 8;
  if (size === 1) {
    if (bytes.length < 16) return null;
    size = Number(view.getBigUint64(8));
    headerBytes = 16;
  } else if (size === 0) {
    size = fileSize - offset; // La boîte va jusqu'à la fin du fichier.
  }
  if (size < headerBytes) return null;
  return { size, type: ascii(bytes, 4), headerBytes };
}

/** Durée en secondes (arrondie), ou `null` si le fichier n'est pas un MP4 lisible. */
export async function readMp4DurationSec(
  read: ReadRange,
  fileSize: number,
): Promise<number | null> {
  let offset = 0;
  while (offset + 8 <= fileSize) {
    const header = boxHeader(await read(offset, HEADER_BYTES), fileSize, offset);
    if (!header) return null;
    if (header.type === "moov") {
      const length = header.size - header.headerBytes;
      if (length > MAX_MOOV_BYTES) return null;
      return durationInMoov(await read(offset + header.headerBytes, length));
    }
    offset += header.size;
  }
  return null;
}

function durationInMoov(moov: Uint8Array): number | null {
  let offset = 0;
  while (offset + 8 <= moov.length) {
    const header = boxHeader(moov.subarray(offset), moov.length - offset, 0);
    if (!header) return null;
    if (header.type === "mvhd") {
      const body = moov.subarray(offset + header.headerBytes, offset + header.size);
      const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
      if (body.length < 4) return null;
      const version = body[0];
      // version 0 : dates sur 32 bits ; version 1 : sur 64 bits.
      const [timescaleAt, durationAt, durationBytes] = version === 1 ? [20, 24, 8] : [12, 16, 4];
      if (body.length < durationAt + durationBytes) return null;
      const timescale = view.getUint32(timescaleAt);
      const duration =
        durationBytes === 8 ? Number(view.getBigUint64(durationAt)) : view.getUint32(durationAt);
      if (timescale === 0) return null;
      return Math.round(duration / timescale);
    }
    offset += header.size;
  }
  return null;
}
