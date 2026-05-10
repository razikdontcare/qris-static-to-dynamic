import { buildPayloadCorrect } from "./build-payload";
import crc16CCITT from "./crc16ccitt";
import { parseTLVToArray } from "./tlv-parser";

export default function verifyCRC(qris: string): boolean {
  const finalEntries = parseTLVToArray(qris);
  const indexCRC = finalEntries.findIndex((e) => e.tag === "63");
  if (indexCRC >= 0) {
    const crcValue = finalEntries[indexCRC].value;
    const payloadCheck = buildPayloadCorrect(finalEntries.slice(0, indexCRC));
    const payloadToHash = payloadCheck + "6304";
    const computed = crc16CCITT(payloadToHash);
    return computed === crcValue;
  }
  return false;
}
