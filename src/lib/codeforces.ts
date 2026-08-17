import { prisma } from "./prisma";

const CF_API_BASE = "https://codeforces.com/api";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface CFUserInfo {
  handle: string;
  rating: number;
  maxRating: number;
  rank: string;
  maxRank: string;
  avatar: string;
  titlePhoto: string;
  friendOfCount: number;
  contribution: number;
  registrationTimeSeconds: number;
}

export interface CFRatingChange {
  contestId: number;
  contestName: string;
  handle: string;
  rank: number;
  ratingUpdateTimeSeconds: number;
  oldRating: number;
  newRating: number;
}

export interface CFSubmission {
  id: number;
  contestId: number;
  creationTimeSeconds: number;
  problem: {
    contestId: number;
    index: string;
    name: string;
    type: string;
    rating?: number;
    tags: string[];
  };
  author: {
    participantType: string;
  };
  programmingLanguage: string;
  verdict: string;
  passedTestCount: number;
}

export interface CFContest {
  id: number;
  name: string;
  type: string;
  phase: string;
  frozen: boolean;
  durationSeconds: number;
  startTimeSeconds: number;
  relativeTimeSeconds?: number;
}

export const CF_RANK_COLORS: Record<string, string> = {
  newbie: "#808080",
  pupil: "#008000",
  specialist: "#03a89e",
  expert: "#0000ff",
  "candidate master": "#aa00aa",
  master: "#ff8c00",
  "international master": "#ff8c00",
  grandmaster: "#ff0000",
  "international grandmaster": "#ff0000",
  "legendary grandmaster": "#ff0000",
};

export const CF_RANK_GRADIENTS: Record<string, string> = {
  newbie: "linear-gradient(135deg, #808080, #a0a0a0)",
  pupil: "linear-gradient(135deg, #008000, #00c853)",
  specialist: "linear-gradient(135deg, #03a89e, #00e5ff)",
  expert: "linear-gradient(135deg, #0000ff, #448aff)",
  "candidate master": "linear-gradient(135deg, #aa00aa, #e040fb)",
  master: "linear-gradient(135deg, #ff8c00, #ffab40)",
  "international master": "linear-gradient(135deg, #ff8c00, #ffab40)",
  grandmaster: "linear-gradient(135deg, #ff0000, #ff5252)",
  "international grandmaster": "linear-gradient(135deg, #ff0000, #ff5252)",
  "legendary grandmaster": "linear-gradient(135deg, #ff0000, #ff1744)",
};

async function getCachedData<T>(key: string): Promise<T | null> {
  try {
    const cached = await prisma.cFCache.findUnique({ where: { key } });
    if (cached) {
      const age = Date.now() - cached.updatedAt.getTime();
      if (age < CACHE_TTL_MS) {
        return JSON.parse(cached.data) as T;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function setCachedData(key: string, data: unknown): Promise<void> {
  try {
    await prisma.cFCache.upsert({
      where: { key },
      update: { data: JSON.stringify(data), updatedAt: new Date() },
      create: { key, data: JSON.stringify(data) },
    });
  } catch {
    // Silently fail cache writes
  }
}

async function fetchCF<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  const searchParams = new URLSearchParams(params);
  const url = `${CF_API_BASE}/${endpoint}?${searchParams.toString()}`;
  const cacheKey = `${endpoint}:${searchParams.toString()}`;

  // Check cache first
  const cached = await getCachedData<T>(cacheKey);
  if (cached) return cached;

  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) {
    throw new Error(`Codeforces API error: ${response.status}`);
  }

  const json = await response.json();
  if (json.status !== "OK") {
    throw new Error(`Codeforces API: ${json.comment || "Unknown error"}`);
  }

  await setCachedData(cacheKey, json.result);
  return json.result as T;
}

export async function getUserInfo(handle: string): Promise<CFUserInfo> {
  const result = await fetchCF<CFUserInfo[]>("user.info", { handles: handle });
  return result[0];
}

export async function getUserRating(handle: string): Promise<CFRatingChange[]> {
  return fetchCF<CFRatingChange[]>("user.rating", { handle });
}

export async function getUserStatus(handle: string, count = 5000): Promise<CFSubmission[]> {
  return fetchCF<CFSubmission[]>("user.status", { handle, from: "1", count: String(count) });
}

export async function getContestList(gym = false): Promise<CFContest[]> {
  return fetchCF<CFContest[]>("contest.list", { gym: String(gym) });
}

export async function clearCache(): Promise<void> {
  await prisma.cFCache.deleteMany();
}
