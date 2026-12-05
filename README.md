# Knowledge Docs

Team document library. People store a document as a title and pasted text. Saving splits the text into chunks. Search ranks those chunks by keyword overlap, quotes the top chunks, and lists the source titles.

There is no embedding provider, no vector database, and no binary file parser. `INDEX_DOC` is the hook for a future vector step: the worker sets `indexedAt` and leaves the chunks alone.

Website: https://imrandev.bd

## Features

- **Chunking.** A blank line starts a new chunk. If a paragraph is longer than about 500 characters, it is split at the last space at or before that length. Each chunk keeps a position, starting at zero. Editing the text replaces the chunks and clears indexedAt.
- **Scoring.** The query is split into distinct words of two letters or more. A chunk scores one point for each of those words that appears as a whole word in its text. Higher scores rank first. Equal scores keep the earlier position. The answer panel quotes the top chunks and lists the source titles those quotes came from.
- **The search flag and the queue.** searchEnabled is a setting. When it is off, the search page stops ranking and does not record a query. Admins turn it back on from settings. INDEX_DOC is a job whose payload is a document id. Running the queue, from the admin button or from npm run jobs, sets indexedAt. That stamp is reserved for a future vector step. Keyword search already uses the chunks.
- **The handbook is in the library.** Search for sick leave, receipts, or password. The answer quotes the chunk and names the source title.
- **Security policy is waiting on INDEX_DOC.** Keyword search already uses its chunks. Run the pending job to stamp indexedAt.
- **Titles stay literal.** Keep everyday words in the title. People search for receipt, not reimbursement memorandum.

## Setup

```bash
npm install
npx prisma db push
npm run db:seed
npm run build
```

Copy `.env.example` to `.env` if you do not already have one. `DATABASE_URL` points at a SQLite file. `JWT_SECRET` must be at least 16 characters.

```bash
npm run dev
```

Run the queue from the admin Jobs screen, or from the terminal:

```bash
npm run jobs
```

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@knowledgedocs.test | Admin12345! |
| Staff (librarian) | staff@knowledgedocs.test | Staff12345! |
| Member | user@knowledgedocs.test | User12345! |

New registrations become members. Staff can edit accounts and cannot change roles or delete users. That limit is stored on the role and checked again in the server actions.

Sessions are httpOnly JWTs (`knowledge_session`), signed with `jose`. Middleware sends anonymous visitors from `/app` and `/admin` to `/login`.

## Search

1. Split the body on blank lines.
2. If a paragraph is longer than about 500 characters, cut it at the last space at or before 500.
3. Store each piece as a `Chunk` with `position` starting at 0.
4. A query becomes distinct words of two or more letters.
5. A chunk scores one point for each of those words found as a whole word in its text.
6. Higher scores rank first. Ties keep the earlier position.
7. The answer panel quotes the top chunks and lists their document titles.

`searchEnabled` (a `Setting`) turns ranking and query recording off. Keyword search does not wait for `indexedAt`.

## Job

`INDEX_DOC` payload: `{ "documentId": "..." }`. Pending jobs run from **Admin → Jobs → Run pending jobs** or `npm run jobs`. The worker sets `indexedAt`. Unknown types fail and keep `lastError`. Saving a document replaces chunks, clears `indexedAt` when the text changes, and enqueues the job.

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`, `/server-error`.

Library: `/app`, `/app/documents`, `/app/documents/new`, `/app/documents/[id]`, `/app/documents/[id]/edit`, `/app/collections`, `/app/collections/[id]`, `/app/search`, `/app/profile`, `/app/settings`.

Admin: `/admin`, `/admin/users`, `/admin/roles`, `/admin/documents`, `/admin/collections`, `/admin/searches`, `/admin/jobs`, `/admin/audit`, `/admin/settings`, `/admin/notifications`, `/admin/export`, `/admin/export/documents` (CSV), `/admin/blog`, `/admin/contacts`, `/admin/testimonials`, `/admin/pricing`, `/admin/media`.

Failed renders use `src/app/error.tsx`. `/server-error` is the designed stop. There is no `/500` route.

## Models

`User`, `Role`, `Permission`, `RolePermission`, `Collection`, `Document` (`title`, `body`, `indexedAt`), `Chunk` (`documentId`, `position`, `text`), `SearchQuery` (`query`, `resultCount`), `Notification`, `AuditLog`, `MediaAsset`, `Setting`, `BlogPost`, `ContactMessage`, `Testimonial`, `PricingPlan`, `Job`.

Permissions live in the database. The seed grants every permission to `ADMIN`, and the same set to `STAFF` except `roles.write` and `users.delete`.

## Seed

Harborline Studio handbook: time off (including sick leave), expenses and receipts, and security for accounts and devices. Each policy has a paragraph longer than 500 characters so the splitter runs, plus blank lines so sections stay separate chunks. The security policy is left unindexed with a pending `INDEX_DOC` job.

## Contact
Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
