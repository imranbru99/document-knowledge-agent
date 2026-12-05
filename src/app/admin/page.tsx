import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { BarChart } from "@/components/charts";
import { PageIntro, QueryBanner } from "@/components/ui";
import { shortDate, startOfWeek } from "@/lib/format";
import { one, type SearchParams } from "@/lib/query";
import { searchEnabled } from "@/lib/settings";

export default async function AdminHome({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const weeks = Array.from({ length: 8 }, (_, index) => {
    const start = startOfWeek(new Date());
    start.setDate(start.getDate() - (7 - index) * 7);
    return start;
  });
  const since = weeks[0];
  const [documents, searches, users, chunks, jobs, flag] = await Promise.all([
    prisma.document.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.searchQuery.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.user.count(),
    prisma.chunk.count(),
    prisma.job.count({ where: { status: "PENDING" } }),
    searchEnabled(),
  ]);
  const bucket = (dates: Date[]) =>
    weeks.map((start) => {
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return { label: shortDate(start), value: dates.filter((date) => date >= start && date < end).length };
    });

  return (
    <div className="grid gap-6">
      <PageIntro
        eyebrow="Admin"
        title="Library health"
        lede={`${users} people · ${chunks} chunks · ${jobs} jobs waiting · search ${flag ? "on" : "off"}.`}
        actions={
          <>
            <Link className="btn btn-primary" href="/admin/jobs">
              Jobs
            </Link>
            <Link className="btn btn-ghost" href="/admin/export">
              Export documents
            </Link>
          </>
        }
      />
      <QueryBanner error={one(params, "error")} notice={one(params, "notice")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart
          title="Documents added per week"
          description="Counts use the document’s created date, grouped Monday to Monday."
          points={bucket(documents.map((row) => row.createdAt))}
        />
        <BarChart
          title="Searches per week"
          description="Each recorded query, including repeats of the same words."
          points={bucket(searches.map((row) => row.createdAt))}
        />
      </div>
    </div>
  );
}
