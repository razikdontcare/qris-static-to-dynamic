export default function encodeLength(length: number): string {
  if (length > 99) {
    throw new Error(
      `Length exceeds maximum allowed EMVCo length (99): ${length}`,
    );
  }
  return length.toString(10).padStart(2, "0");
}
