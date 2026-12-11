import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCommentTimestamp, submitComment } from "../src/client/comments.js";

process.env.PGLITE_DIR = "memory://";
const { createPage, getPage } = await import("../src/server/pages.js");
const { createComment, listComments } = await import("../src/server/comments.js");

test("CA1 — publier un commentaire l'enregistre avec l'auteur et l'horodatage sans modifier la page", async () => {
  const page = await createPage({
    title: "Plan de lancement",
    blocks: [{ type: "paragraph", text: "Contenu initial de la page" }],
  });
  const before = await getPage(page.id);
  const start = Date.now();

  const created = await createComment(page.id, {
    author: "Hugo",
    content: "Merci de vérifier le planning",
  });

  const comments = await listComments(page.id);
  assert.equal(comments.length, 1);
  assert.equal(comments[0]?.id, created.id);
  assert.equal(comments[0]?.content, "Merci de vérifier le planning");
  assert.equal(comments[0]?.author, "Hugo");

  const createdTime = Date.parse(comments[0]?.createdAt ?? "");
  assert.ok(!Number.isNaN(createdTime), "horodatage ISO valide attendu");
  assert.ok(Math.abs(createdTime - start) < 60_000, "écart inférieur à une minute attendu");

  const after = await getPage(page.id);
  assert.equal(after.title, before.title);
  assert.deepEqual(after.blocks, before.blocks);
});

test("CA1 — le formatage de l'horodatage produit jj/MM/aaaa HH:mm:ss", () => {
  const date = new Date(2026, 11, 11, 9, 5, 3);
  const formatted = formatCommentTimestamp(date.toISOString());
  assert.equal(formatted, "11/12/2026 09:05:03");
});

test("CA1 — cas d'erreur : publier un commentaire sur une page inexistante renvoie 404", async () => {
  await assert.rejects(
    createComment("page-inexistante", { author: "Hugo", content: "Merci de vérifier le planning" }),
    { status: 404 },
  );
});

test("CA2 — un commentaire vide est refusé avec le message exact", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  await assert.rejects(createComment(page.id, { author: "Hugo", content: "" }), {
    status: 400,
    message: "Les commentaires vides ne sont pas autorisés",
  });
  assert.equal((await listComments(page.id)).length, 0);
});

test("CA2 — cas limite : un commentaire composé uniquement d'espaces, tabulations et sauts de ligne est refusé", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  await assert.rejects(createComment(page.id, { author: "Hugo", content: "  \t\n\r\n  " }), {
    status: 400,
    message: "Les commentaires vides ne sont pas autorisés",
  });
  assert.equal((await listComments(page.id)).length, 0);
});

test("CA3 — un commentaire d'exactement 2 000 unités UTF-16 est publié sans troncature", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  const content = "a".repeat(2000);
  const created = await createComment(page.id, { author: "Hugo", content });
  assert.equal(created.content.length, 2000);
  assert.equal(created.content, content);

  const comments = await listComments(page.id);
  assert.equal(comments.length, 1);
  assert.equal(comments[0]?.content, content);
});

test("CA3 — cas limite : la normalisation CRLF en LF permet de publier 2 000 unités UTF-16 après normalisation", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  const rawWithCrlf = "a".repeat(1999) + "\r\n";
  const expectedNormalized = "a".repeat(1999) + "\n";
  const created = await createComment(page.id, { author: "Hugo", content: rawWithCrlf });
  assert.equal(created.content.length, 2000);
  assert.equal(created.content, expectedNormalized);
});

test("CA4 — un commentaire de 2 001 unités UTF-16 est bloqué avec le message exact", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  const content = "a".repeat(2001);
  await assert.rejects(createComment(page.id, { author: "Hugo", content }), {
    status: 400,
    message: "Commentaire : 2000 caractères maximum.",
  });
  assert.equal((await listComments(page.id)).length, 0);
});

test("CA4 — cas limite : un emoji (2 unités UTF-16) portant la longueur à 2 001 est bloqué", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  const content = "a".repeat(1999) + "😀";
  assert.equal(content.length, 2001);
  await assert.rejects(createComment(page.id, { author: "Hugo", content }), {
    status: 400,
    message: "Commentaire : 2000 caractères maximum.",
  });
  assert.equal((await listComments(page.id)).length, 0);
});

test("CA5 — en cas d'erreur du service d'enregistrement, le texte est conservé et le message exact est retourné", async () => {
  const draft = "Merci de vérifier le planning";
  const result = await submitComment(draft, async () => {
    throw new Error("Service indisponible");
  });
  assert.equal(result.ok, false);
  assert.equal(result.draft, draft);
  assert.equal(result.error, "le service d'enregistrement des commentaires est indisponible");
  assert.equal(result.comment, undefined);
});

test("CA5 — cas limite : après un échec d'enregistrement, aucun commentaire n'est persisté", async () => {
  const page = await createPage({ title: "Plan de lancement" });
  const result = await submitComment("Merci de vérifier le planning", async () => {
    throw new Error("HTTP 503");
  });
  assert.equal(result.ok, false);
  const persisted = await listComments(page.id);
  assert.equal(persisted.length, 0);
});
