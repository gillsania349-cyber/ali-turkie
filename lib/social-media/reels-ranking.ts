type ReelRankUser = {
  id: string;
};

type ReelRankable = {
  id: string;
  likes: number;
  comments: number;
  views: number;
  timestamp: string;
  user: ReelRankUser;
};

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomFromSeed(seed: number): number {
  const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return next / 4294967295;
}

export function buildSessionReelOrder<T extends ReelRankable>(
  reels: T[],
  sessionSeed: number,
): T[] {
  if (reels.length <= 2) return [...reels];

  const scored = reels
    .map((reel, index) => {
      const ageMs = Date.now() - new Date(reel.timestamp).getTime();
      const ageHours = Number.isFinite(ageMs) ? Math.max(0, ageMs / 3600000) : 0;
      const freshness = Math.exp(-ageHours / 120);

      const likesScore = clamp01(Math.log1p(Math.max(0, reel.likes)) / 6);
      const commentsScore = clamp01(Math.log1p(Math.max(0, reel.comments)) / 5);
      const viewsScore = clamp01(Math.log1p(Math.max(0, reel.views)) / 8);

      const engagementScore =
        likesScore * 0.42 + commentsScore * 0.34 + viewsScore * 0.24;

      const jitterSeed = hashString(`${reel.id}:${sessionSeed}`);
      const jitter = randomFromSeed(jitterSeed) * 0.22;

      const score =
        engagementScore * 0.72 +
        freshness * 0.24 +
        jitter * 0.04 -
        index * 0.00001;

      return { reel, score };
    })
    .sort((a, b) => b.score - a.score);

  const diversified: T[] = [];
  const pending = [...scored];
  const perCreatorCount = new Map<string, number>();

  while (pending.length > 0) {
    const recentCreators = diversified.slice(-2).map((item) => item.user.id);
    let selectedIndex = pending.findIndex((candidate) => {
      const creatorId = candidate.reel.user.id;
      const creatorShown = perCreatorCount.get(creatorId) ?? 0;
      return creatorShown < 3 && !recentCreators.every((value) => value === creatorId);
    });

    if (selectedIndex < 0) selectedIndex = 0;
    const [selected] = pending.splice(selectedIndex, 1);
    const creatorId = selected.reel.user.id;
    perCreatorCount.set(creatorId, (perCreatorCount.get(creatorId) ?? 0) + 1);
    diversified.push(selected.reel);
  }

  return diversified;
}
