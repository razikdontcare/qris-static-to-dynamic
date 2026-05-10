import type { TLVEntry } from "../types";

export function parseTLVToArray(qris: string): TLVEntry[] {
  const entries: TLVEntry[] = [];
  let i = 0;
  while (i < qris.length) {
    if (i + 4 > qris.length) break;
    const tag = qris.substring(i, i + 2);
    const lengthStr = qris.substring(i + 2, i + 4);
    const length = parseInt(lengthStr, 10);

    if (isNaN(length)) {
      throw new Error(`Invalid length for tag ${tag}: ${lengthStr}`);
    }

    i += 4;
    const value = qris.substring(i, i + length);
    entries.push({ tag, value });
    i += length;
  }
  return entries;
}

export function parseTLV(qris: string): Record<string, string> {
  const tlv: Record<string, string> = {};
  const entries = parseTLVToArray(qris);
  for (const entry of entries) {
    tlv[entry.tag] = entry.value;
  }
  return tlv;
}
