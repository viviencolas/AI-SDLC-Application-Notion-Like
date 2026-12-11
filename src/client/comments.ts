import type { Comment } from "../shared/types.js";

export interface SubmitCommentResult {
  ok: boolean;
  comment?: Comment;
  draft: string;
  error?: string;
}

export function formatCommentTimestamp(_isoDate: string): string {
  throw new Error("Not implemented");
}

export async function submitComment(
  _draft: string,
  _publish: (content: string) => Promise<Comment>,
): Promise<SubmitCommentResult> {
  throw new Error("Not implemented");
}
