import { prisma } from "./prisma";

export const CHUNK_TARGET = 500;

export function chunkDocument(body: string): string[] {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const chunks: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= CHUNK_TARGET) {
      chunks.push(paragraph);
      continue;
    }
    let rest = paragraph;
    while (rest.length > CHUNK_TARGET) {
      let cut = rest.lastIndexOf(" ", CHUNK_TARGET);
      if (cut < Math.floor(CHUNK_TARGET * 0.6)) cut = CHUNK_TARGET;
      const piece = rest.slice(0, cut).trim();
      if (piece) chunks.push(piece);
      rest = rest.slice(cut).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks;
}

export async function replaceChunks(documentId: string, body: string) {
  const pieces = chunkDocument(body);
  await prisma.$transaction([
    prisma.chunk.deleteMany({ where: { documentId } }),
    ...(pieces.length
      ? [
          prisma.chunk.createMany({
            data: pieces.map((text, position) => ({ documentId, position, text })),
          }),
        ]
      : []),
  ]);
  return pieces.length;
}
