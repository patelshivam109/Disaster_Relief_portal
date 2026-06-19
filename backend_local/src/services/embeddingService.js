const { GoogleGenerativeAI, TaskType } = require('@google/generative-ai');

let genAI = null;

const getClient = () => {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
};

const EMBEDDING_MODEL = 'gemini-embedding-001';
// Must match MongoDB Atlas vector index numDimensions (768, 1536, or 3072).
const EMBEDDING_DIMS = Number(process.env.EMBEDDING_DIMS) || 768;
// How many chunks per batchEmbedContents call (each chunk still counts toward quota).
const BATCH_SIZE = Number(process.env.EMBED_BATCH_SIZE) || 5;
// Free tier: ~100 embedding requests/min — pace batches to stay under that cap.
const FREE_TIER_EMBEDS_PER_MIN = Number(process.env.EMBED_QUOTA_PER_MIN) || 100;
const BATCH_DELAY_MS =
  Number(process.env.EMBED_BATCH_DELAY_MS) ||
  Math.ceil((BATCH_SIZE / FREE_TIER_EMBEDS_PER_MIN) * 60000);
const MAX_RETRIES = Number(process.env.EMBED_MAX_RETRIES) || 6;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * gemini-embedding-001 requires manual L2 normalization when outputDimensionality < 3072.
 */
const normalizeEmbedding = (values) => {
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  if (!norm) {
    throw new Error('Embedding API returned a zero vector');
  }
  return values.map((value) => value / norm);
};

const finalizeEmbedding = (values) => {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Embedding API returned an empty vector');
  }

  if (values.length !== EMBEDDING_DIMS) {
    throw new Error(
      `Embedding dimension mismatch: API returned ${values.length}, expected ${EMBEDDING_DIMS}. ` +
        `Set EMBEDDING_DIMS=${values.length} in .env or update your Atlas index to match.`
    );
  }

  return EMBEDDING_DIMS < 3072 ? normalizeEmbedding(values) : values;
};

const buildEmbedRequest = (text, taskType) => ({
  content: { parts: [{ text }], role: 'user' },
  taskType,
  outputDimensionality: EMBEDDING_DIMS,
});

const isRateLimitError = (err) => {
  const message = err?.message || '';
  return message.includes('429') || message.toLowerCase().includes('quota');
};

const parseRetryDelayMs = (err) => {
  const message = err?.message || '';
  const match = message.match(/retry in ([\d.]+)s/i);
  if (match) return Math.ceil(parseFloat(match[1]) * 1000) + 1000;
  return 45000;
};

const embedOneWithRetry = async (model, text, taskType) => {
  let attempt = 0;

  while (attempt < MAX_RETRIES) {
    try {
      const result = await model.embedContent(buildEmbedRequest(text, taskType));
      return finalizeEmbedding(result.embedding.values);
    } catch (err) {
      if (isRateLimitError(err) && attempt < MAX_RETRIES - 1) {
        const delay = parseRetryDelayMs(err);
        console.warn(`  ⏳ Rate limited, waiting ${Math.round(delay / 1000)}s (attempt ${attempt + 1}/${MAX_RETRIES})...`);
        await sleep(delay);
        attempt += 1;
        continue;
      }
      throw err;
    }
  }

  throw new Error('Embedding failed after maximum retries');
};

const embedManyWithRetry = async (model, texts, taskType) => {
  let attempt = 0;

  while (attempt < MAX_RETRIES) {
    try {
      const result = await model.batchEmbedContents({
        requests: texts.map((text) => buildEmbedRequest(text, taskType)),
      });

      if (!result.embeddings || result.embeddings.length !== texts.length) {
        throw new Error(
          `Batch embedding returned ${result.embeddings?.length || 0} vectors for ${texts.length} inputs`
        );
      }

      return result.embeddings.map((item) => finalizeEmbedding(item.values));
    } catch (err) {
      if (isRateLimitError(err) && attempt < MAX_RETRIES - 1) {
        const delay = parseRetryDelayMs(err);
        console.warn(`  ⏳ Rate limited, waiting ${Math.round(delay / 1000)}s (attempt ${attempt + 1}/${MAX_RETRIES})...`);
        await sleep(delay);
        attempt += 1;
        continue;
      }
      throw err;
    }
  }

  throw new Error('Batch embedding failed after maximum retries');
};

/**
 * Generate embedding for a single text (used at query time)
 */
const embedText = async (text) => {
  const client = getClient();
  const model = client.getGenerativeModel({ model: EMBEDDING_MODEL });
  return embedOneWithRetry(model, text, TaskType.RETRIEVAL_QUERY);
};

const estimateEmbedMinutes = (chunkCount) => {
  const batches = Math.ceil(chunkCount / BATCH_SIZE);
  const totalMs = batches * (BATCH_DELAY_MS + 500);
  return Math.max(1, Math.ceil(totalMs / 60000));
};

/**
 * Generate embeddings in paced batches to respect Gemini free-tier rate limits.
 */
const embedBatch = async (texts) => {
  const allEmbeddings = [];
  const client = getClient();
  const model = client.getGenerativeModel({ model: EMBEDDING_MODEL });
  const totalBatches = Math.ceil(texts.length / BATCH_SIZE);
  const etaMinutes = estimateEmbedMinutes(texts.length);

  console.log(
    `  ⏱️  Embedding ${texts.length} chunks in batches of ${BATCH_SIZE} (~${etaMinutes} min on free tier)...`
  );

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batchIndex = Math.floor(i / BATCH_SIZE) + 1;
    const batch = texts.slice(i, i + BATCH_SIZE);

    if (batchIndex === 1 || batchIndex === totalBatches || batchIndex % 10 === 0) {
      console.log(`  📦 Embedding batch ${batchIndex}/${totalBatches} (${batch.length} chunks)...`);
    }

    const batchEmbeddings = await embedManyWithRetry(model, batch, TaskType.RETRIEVAL_DOCUMENT);
    allEmbeddings.push(...batchEmbeddings);

    if (i + BATCH_SIZE < texts.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  return allEmbeddings;
};

module.exports = { embedText, embedBatch, EMBEDDING_DIMS, estimateEmbedMinutes };
