import { randomUUID } from "node:crypto";
import type { Comment } from "../shared/types.js";
import { sql } from "./db.js";
import { HttpError } from "./errors.js";
import { getPage } from "./pages.js";

const MAX_COMMENT_LENGTH = 2000;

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

export async function listComments(pageId: string): Promise<Comment[]> {
  const rows = await sql<CommentRow>(
    "select id, page_id, author, content, created_at from comments where page_id = $1 order by created_at asc, id asc",
    [pageId],
  );
  return rows.map(toComment);
}

export async function createComment(pageId: string, input: CreateCommentInput): Promise<Comment> {
  await getPage(pageId);

  if (typeof input.content !== "string") {
    throw new HttpError(400, "Les commentaires vides ne sont pas autorisés");
  }

  const normalized = input.content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (normalized.trim().length === 0) {
    throw new HttpError(400, "Les commentaires vides ne sont pas autorisés");
  }
  if (normalized.length > MAX_COMMENT_LENGTH) {
    throw new HttpError(400, "Commentaire : 2000 caractères maximum.");
  }

  const author = typeof input.author === "string" ? input.author.trim() : "";

  const [row] = await sql<CommentRow>(
    "insert into comments (id, page_id, author, content) values ($1, $2, $3, $4) returning id, page_id, author, content, created_at",
    [randomUUID(), pageId, author, normalized],
  );
  return toComment(row as CommentRow);
}
