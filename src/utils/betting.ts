export interface BetSelection {
  id: string;
  matchId: string;
  matchTitle: string;
  league: string;
  market: string;
  pick: string;
  odds: number;
  isLive?: boolean;
}

export interface GameItem {
  id: string;
  title: string;
  provider: 'SPRIBE' | 'SMARTSOFT' | 'GALAXSYS' | 'ATLAS-V' | 'TADA';
  image: string;
  categories: string[];
  badge?: 'TOP' | 'HOT' | 'ZPLAY BRANDED' | 'NEW';
  limit?: string;
  isCrash?: boolean;
  isPopular?: boolean;
  isMostLiked?: boolean;
  isExclusive?: boolean;
  isChristmas?: boolean;
  isNew?: boolean;
}

export function formatEtb(amount: number, decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatSpacedEtb(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fixed = safe.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const spaced = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return decPart !== undefined ? `${spaced}.${decPart}` : spaced;
}

export function calculateCombinedOdds(selections: BetSelection[]): number {
  if (selections.length === 0) return 0;
  const product = selections.reduce((acc, item) => acc * (item.odds > 0 ? item.odds : 1), 1);
  return Math.round(product * 100) / 100;
}

export function calculatePotentialWin(selections: BetSelection[], stake: number): number {
  if (selections.length === 0 || !Number.isFinite(stake) || stake <= 0) return 0;
  const combined = calculateCombinedOdds(selections);
  return Math.round(stake * combined * 100) / 100;
}

export function toggleSelection(
  current: BetSelection[],
  incoming: BetSelection
): BetSelection[] {
  const existsExact = current.some((s) => s.id === incoming.id);
  if (existsExact) {
    return current.filter((s) => s.id !== incoming.id);
  }
  // Replace another pick from the same match & market
  const withoutSameMarket = current.filter(
    (s) => !(s.matchId === incoming.matchId && s.market === incoming.market)
  );
  return [...withoutSameMarket, incoming];
}

export function filterGames(
  games: GameItem[],
  options: {
    query?: string;
    category?: string;
    provider?: string;
    favorites?: string[];
    onlyFavorites?: boolean;
  }
): GameItem[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const cat = (options.category ?? 'All').trim();
  const prov = (options.provider ?? 'ALL').trim();
  const favSet = new Set(options.favorites ?? []);

  return games.filter((game) => {
    if (options.onlyFavorites && !favSet.has(game.id)) {
      return false;
    }
    if (prov !== 'ALL' && game.provider !== prov) {
      return false;
    }
    if (cat !== 'All') {
      if (cat === 'Most Popular' && !game.isPopular) return false;
      else if (cat === 'Most Liked' && !game.isMostLiked) return false;
      else if (cat === 'Exclusive' && !game.isExclusive) return false;
      else if (cat === 'Christmas' && !game.isChristmas) return false;
      else if (cat === 'New' && !game.isNew) return false;
      else if (
        !['Most Popular', 'Most Liked', 'Exclusive', 'Christmas', 'New'].includes(cat) &&
        !game.categories.includes(cat)
      ) {
        return false;
      }
    }
    if (q.length > 0) {
      const hay = `${game.title} ${game.provider} ${game.categories.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function validateEthiopianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 'Please fill Mobile Number';
  if (digits.length < 8 || digits.length > 10) {
    return 'Enter a valid Ethiopian mobile number (e.g. 912345678)';
  }
  return null;
}

export function formatGmtPlus3Date(date: Date = new Date()): string {
  // Always display DD.MM.YYYY GMT+3 matching the reference header bar
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const gmt3 = new Date(utc + 3 * 3600000);
  const dd = String(gmt3.getDate()).padStart(2, '0');
  const mm = String(gmt3.getMonth() + 1).padStart(2, '0');
  const yyyy = gmt3.getFullYear();
  return `${dd}.${mm}.${yyyy} · GMT+3`;
}

export function tickMatchClock(clock: string): string {
  // Matches formats like "50:49" or "05' 03\""
  const colonMatch = clock.match(/^(\d{2}):(\d{2})$/);
  if (colonMatch) {
    let mins = parseInt(colonMatch[1], 10);
    let secs = parseInt(colonMatch[2], 10) + 1;
    if (secs >= 60) {
      secs = 0;
      mins += 1;
    }
    if (mins >= 95) mins = 45;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return clock;
}
