// vectorStore.js
// Simple in-memory vector "database" implementation using bag-of-characters
// embeddings + cosine similarity. This keeps everything local and JS-only.

const VECTOR_DIM = 128;

function textToVector(text) {
  const vec = new Array(VECTOR_DIM).fill(0);
  const lower = (text || '').toLowerCase();

  for (let i = 0; i < lower.length; i++) {
    const code = lower.charCodeAt(i);
    const idx = code % VECTOR_DIM;
    vec[idx] += 1;
  }

  // L2 normalize
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

class InMemoryVectorStore {
  constructor() {
    this.items = [];
    this.nextId = 1;
  }

  /**
   * Add a document to the store.
   * @param {{ text: string, metadata?: object }} param0
   * @returns {{ id: number, text: string, metadata: object }}
   */
  addDocument({ text, metadata = {} }) {
    const embedding = textToVector(text);
    const item = {
      id: this.nextId++,
      text,
      metadata,
      embedding,
    };
    this.items.push(item);
    return { id: item.id, text: item.text, metadata: item.metadata };
  }

  /**
   * Search for the most similar documents to the query.
   * @param {string} query
   * @param {number} k
   * @returns {Array<{ id: number, score: number, text: string, metadata: object }>}
   */
  search(query, k = 5) {
    if (!query || !this.items.length) return [];

    const queryVec = textToVector(query);

    const scored = this.items.map((item) => ({
      item,
      score: cosineSimilarity(queryVec, item.embedding),
    }));

    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k)
      .map((s) => ({
        id: s.item.id,
        score: s.score,
        text: s.item.text,
        metadata: s.item.metadata,
      }));
  }
}

// Single global instance for this simple app
const store = new InMemoryVectorStore();

module.exports = {
  addDocument: (payload) => store.addDocument(payload),
  search: (query, k) => store.search(query, k),
};
