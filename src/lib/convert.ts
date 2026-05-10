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
    entries.push({ tag: "01", value: "12" });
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
      entries.push({ tag: "54", value: amountStr });
    }
  } else {
    // Jika tidak ada amount, hapus tag 54 untuk memastikan dinamis tanpa nominal
    if (idx54 >= 0) entries.splice(idx54, 1);
  }

  // 4. Urutkan tag secara menaik (ascending 00 -> 62) sesuai standar EMVCo
  entries.sort((a, b) => a.tag.localeCompare(b.tag));

  // 5. Bangun payload tanpa CRC, hitung CRC, lalu tambahkan
  const payloadWithoutCRC = buildPayloadCorrect(entries);
  const payloadToHash = payloadWithoutCRC + "6304";
  const crcHex = crc16CCITT(payloadToHash);
  entries.push({ tag: "63", value: crcHex }); // CRC value = 4 digit CRC

  return buildPayloadCorrect(entries);
}
