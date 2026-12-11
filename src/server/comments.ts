import type { Comment } from "../shared/types.js";

export interface CreateCommentInput {
  author?: unknown;
  content?: unknown;
}

export async function listComments(_pageId: string): Promise<Comment[]> {
  throw new Error("Not implemented");
}

export async function createComment(_pageId: string, _input: CreateCommentInput): Promise<Comment> {
  throw new Error("Not implemented");
}
