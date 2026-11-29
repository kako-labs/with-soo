/** Keep the same operation ID when retrying an identical outgoing draft. */
export class DraftRequest {
  private previous?: { payload: string; id: string };

  identify<T extends object>(data: T): T & { requestId: string } {
    const payload = JSON.stringify(data);
    if (this.previous?.payload !== payload) {
      this.previous = { payload, id: newRequestId() };
    }
    return { ...data, requestId: this.previous.id };
  }

  clear() {
    this.previous = undefined;
  }
}

export function newRequestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // A phone opening the local preview over LAN HTTP may lack randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}
