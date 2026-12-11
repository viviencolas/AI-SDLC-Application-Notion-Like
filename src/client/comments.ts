import type { Comment } from "../shared/types.js";

export interface SubmitCommentResult {
  ok: boolean;
  comment?: Comment;
  draft: string;
  error?: string;
}

const SERVICE_UNAVAILABLE_ERROR = "le service d'enregistrement des commentaires est indisponible";

const pad2 = (value: number): string => String(value).padStart(2, "0");

export function formatCommentTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

export async function submitComment(
  draft: string,
  publish: (content: string) => Promise<Comment>,
): Promise<SubmitCommentResult> {
  try {
    const comment = await publish(draft);
    return { ok: true, comment, draft: "" };
  } catch {
    return {
      ok: false,
      draft,
      error: SERVICE_UNAVAILABLE_ERROR,
    };
  }
}
