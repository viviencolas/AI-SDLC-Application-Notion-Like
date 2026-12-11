# Contraintes Architecturales Strictes

- **Runtime :** Node.js 22+ en ESM natif (`"type": "module"`, extensions `.js` obligatoires dans les imports relatifs).
- **TypeScript :** Mode `strict: true`. L'utilisation de `any` ou `@ts-ignore` est strictement interdite.
- **Backend :** Utiliser uniquement le module natif `node:http`. Interdiction d'installer Express, Fastify ou tout autre framework HTTP.
- **Frontend :** TypeScript vanilla pur avec manipulation directe du DOM (`document.querySelector`, etc.). Aucun framework (pas de React, Vue, etc.).
- **Base de données :** PostgreSQL via PGlite en local/test et Neon en production. Toutes les requêtes SQL doivent obligatoirement passer par l'adaptateur `src/db.ts`.
- **Tests :** Utiliser le runner natif `node:test` et `node:assert/strict`.