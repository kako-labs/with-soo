import type { saveStudioChallenge } from "@/server/actions";
import { newRequestId } from "@/lib/draft-request";
import type { StudioChallenge } from "@/lib/types";

type SaveChallenge = typeof saveStudioChallenge;

export class StudioChallengeRequest {
  private requestId?: string;
  private initialPayload?: string;
  private payloadChanged = false;

  async save(
    input: Parameters<SaveChallenge>[0],
    write: SaveChallenge,
    recover: (saved: StudioChallenge) => void,
  ): Promise<StudioChallenge> {
    if (input.id) return write(input);

    const payload = JSON.stringify(input);
    this.initialPayload ??= payload;
    this.payloadChanged ||= this.initialPayload !== payload;
    this.requestId ??= newRequestId();
    const saved = await write({ ...input, requestId: this.requestId });
    if (!this.payloadChanged) return saved;

    // An earlier save may already have used this identity with different content.
    recover(saved);
    return write({ ...input, id: saved.id });
  }
}
