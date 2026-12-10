import { describe, expect, it } from "vitest";

import { readMp4DurationSec } from "./mp4";
import { fakeMp4 } from "./test-helpers";

function reader(bytes: Uint8Array) {
  return async (offset: number, length: number) => bytes.slice(offset, offset + length);
}

describe("readMp4DurationSec", () => {
  it("ADM-05 reads the duration when moov is at the end", async () => {
    const file = fakeMp4({ seconds: 980 });
    expect(await readMp4DurationSec(reader(file), file.length)).toBe(980);
  });

  it("ADM-05 reads the duration of a fast-start file (moov first, 64-bit mvhd)", async () => {
    const file = fakeMp4({ seconds: 42, timescale: 90_000, version: 1, moovFirst: true });
    expect(await readMp4DurationSec(reader(file), file.length)).toBe(42);
  });

  it("ADM-05 returns null for a file that is not an MP4", async () => {
    const file = new TextEncoder().encode("ceci n'est pas une vidéo, juste du texte");
    expect(await readMp4DurationSec(reader(file), file.length)).toBeNull();
  });

  it("ADM-05 returns null for an MP4 without moov", async () => {
    const file = fakeMp4({ seconds: 10 }).slice(0, 40);
    expect(await readMp4DurationSec(reader(file), file.length)).toBeNull();
  });
});
