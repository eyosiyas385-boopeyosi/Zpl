import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCombinedOdds,
  calculatePotentialWin,
  filterGames,
  formatSpacedEtb,
  tickMatchClock,
  toggleSelection,
  validateEthiopianPhone,
  type BetSelection,
  type GameItem,
} from './betting';

const sampleGames: GameItem[] = [
  {
    id: 'jetx',
    title: 'JetX',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/jetx.jpg',
    categories: ['Crash Game', 'Slots'],
    isCrash: true,
    isPopular: true,
    isMostLiked: true,
    isExclusive: true,
  },
  {
    id: 'aviator',
    title: 'Aviator',
    provider: 'SPRIBE',
    image: '/assets/zplay/aviator.jpg',
    categories: ['Crash Game'],
    isCrash: true,
    isPopular: true,
  },
  {
    id: 'multi-hot-5',
    title: 'MULTI HOT 5',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/multi_hot_5.jpg',
    categories: ['Slots'],
    isMostLiked: true,
    isChristmas: true,
  },
];

test('combined odds multiply accurately and round to 2 decimals', () => {
  const picks: BetSelection[] = [
    { id: '1', matchId: 'm1', matchTitle: 'A - B', league: 'PL', market: 'Result', pick: 'Win1', odds: 1.53 },
    { id: '2', matchId: 'm2', matchTitle: 'C - D', league: 'PL', market: 'Result', pick: 'Win2', odds: 2.3 },
  ];
  assert.equal(calculateCombinedOdds(picks), 3.52);
  assert.equal(calculatePotentialWin(picks, 100), 352);
  assert.equal(calculatePotentialWin([], 100), 0);
  assert.equal(calculatePotentialWin(picks, -10), 0);
});

test('toggleSelection toggles off same pick and replaces same market', () => {
  const pick1: BetSelection = { id: 'm1-w1', matchId: 'm1', matchTitle: 'Hull - Liv', league: 'PL', market: '1X2', pick: 'Win1', odds: 6.1 };
  const pick2: BetSelection = { id: 'm1-w2', matchId: 'm1', matchTitle: 'Hull - Liv', league: 'PL', market: '1X2', pick: 'Win2', odds: 1.53 };
  let slip = toggleSelection([], pick1);
  assert.equal(slip.length, 1);
  slip = toggleSelection(slip, pick2);
  assert.equal(slip.length, 1);
  assert.equal(slip[0].id, 'm1-w2');
  slip = toggleSelection(slip, pick2);
  assert.equal(slip.length, 0);
});

test('filterGames filters by query, provider, category, and favorites', () => {
  assert.equal(filterGames(sampleGames, { query: 'jet' }).length, 1);
  assert.equal(filterGames(sampleGames, { query: 'nonexistentxyz' }).length, 0);
  assert.equal(filterGames(sampleGames, { provider: 'SPRIBE' }).length, 1);
  assert.equal(filterGames(sampleGames, { category: 'Most Liked' }).length, 2);
  assert.equal(filterGames(sampleGames, { onlyFavorites: true, favorites: ['aviator'] }).length, 1);
});

test('validateEthiopianPhone catches empty and invalid phone numbers', () => {
  assert.equal(validateEthiopianPhone(''), 'Please fill Mobile Number');
  assert.equal(validateEthiopianPhone('1234'), 'Enter a valid Ethiopian mobile number (e.g. 912345678)');
  assert.equal(validateEthiopianPhone('912345678'), null);
  assert.equal(validateEthiopianPhone('706264522'), null);
});

test('formatSpacedEtb and tickMatchClock format correctly', () => {
  assert.equal(formatSpacedEtb(930500), '930 500');
  assert.equal(formatSpacedEtb(1161532.66, 2), '1 161 532.66');
  assert.equal(tickMatchClock('50:49'), '50:50');
  assert.equal(tickMatchClock('50:59'), '51:00');
});
