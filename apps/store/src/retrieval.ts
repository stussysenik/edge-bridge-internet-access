export interface Chunk {
  index: number;
  text: string;
}

const PARAGRAPH_GAP = /\n\s*\n/;

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was", "were",
  "what", "which", "who", "how", "does", "do", "did", "with", "at", "by", "from", "that",
  "this", "it", "as", "be", "can", "could", "should", "would", "i", "you", "we", "they",
  "he", "she", "my", "your", "our", "their", "me", "us", "them", "there", "here", "if",
  "any", "all", "about", "into", "than", "then", "so", "not", "no", "yes", "have", "has",
  "had", "will", "just", "like", "want", "need",
]);

export function splitIntoChunks(doc: string, maxChars = 600): Chunk[] {
  const paragraphs = doc
    .split(PARAGRAPH_GAP)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);

  const merged: string[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    if (current.length > 0 && current.length + paragraph.length + 1 > maxChars) {
      merged.push(current);
      current = paragraph;
    } else {
      current = current.length > 0 ? `${current} ${paragraph}` : paragraph;
    }
    while (current.length > maxChars) {
      merged.push(current.slice(0, maxChars));
      current = current.slice(maxChars);
    }
  }
  if (current.length > 0) merged.push(current);

  return merged.map((text, i) => ({ index: i + 1, text }));
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

export function rankChunks(question: string, chunks: Chunk[], limit = 2): Chunk[] {
  const terms = [...new Set(tokenize(question))];
  if (terms.length === 0 || chunks.length === 0) return [];
  return chunks
    .map((chunk) => {
      const haystack = chunk.text.toLowerCase();
      let score = 0;
      for (const term of terms) if (haystack.includes(term)) score += 1;
      return { chunk, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.chunk.index - b.chunk.index)
    .slice(0, limit)
    .map((s) => s.chunk);
}
