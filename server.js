const express = require('express');
const cors = require('cors');
const vectorStore = require('./vectorStore');

const app = express();
const PORT = process.env.PORT || 8000;
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';

app.use(cors());
app.use(express.json());

// Seed the in-memory vector store with a couple of demo documents.
vectorStore.addDocument({
  text:
    'This assistant ingests personal documents, emails, notes, and learning materials to answer questions about your own data.',
  metadata: {
    title: 'Project Overview',
    source: 'system',
  },
});

vectorStore.addDocument({
  text:
    'You can start by connecting a data source or uploading a document. The backend will chunk, embed, and index it in a vector database (to be implemented).',
  metadata: {
    title: 'Getting Started',
    source: 'system',
  },
});

function retrieveRelevantDocs(query, limit = 3) {
  return vectorStore.search(query, limit);
}

async function callOllama(prompt) {
  const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.response || '';
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'personal-ai-knowledge-assistant-backend' });
});

// List data sources (stub)
app.get('/api/sources', (req, res) => {
  res.json({
    sources: [
      { id: 'system', type: 'internal', name: 'System Knowledge', status: 'connected' }
    ]
  });
});

// Ingest new text into the in-memory vector store
// Body: { text: string, metadata?: object }
app.post('/api/ingest', (req, res) => {
  const { text, metadata } = req.body || {};

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Field "text" (string) is required.' });
  }

  const doc = vectorStore.addDocument({
    text,
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
  });

  return res.status(201).json({ document: doc });
});

// Legacy chat endpoint (not used by current frontend but kept for flexibility)
app.post('/api/chat', (req, res) => {
  const { userId = 'demo-user', message, history = [], sourceFilter } = req.body || {};

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Field "message" (string) is required.' });
  }

  const contextDocs = retrieveRelevantDocs(message);

  const answer =
    'This is a placeholder answer from the backend. ' +
    'You can wire this endpoint to a real RAG pipeline later. ' +
    (contextDocs.length
      ? `I found ${contextDocs.length} item(s) in your knowledge base that might be relevant.`
      : 'No matching items were found in the demo knowledge base.');

  res.json({
    userId,
    message,
    answer,
    context: contextDocs,
    history,
    sourceFilter: sourceFilter || null,
    createdAt: new Date().toISOString()
  });
});

// Endpoint expected by your current frontend: POST http://localhost:8000/api/query
// Request body: { "query": string }
// Response body: { "answer": string, "similar": Array<doc> }
app.post('/api/query', async (req, res) => {
  const { query } = req.body || {};

  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Field "query" (string) is required.' });
  }

  const contextDocs = retrieveRelevantDocs(query, 5);

  const contextText = contextDocs
    .map((doc, idx) => {
      const title = doc.metadata && doc.metadata.title ? doc.metadata.title : 'Untitled';
      return `Document ${idx + 1} (title: ${title}):\n${doc.text}`;
    })
    .join('\n\n');

  const prompt = `You are a personal AI knowledge assistant grounded in the user's private notes and documents.\n\n` +
    `Context from the user's knowledge base (may be partial):\n${contextText || '(no relevant context was retrieved)'}\n\n` +
    `User question:\n${query}\n\n` +
    'Answer the question clearly and helpfully, using the context when it is relevant. ' +
    'Do not mention that you are using context or retrieval; just answer the question.';

  let answer;
  try {
    answer = await callOllama(prompt);
  } catch (err) {
    console.error('Error calling Ollama:', err);
    answer = 'I had trouble generating a response from the local model.';
  }

  // Match the shape your frontend expects: { answer, similar }
  res.json({
    answer,
    similar: contextDocs,
  });
});

// Basic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
