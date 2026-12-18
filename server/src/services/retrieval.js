const STOP_WORDS = new Set(
  `a an and are as at be but by can do does for from has have how i if in is it
   its my me no not of on or our please so that the their them then there this
   to was we what when where which who why will with you your hi hello thanks
   thank regards dear am im ive dont cant`.split(/\s+/)
);

export function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t))
    .map(stem);
}

function stem(word) {
  for (const suffix of ['ing', 'ed', 'es', 's']) {
    if (word.length > suffix.length + 2 && word.endsWith(suffix)) {
      return word.slice(0, -suffix.length);
    }
  }
  return word;
}

function termFrequencies(tokens) {
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  return tf;
}

export function createRetriever(articles) {
  const docs = articles.map((a) => ({
    article: a,
    tf: termFrequencies([...tokenize(a.title), ...tokenize(a.title), ...tokenize(a.content), ...tokenize((a.tags || []).join(' '))]),
  }));

  const docFreq = new Map();
  for (const d of docs) for (const term of d.tf.keys()) docFreq.set(term, (docFreq.get(term) || 0) + 1);

  const idf = (term) => Math.log((1 + docs.length) / (1 + (docFreq.get(term) || 0))) + 1;

  const vectorize = (tf) => {
    const vec = new Map();
    let norm = 0;
    for (const [term, count] of tf) {
      const w = count * idf(term);
      vec.set(term, w);
      norm += w * w;
    }
    return { vec, norm: Math.sqrt(norm) || 1 };
  };

  const docVectors = docs.map((d) => ({ article: d.article, ...vectorize(d.tf) }));

  return {
    search(query, k = 3) {
      const q = vectorize(termFrequencies(tokenize(query)));
      return docVectors
        .map((d) => {
          let dot = 0;
          for (const [term, w] of q.vec) dot += w * (d.vec.get(term) || 0);
          return { article: d.article, score: dot / (q.norm * d.norm) };
        })
        .filter((r) => r.score > 0.05)
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    },
  };
}
