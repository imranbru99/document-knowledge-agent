import { hash } from "bcryptjs";
import { chunkDocument } from "../src/lib/chunks";
import { PERMISSIONS, ROLE_GRANTS } from "../src/lib/permissions";
import { prisma } from "../src/lib/prisma";
import { searchDocuments } from "../src/lib/search";

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(15, 0, 0, 0);
  return date;
}

async function wipe() {
  await prisma.job.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.searchQuery.deleteMany();
  await prisma.chunk.deleteMany();
  await prisma.document.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
}

const timeOff = `Harborline Studio publishes this time-off policy so people can plan a week away without guessing which inbox still holds the old PDF.

Full-time people at Harborline Studio accrue paid vacation from their first day of work. In the first year the rate is one and one quarter days each month, which is fifteen days across the calendar year. After the first anniversary the rate becomes one and two thirds days each month, twenty days across the year. Anyone scheduled for at least twenty hours a week accrues at half the full-time rate for that same year of service. Vacation is requested on the shared calendar. An absence longer than two consecutive working days needs ten business days of notice, and the manager replies within three business days. Up to five unused vacation days roll into the next calendar year. Days above that cap are not paid out while the person is still employed. When someone leaves, unused vacation that was already accrued is paid on the final paycheck at the daily rate then in effect.

The studio closes on New Year's Day, Memorial Day, Independence Day, Labor Day, Thanksgiving, the Friday after Thanksgiving, and Christmas Day. If a holiday falls on a Saturday, the office is closed the Friday before. If it falls on a Sunday, the office is closed the Monday after. People who must cover a client install on a holiday get a replacement day within the same month.

Sick leave is separate from vacation. It is there for your own illness, an injury, or a medical appointment, and it is not drawn from the vacation balance. Full-time people receive eight sick days each calendar year. Part-time people scheduled for at least twenty hours a week receive four. Tell your manager as soon as you know you will be out. You do not need a doctor's note for the first three consecutive sick days. A longer absence needs a note so the studio can plan coverage. Unused sick days do not roll over and they are not paid out.`;

const expenses = `Harborline Studio reimburses ordinary costs of client work and of keeping the office running. This note is the version the finance desk uses when a receipt comes in.

Submit expenses within thirty days of the purchase. A request needs the date, the vendor, the business reason, and the project or the office budget it belongs to. Meals with a client include the names of the people who ate. Travel needs the destination and the dates. The finance desk pays approved requests on the next Friday payroll run. A request missing a receipt is sent back, not guessed.

Keep the itemized receipt, not only the card slip. The receipt has to show the vendor, the date, the amount, and what was bought. Photograph it the day you spend the money and attach the image path in the expense note. Alcohol is reimbursed only when a client is present and the total for drinks stays under forty dollars per person. Personal upgrades, such as a seat change you chose for comfort, stay on your own card. The studio covers coach fare, a standard hotel room, and ground transport between the airport, the hotel, and the client site.

Meals while you are traveling alone are capped at twenty dollars for breakfast, twenty-five for lunch, and forty for dinner, including tax and tip. If you host a client, say so in the note and use the client meal line instead of the travel meal cap. The studio does not reimburse minibar charges, in-room films, or laundry on a trip shorter than five nights.`;

const security = `Harborline Studio treats the handbook, client files, and the password manager as the same kind of trust. Read this before you connect a new laptop to the office network.

Every person has a named account. Shared logins are not allowed, including the studio social accounts and the printer admin page. Passwords are created in the password manager and are never reused from a personal account. A password is at least sixteen characters, and the manager may generate it. You turn on the authenticator prompt wherever the vendor offers it. You do not send a password by email, chat, or text, even to someone on staff. If a site asks you to paste a one-time code into a page you did not open yourself, stop and tell Chris Daley the same day. Laptops used for client work are enrolled in the studio inventory, carry full-disk encryption, and lock after five minutes. Personal machines may read email through the browser and may not download the client archive.

If you lose a laptop, a phone, or a badge, call the office line and then write Chris before you do anything else. He will revoke the sessions and the badge. Do not try to wipe a machine you cannot find. A suspected phishing message is forwarded to security@harborline.studio as an attachment, not opened. Visitors sign the paper log at the front desk and do not wander the studio unescorted. Client files leave the studio only through the project folder, not through a personal drive.`;

async function addDocument(input: {
  title: string;
  body: string;
  collectionId: string;
  userId: string;
  createdAt: Date;
  indexedAt: Date | null;
}) {
  const paragraphs = input.body.split(/\n\s*\n/).map((part) => part.trim());
  if (!paragraphs.some((part) => part.length > 500)) {
    throw new Error(`${input.title} needs a paragraph longer than 500 characters so the splitter is exercised.`);
  }
  const document = await prisma.document.create({
    data: {
      title: input.title,
      body: input.body,
      collectionId: input.collectionId,
      userId: input.userId,
      createdAt: input.createdAt,
      indexedAt: input.indexedAt,
    },
  });
  const pieces = chunkDocument(input.body);
  await prisma.chunk.createMany({
    data: pieces.map((text, position) => ({ documentId: document.id, position, text })),
  });
  const longest = Math.max(...pieces.map((piece) => piece.length));
  console.log(`${input.title}: ${pieces.length} chunks, longest ${longest} characters`);
  if (pieces.length < 2 || longest > 500) {
    throw new Error(`${input.title} did not chunk on blank lines and the 500 character boundary.`);
  }
  return document;
}

async function main() {
  await wipe();

  const permissionIds = new Map<string, string>();
  for (const permission of PERMISSIONS) {
    const row = await prisma.permission.create({ data: permission });
    permissionIds.set(permission.key, row.id);
  }

  const roleCopy = {
    ADMIN: "Full care of the library, including roles and removing accounts.",
    STAFF: "Tends documents, the queue, and the public site. Cannot change roles or delete users.",
    USER: "Reads the team library, searches it, and can paste documents of their own.",
  } as const;

  const roles = new Map<string, string>();
  for (const name of ["ADMIN", "STAFF", "USER"] as const) {
    const role = await prisma.role.create({ data: { name, description: roleCopy[name] } });
    roles.set(name, role.id);
    await prisma.rolePermission.createMany({
      data: ROLE_GRANTS[name].map((key) => ({
        roleId: role.id,
        permissionId: permissionIds.get(key)!,
      })),
    });
  }

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const amina = await prisma.user.create({
    data: {
      name: "Amina Rahman",
      email: "admin@knowledgedocs.test",
      passwordHash: adminHash,
      roleId: roles.get("ADMIN")!,
      timezone: "America/New_York",
      bio: "People operations lead at Harborline Studio. She publishes the handbook and keeps the search flag honest.",
    },
  });
  const chris = await prisma.user.create({
    data: {
      name: "Chris Daley",
      email: "staff@knowledgedocs.test",
      passwordHash: staffHash,
      roleId: roles.get("STAFF")!,
      timezone: "America/Chicago",
      bio: "Studio librarian. He names policies so a search for the everyday word still finds the paragraph.",
    },
  });
  const priya = await prisma.user.create({
    data: {
      name: "Priya Shah",
      email: "user@knowledgedocs.test",
      passwordHash: userHash,
      roleId: roles.get("USER")!,
      timezone: "America/Los_Angeles",
      bio: "Project coordinator. She searches the handbook before she asks the finance desk to guess.",
      digestEnabled: true,
    },
  });

  const people = await prisma.collection.create({
    data: {
      name: "People",
      description: "Time off, holidays, and sick leave for Harborline Studio.",
      userId: amina.id,
    },
  });
  const finance = await prisma.collection.create({
    data: {
      name: "Finance",
      description: "What the studio reimburses, and how a receipt gets paid.",
      userId: amina.id,
    },
  });
  const securityShelf = await prisma.collection.create({
    data: {
      name: "Security",
      description: "Accounts, devices, and what to do when something looks wrong.",
      userId: chris.id,
    },
  });

  const timeOffDoc = await addDocument({
    title: "Time off at Harborline Studio",
    body: timeOff,
    collectionId: people.id,
    userId: amina.id,
    createdAt: daysAgo(21),
    indexedAt: daysAgo(20),
  });
  const expenseDoc = await addDocument({
    title: "Expenses and receipts",
    body: expenses,
    collectionId: finance.id,
    userId: amina.id,
    createdAt: daysAgo(12),
    indexedAt: daysAgo(11),
  });
  const securityDoc = await addDocument({
    title: "Security on accounts and devices",
    body: security,
    collectionId: securityShelf.id,
    userId: chris.id,
    createdAt: daysAgo(3),
    indexedAt: null,
  });

  await prisma.job.create({
    data: {
      type: "INDEX_DOC",
      payload: JSON.stringify({ documentId: timeOffDoc.id }),
      status: "DONE",
      attempts: 1,
      userId: amina.id,
      startedAt: daysAgo(20),
      finishedAt: daysAgo(20),
      createdAt: daysAgo(20),
    },
  });
  await prisma.job.create({
    data: {
      type: "INDEX_DOC",
      payload: JSON.stringify({ documentId: expenseDoc.id }),
      status: "DONE",
      attempts: 1,
      userId: amina.id,
      startedAt: daysAgo(11),
      finishedAt: daysAgo(11),
      createdAt: daysAgo(11),
    },
  });
  await prisma.job.create({
    data: {
      type: "INDEX_DOC",
      payload: JSON.stringify({ documentId: securityDoc.id }),
      status: "PENDING",
      userId: chris.id,
      createdAt: daysAgo(3),
    },
  });
  await prisma.job.create({
    data: {
      type: "INDEX_DOC",
      payload: "{}",
      status: "FAILED",
      attempts: 1,
      lastError: "INDEX_DOC payload is missing documentId",
      userId: amina.id,
      finishedAt: daysAgo(2),
      createdAt: daysAgo(2),
    },
  });

  const queries = [
    ["sick leave", priya.id, 2],
    ["receipts", priya.id, 6],
    ["password", chris.id, 9],
    ["vacation days", amina.id, 16],
    ["lost laptop", chris.id, 28],
  ] as const;
  for (const [query, userId, days] of queries) {
    const { hits } = await searchDocuments(query);
    if (hits.length === 0) throw new Error(`Seed search "${query}" matched nothing.`);
    await prisma.searchQuery.create({
      data: { query, resultCount: hits.length, userId, createdAt: daysAgo(days) },
    });
  }

  await prisma.notification.createMany({
    data: [
      {
        userId: priya.id,
        title: "The handbook is in the library",
        body: "Search for sick leave, receipts, or password. The answer quotes the chunk and names the source title.",
        createdAt: daysAgo(1),
      },
      {
        userId: amina.id,
        title: "Security policy is waiting on INDEX_DOC",
        body: "Keyword search already uses its chunks. Run the pending job to stamp indexedAt.",
        createdAt: daysAgo(1),
      },
      {
        userId: chris.id,
        title: "Titles stay literal",
        body: "Keep everyday words in the title. People search for receipt, not reimbursement memorandum.",
        read: true,
        createdAt: daysAgo(8),
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: amina.id, action: "create", entity: "Document", entityId: timeOffDoc.id, meta: timeOffDoc.title, createdAt: daysAgo(21) },
      { userId: amina.id, action: "create", entity: "Document", entityId: expenseDoc.id, meta: expenseDoc.title, createdAt: daysAgo(12) },
      { userId: chris.id, action: "create", entity: "Document", entityId: securityDoc.id, meta: securityDoc.title, createdAt: daysAgo(3) },
      { userId: amina.id, action: "update", entity: "Setting", meta: "searchEnabled=true", createdAt: daysAgo(21) },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "searchEnabled", value: "true" },
      { key: "siteName", value: "Knowledge Docs" },
      { key: "supportEmail", value: "hello@knowledgedocs.test" },
    ],
  });

  await prisma.blogPost.create({
    data: {
      slug: "rank-chunks-by-the-words-you-typed",
      title: "Rank chunks by the words you typed",
      excerpt: "Keyword overlap is boring on purpose. A person can check the quote against the source title without trusting a hidden model.",
      published: true,
      publishedAt: daysAgo(14),
      authorId: chris.id,
      content: `A team handbook fails when the answer is a vibe. Knowledge Docs cuts pasted text into chunks and scores each chunk by how many of your words appear in it.

## What a point means

Each distinct query word of two letters or more is worth one point when it appears as a whole word in the chunk. The answer panel quotes the highest scores and lists the document titles those quotes came from. If two chunks tie, the earlier position wins.

## What we are not doing yet

There is no embedding call and no vector database. INDEX_DOC exists so a later step can stamp indexedAt. Until that step is real, the job only records that the document was queued. The chunks you can read are already the search index.`,
    },
  });
  await prisma.blogPost.create({
    data: {
      slug: "name-the-policy-with-the-word-people-use",
      title: "Name the policy with the word people use",
      excerpt: "A title like Expenses and receipts is easier to trust than a memo number nobody remembers on a Friday.",
      published: true,
      publishedAt: daysAgo(7),
      authorId: amina.id,
      content: `Chris keeps a short rule on the library desk: the title should contain the word someone will type when they are in a hurry.

## Receipts, not memoranda

If the finance note is about receipts, the title says receipts. Search still ranks the chunk text, and the source list shows the title beside the quote. A clever title that avoids the everyday word makes the source list harder to scan.

## Paste the text you mean

The library stores a title and the text you paste. It does not open a PDF, a docx file, or an image. If the policy matters, paste the sentences.`,
    },
  });

  await prisma.testimonial.createMany({
    data: [
      {
        name: "Nora Blake",
        role: "Office manager, Harborline Studio",
        quote: "We stopped emailing the handbook PDF. People paste the policy, and search quotes the paragraph that answers the question.",
      },
      {
        name: "Jonah Ellis",
        role: "Librarian, Harborline Studio",
        quote: "The score is keyword overlap. I can explain it to a new hire without a slide about vectors.",
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Desk",
        priceLabel: "$0",
        description: "For one team trying the handbook in a quiet week.",
        features: "Shared library\nKeyword chunk search\nThree roles: member, librarian, admin",
        sortOrder: 1,
      },
      {
        name: "Studio",
        priceLabel: "$18 per person / month",
        description: "For a studio that wants the queue, the audit log, and CSV export.",
        features: "Everything in Desk\nINDEX_DOC job queue\nAudit log and CSV export\nSearch flag for maintenance windows",
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Firm",
        priceLabel: "$36 per person / month",
        description: "For several collections and a librarian who edits the public site.",
        features: "Everything in Studio\nBlog, pricing, and testimonials\nSaved searches for the charts\nRoom for a later vector step on the same job",
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Elena Voss",
      email: "elena@fieldhouse.example",
      subject: "Handbook trial for a 30-person studio",
      message:
        "We have time off and expenses in a PDF that people cannot search. I want to know whether pasting the text and ranking chunks by keyword overlap is enough before we talk about embeddings.",
      status: "NEW",
      createdAt: daysAgo(4),
    },
  });

  await prisma.mediaAsset.create({
    data: {
      filename: "harborline-mark.svg",
      mimeType: "image/svg+xml",
      url: "/media/harborline-mark.svg",
      alt: "Harborline Studio mark, a letter H on an indigo square",
      userId: amina.id,
    },
  });

  console.log("Seeded Knowledge Docs for Harborline Studio.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
