import { prisma } from "./prisma";
import { keywordsOf } from "./text";

export type ChunkHit = {
  chunkId: string;
  documentId: string;
  title: string;
  collection: string;
  position: number;
  text: string;
  hits: number;
  score: number;
  keywordCount: number;
  indexedAt: Date | null;
};

function wordPresent(haystack: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`).test(haystack);
}

export function scoreChunk(text: string, keywords: string[]) {
  const haystack = text.toLowerCase();
  const hits = keywords.reduce((count, word) => count + (wordPresent(haystack, word) ? 1 : 0), 0);
  return { hits, score: hits };
}

export async function searchDocuments(query: string) {
  const keywords = keywordsOf(query);
  if (keywords.length === 0) return { keywords, hits: [] as ChunkHit[] };

  const or = keywords.flatMap((word) => [
    { text: { contains: word } },
    { document: { title: { contains: word } } },
  ]);

  const chunks = await prisma.chunk.findMany({
    where: { OR: or },
    include: { document: { include: { collection: true } } },
  });

  const hits: ChunkHit[] = [];
  for (const chunk of chunks) {
    const scored = scoreChunk(chunk.text, keywords);
    const titleHaystack = chunk.document.title.toLowerCase();
    const titleHit = keywords.some((word) => wordPresent(titleHaystack, word));
    if (scored.hits === 0 && !titleHit) continue;
    hits.push({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      title: chunk.document.title,
      collection: chunk.document.collection?.name ?? "Unfiled",
      position: chunk.position,
      text: chunk.text,
      indexedAt: chunk.document.indexedAt,
      keywordCount: keywords.length,
      ...scored,
    });
  }

  hits.sort((a, b) => b.score - a.score || a.position - b.position || a.title.localeCompare(b.title));
  return { keywords, hits };
}
