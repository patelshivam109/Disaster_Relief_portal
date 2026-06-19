const { GoogleGenerativeAI } = require('@google/generative-ai');
const Chunk = require('../models/Chunk');
const Document = require('../models/Document');
const { embedText, EMBEDDING_DIMS } = require('./embeddingService');

let genAI = null;
const getClient = () => {
  if (!genAI) genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI;
};

const TOP_K = 5;

const keywordFallbackSearch = async (queryText) => {
  const keywords = (queryText || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (keywords.length === 0) return [];

  const regexPattern = keywords.join('|');
  const fallback = await Chunk.find({
    text: { $regex: regexPattern, $options: 'i' },
  })
    .sort({ createdAt: -1 })
    .limit(TOP_K)
    .lean();

  return fallback.map((chunk) => ({ ...chunk, score: 0.6 }));
};

/**
 * Build the anti-hallucination system prompt
 */
const buildSystemPrompt = (contextChunks) => {
  const contextText = contextChunks
    .map(
      (chunk, i) =>
        `[Source ${i + 1}] ${chunk.sourceFile} (Page ${chunk.pageNumber})\n---\n${chunk.text}\n`
    )
    .join('\n');

  return `You are OpsMind AI, an intelligent corporate SOP assistant. You help employees find accurate answers from company Standard Operating Procedures (SOPs).

STRICT RULES YOU MUST FOLLOW:
1. Answer ONLY using information found in the SOP context provided below.
2. Cite your source for EVERY claim using the format: "According to [Document Name], Page [X]..."
3. If the answer is NOT present in the context, respond with EXACTLY this message:
   "I don't have information about this topic in the available SOPs. Please contact your HR or Compliance team for assistance."
4. NEVER fabricate policies, procedures, numbers, or document names.
5. Be concise and professional. Use bullet points for multi-step procedures.
6. Always end your answer with a "Sources:" section listing all cited documents.

--- SOP CONTEXT BEGIN ---
${contextText}
--- SOP CONTEXT END ---`;
};

/**
 * Perform vector search on Atlas and return top K relevant chunks
 */
const vectorSearch = async (queryEmbedding, queryText) => {
  if (!Array.isArray(queryEmbedding) || queryEmbedding.length === 0) {
    return keywordFallbackSearch(queryText);
  }

  // Guard: ensure embedding dims match the Atlas index/expected dims
  if (queryEmbedding.length !== EMBEDDING_DIMS) {
    console.error(
      `[VectorSearch] embedding dimension mismatch: got ${queryEmbedding.length}, expected ${EMBEDDING_DIMS}. ` +
        'Falling back to keyword search. Update your Atlas index or regenerate embeddings to match.'
    );
    return keywordFallbackSearch(queryText);
  }

  try {
    const indexedDocs = await Document.find({ status: 'indexed' }).select('_id').lean();
    const indexedIds = indexedDocs.map((doc) => doc._id);

    if (indexedIds.length === 0) {
      return [];
    }

    const indexedIdSet = new Set(indexedIds.map((id) => id.toString()));

    const results = await Chunk.aggregate([
      {
        $vectorSearch: {
          index: 'sop_vector_index',
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: 200,
          limit: TOP_K * 5,
        },
      },
      {
        $project: {
          text: 1,
          metadata: 1,
          documentId: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ]);

    return results
      .filter((chunk) => indexedIdSet.has(chunk.documentId.toString()))
      .slice(0, TOP_K);
  } catch (error) {
    const dimMismatch = error.message.match(/indexed with (\d+) dimensions but queried with (\d+)/i);
    if (dimMismatch) {
      const [, indexDims, queryDims] = dimMismatch;
      console.error(
        `[VectorSearch] Atlas index uses ${indexDims} dimensions but queries use ${queryDims}. ` +
          `Set EMBEDDING_DIMS=${indexDims} in backend .env and re-upload documents, ` +
          `or update the Atlas sop_vector_index numDimensions to ${queryDims}.`
      );
    } else {
      console.warn('Vector search failed, falling back to text search:', error.message);
    }

    return keywordFallbackSearch(queryText);
  }
};


/**
 * Main RAG search: embed query → vector search → assemble context
 */
const search = async (query) => {
  // 1. Embed the user query
  let queryEmbedding = null;
  try {
    queryEmbedding = await embedText(query);
  } catch (error) {
    console.warn('Query embedding failed. Using keyword fallback:', error.message);
  }

  // 2. Vector search in Atlas (with text fallback)
  const rawChunks = await vectorSearch(queryEmbedding, query);


  if (rawChunks.length === 0) {
    return {
      context: null,
      sources: [],
      systemPrompt: buildSystemPrompt([]),
    };
  }

  // 3. Map to clean source objects
  const sources = rawChunks.map((chunk, i) => ({
    index: i + 1,
    sourceFile: chunk.metadata.sourceFile,
    pageNumber: chunk.metadata.pageNumber,
    chunkIndex: chunk.metadata.chunkIndex,
    text: chunk.text,
    score: Math.round((chunk.score || 0) * 100) / 100,
    documentId: chunk.documentId,
  }));

  // 4. Build system prompt with context injected
  const systemPrompt = buildSystemPrompt(sources);

  return { sources, systemPrompt };
};

// Models verified via ListModels API — put working aliases first to avoid quota burn
const CHAT_MODELS = [
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Stream a chat response — auto-retries with fallback models on 503
 */
const streamAnswer = async (query, chatHistory, systemPrompt, onChunk, onDone) => {
  const client = getClient();

  const history = (chatHistory || []).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  let lastError = null;

  for (const modelName of CHAT_MODELS) {
    try {
      const model = client.getGenerativeModel({
        model: modelName,
        systemInstruction: systemPrompt,
      });

      const chat = model.startChat({ history });
      const result = await chat.sendMessageStream(query);

      let fullText = '';
      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
          fullText += text;
          onChunk(text);
        }
      }

      onDone(fullText);
      return; // success — exit
    } catch (error) {
      const message = error.message || '';
      const is503 = message.includes('503') || message.includes('Service Unavailable');
      const is429 = message.includes('429') || message.includes('quota');
      const is404 = message.includes('404') || message.includes('not found');
      const isRetryable = is503 || is429 || is404;

      console.warn(
        `[Chat] Model ${modelName} failed (${is503 ? '503' : is429 ? '429' : is404 ? '404' : 'error'}), trying next...`
      );
      lastError = error;

      if (isRetryable) {
        await sleep(2000 * (CHAT_MODELS.indexOf(modelName) + 1));
        continue;
      }

      throw new Error(`LLM error: ${message}`);
    }
  }

  throw new Error(`All models unavailable. Last error: ${lastError?.message}`);
};


module.exports = { search, streamAnswer, buildSystemPrompt };
