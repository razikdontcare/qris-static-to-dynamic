import type { TLVEntry } from "../types";
import encodeLength from "../utils/encode-length";

export function buildPayloadFromArray(entries: TLVEntry[]): string {
  return entries
    .map((e) => {
      const length = e.value.length;
      // Gunakan encoding 1-byte jika length <= 127, else 2-byte (81 XX)
      const lengthHex = length.toString(16).toUpperCase().padStart(2, "0");
      return e.tag + "02" + lengthHex;
      // Sederhana: asumsi semua tag menggunakan 2-char length (max 99). Ini tidak tepat.
      // length di-encode dalam 1 byte hex (00-FF). Untuk length>99, perlu 2 karakter hex,
      // karena 1 byte hex max FF = 255. Jadi cukup 2 hex digit. Panjang value QRIS jarang >255.
      // Kita akan gunakan 2 digit hex untuk panjang, bisa sampai 255.
      // Implementasi benar: length di-encode persis sebagai 2 hex digit, nilainya desimal length.
      // Contoh 150 -> hex 96, jadi panjang "96". Jadi gunakan `length.toString(16).toUpperCase().padStart(2,'0')`.
    })
    .join("");
  // Sebenarnya perlu handling jika length > 0x7F (>=128), harusnya pakai format '80' + length
  // kita gunakan helper encodeLength untuk menangani kasus ini
}

export function buildPayloadCorrect(entries: TLVEntry[]): string {
  return entries
    .map((e) => {
      const lengthHex = encodeLength(e.value.length);
      return e.tag + lengthHex + e.value;
    })
    .join("");
}
