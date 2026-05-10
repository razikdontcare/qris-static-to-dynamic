import { parseTLVToArray } from "./tlv-parser";
import { buildPayloadCorrect } from "./build-payload";
import crc16CCITT from "./crc16ccitt";

export default function staticToDynamic(
  qrisStatic: string,
  amount?: number,
): string {
  // Parse
  const entries = parseTLVToArray(qrisStatic);

  // 1. Ubah atau tambahkan Point of Initiation Method (tag 01)
  const idx01 = entries.findIndex((e) => e.tag === "01");
  if (idx01 >= 0) {
    entries[idx01].value = "12"; // Dynamic merchant-presented
  } else {
    // Sisipkan di awal setelah tag 00 (Payload Format Indicator)
    // Tag 00 biasanya ada di posisi pertama. Kita sisipkan setelah tag 00.
    // Sederhana: tambahkan di indeks 1 jika ada tag 00, else unshift.
    const idx00 = entries.findIndex((e) => e.tag === "00");
    if (idx00 >= 0) {
      entries.splice(idx00 + 1, 0, { tag: "01", value: "12" });
    } else {
      entries.unshift({ tag: "01", value: "12" });
    }
  }

  // 2. Hapus CRC (tag 63) jika ada, akan ditambahkan ulang
  const idx63 = entries.findIndex((e) => e.tag === "63");
  if (idx63 >= 0) entries.splice(idx63, 1);

  // 3. Jika amount diberikan, tambah/hapus tag 54 (Transaction Amount)
  const idx54 = entries.findIndex((e) => e.tag === "54");
  if (amount !== undefined) {
    const amountStr = amount.toString(); // tanpa desimal, integer IDR
    if (idx54 >= 0) {
      entries[idx54].value = amountStr;
    } else {
      // Tambahkan tag 54 sebelum tag 63 (yang sudah dihapus) — letakkan sebelum CRC
      // Masukkan di akhir array
      entries.push({ tag: "54", value: amountStr });
    }
  } else {
    // Jika tidak ada amount, hapus tag 54 untuk memastikan dinamis tanpa nominal
    if (idx54 >= 0) entries.splice(idx54, 1);
  }

  // 4. Bangun payload tanpa CRC, hitung CRC, lalu tambahkan
  const payloadWithoutCRC = buildPayloadCorrect(entries);
  const payloadToHash = payloadWithoutCRC + "6304";
  const crcHex = crc16CCITT(payloadToHash);
  entries.push({ tag: "63", value: crcHex }); // CRC value = 4 digit CRC

  return buildPayloadCorrect(entries);
}
