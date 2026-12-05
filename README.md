# Knowledge Docs

Team document library. People store a document as a title and pasted text. Saving splits the text into chunks. Search ranks those chunks by keyword overlap, quotes the top chunks, and lists the source titles.

There is no embedding provider, no vector database, and no binary file parser. `INDEX_DOC` is the hook for a future vector step: the worker sets `indexedAt` and leaves the chunks alone.

Website: https://imrandev.bd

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
