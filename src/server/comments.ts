import { randomUUID } from "node:crypto";
import type { Comment } from "../shared/types.js";
import { sql } from "./db.js";
import { HttpError } from "./errors.js";
import { getPage } from "./pages.js";

const MAX_COMMENT_LENGTH = 2000;
const COMMENT_COLUMNS = "id, page_id, author, content, created_at";
const EMPTY_COMMENT_ERROR = "Les commentaires vides ne sont pas autorisés";
const COMMENT_TOO_LONG_ERROR = `Commentaire : ${MAX_COMMENT_LENGTH} caractères maximum.`;

interface CommentRow {
  id: string;
  page_id: string;
  author: string;
  content: string;
  created_at: Date | string;
}

export interface CreateCommentInput {
  author?: unknown;
  content?: unknown;
}

const toComment = (row: CommentRow): Comment => ({
  id: row.id,
  pageId: row.page_id,
  author: row.author,
  content: row.content,
  createdAt: new Date(row.created_at).toISOString(),
});

function normalizeCommentContent(rawContent: unknown): string {
  if (typeof rawContent !== "string") {
    throw new HttpError(400, EMPTY_COMMENT_ERROR);
  }
  const normalized = rawContent.replace(/\r\n?/g, "\n");
  if (normalized.trim().length === 0) {
    throw new HttpError(400, EMPTY_COMMENT_ERROR);
  }
  if (normalized.length > MAX_COMMENT_LENGTH) {
    throw new HttpError(400, COMMENT_TOO_LONG_ERROR);
  }
  return normalized;
}

export async function listComments(pageId: string): Promise<Comment[]> {
  const rows = await sql<CommentRow>(
    `select ${COMMENT_COLUMNS} from comments where page_id = $1 order by created_at asc, id asc`,
    [pageId],
  );
  return rows.map(toComment);
}

export async function createComment(pageId: string, input: CreateCommentInput): Promise<Comment> {
  await getPage(pageId);

  const content = normalizeCommentContent(input.content);
  const author = typeof input.author === "string" ? input.author.trim() : "";

  const [row] = await sql<CommentRow>(
    `insert into comments (id, page_id, author, content) values ($1, $2, $3, $4) returning ${COMMENT_COLUMNS}`,
    [randomUUID(), pageId, author, content],
  );
  if (!row) {
    throw new HttpError(500, "Échec de l'enregistrement du commentaire.");
  }
  return toComment(row);
}
