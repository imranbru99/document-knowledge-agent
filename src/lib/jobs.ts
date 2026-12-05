import { prisma } from "./prisma";

export type JobRunResult = { processed: number; done: number; failed: number };

// INDEX_DOC payload: { "documentId": string }
// The worker stamps indexedAt. A future embedding step can replace the body of
// this branch and still receive the same job type from the existing screens.
// Keyword chunks are written when the document is saved. This job does not parse files.
export async function processPendingJobs(): Promise<JobRunResult> {
  const jobs = await prisma.job.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  let done = 0;
  let failed = 0;

  for (const job of jobs) {
    await prisma.job.update({
      where: { id: job.id },
      data: { status: "RUNNING", startedAt: new Date(), attempts: { increment: 1 } },
    });
    try {
      if (job.type !== "INDEX_DOC") {
        throw new Error(`Unknown job type ${job.type}`);
      }
      const payload = JSON.parse(job.payload) as { documentId?: string };
      if (!payload.documentId) throw new Error("INDEX_DOC payload is missing documentId");
      const document = await prisma.document.findUnique({ where: { id: payload.documentId } });
      if (!document) throw new Error("Document not found");
      await prisma.document.update({
        where: { id: document.id },
        data: { indexedAt: new Date() },
      });
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "DONE", finishedAt: new Date(), lastError: "" },
      });
      done += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Job failed";
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "FAILED", finishedAt: new Date(), lastError: message },
      });
      failed += 1;
    }
  }

  return { processed: jobs.length, done, failed };
}

export async function enqueueIndexDoc(documentId: string, userId: string) {
  const pending = await prisma.job.findMany({
    where: { type: "INDEX_DOC", status: { in: ["PENDING", "RUNNING"] } },
  });
  for (const job of pending) {
    try {
      const payload = JSON.parse(job.payload) as { documentId?: string };
      if (payload.documentId === documentId) return job;
    } catch {
      // A broken payload should not block a fresh job.
    }
  }
  return prisma.job.create({
    data: {
      type: "INDEX_DOC",
      payload: JSON.stringify({ documentId }),
      status: "PENDING",
      userId,
    },
  });
}
