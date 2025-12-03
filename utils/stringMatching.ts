export function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[len1][len2];
}

export function stringSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) {
    return 1.0;
  }

  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

export function normalizeString(str: string): string {
  let normalized = str.toLowerCase();

  const abbreviations: { [key: string]: string } = {
    "lx": "lixo",
    "cx": "caixa",
    "pct": "pacote",
    "pc": "pacote",
    "und": "unidade",
    "un": "unidade",
    "kg": "quilo",
    "gr": "gramas",
    "ml": "mililitro",
    "lt": "litro",
    "fr": "frasco",
    "gar": "garrafa",
    "emb": "embalagem",
    "desc": "descartavel",
    "int": "integral",
    "desn": "desnatado",
  };

  Object.entries(abbreviations).forEach(([abbr, full]) => {
    const regex = new RegExp(`\\b${abbr}\\b`, "gi");
    normalized = normalized.replace(regex, full);
  });

  return normalized
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractKeywords(str: string): string[] {
  const normalized = normalizeString(str);
  const stopWords = [
    "para",
    "com",
    "sem",
    "por",
    "das",
    "dos",
    "uma",
    "uns",
    "the",
    "and",
    "mais",
    "unidade",
    "pacote",
    "pct",
    "und",
  ];

  return normalized
    .split(" ")
    .filter((word) => word.length >= 3)
    .filter((word) => !stopWords.includes(word));
}

export function containsAllWords(str: string, words: string[]): boolean {
  const normalized = normalizeString(str);
  return words.every((word) => normalized.includes(word));
}

export function calculateMatchScore(
  productName: string,
  targetName: string,
  targetKeywords?: string[]
): number {
  const normalizedProduct = normalizeString(productName);
  const normalizedTarget = normalizeString(targetName);

  let score = 0;

  if (normalizedProduct === normalizedTarget) {
    return 100;
  }

  const productKeywords = extractKeywords(productName);
  const targetKeywordsToUse = targetKeywords || extractKeywords(targetName);

  if (targetKeywordsToUse.length > 0 && productKeywords.length > 0) {
    let keywordMatches = 0;
    let exactWordMatches = 0;

    for (const targetWord of targetKeywordsToUse) {
      for (const productWord of productKeywords) {
        if (productWord === targetWord) {
          exactWordMatches++;
          keywordMatches++;
          break;
        }
        else if (
          productWord.includes(targetWord) ||
          targetWord.includes(productWord)
        ) {
          const shorter =
            productWord.length < targetWord.length ? productWord : targetWord;
          const longer =
            productWord.length >= targetWord.length ? productWord : targetWord;
          if (shorter.length / longer.length >= 0.6) {
            keywordMatches += 0.7;
            break;
          }
        }
      }
    }

    const exactWordRatio = exactWordMatches / targetKeywordsToUse.length;
    const partialWordRatio = keywordMatches / targetKeywordsToUse.length;

    score += exactWordRatio * 45;
    score += partialWordRatio * 15;

    if (exactWordMatches === targetKeywordsToUse.length) {
      score += 15;
    }
  }

  const similarity = stringSimilarity(normalizedProduct, normalizedTarget);
  score += similarity * 25;

  if (normalizedProduct.includes(normalizedTarget)) {
    score += 15;
  } else if (normalizedTarget.includes(normalizedProduct)) {
    score += 12;
  }

  return Math.min(score, 100);
}

export function findBestMatches<T extends { name: string }>(
  productName: string,
  candidates: readonly T[],
  minScore: number = 40,
  maxResults: number = 5
): (T & { score: number })[] {
  const matches = candidates
    .map((candidate) => {
      const keywords = extractKeywords(candidate.name);
      const score = calculateMatchScore(productName, candidate.name, keywords);
      return { ...candidate, score };
    })
    .filter((match) => match.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);

  return matches;
}
