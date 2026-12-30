import type { GameItem } from '../utils/betting';

export interface SportsFixture {
  id: string;
  sport: 'Football' | 'Tennis' | 'Basketball' | 'Table Tennis' | 'Ice Hockey';
  league: string;
  flag: string;
  dateTime: string;
  isLive: boolean;
  clock?: string;
  period?: string;
  home: string;
  away: string;
  homeScores?: number[];
  awayScores?: number[];
  marketLabel: string;
  odds: { id: string; label: string; value: number }[];
  hasStats?: boolean;
  isFavoriteDefault?: boolean;
}

export interface FeaturedMatch {
  id: string;
  home: string;
  away: string;
  date: string;
  time: string;
  league: string;
  image: string;
  homeColor: string;
  awayColor: string;
  odds: { label: string; value: number }[];
}

export interface TopWinner {
  id: string;
  gameTitle: string;
  image: string;
  playerMask: string;
  amount: number;
  date: string;
  period: 'MONTHLY' | 'DAILY';
}

export interface TopSportsWin {
  id: string;
  legs: number;
  winning: number;
  amount: number;
}

export interface PredefinedBuilder {
  id: string;
  match: string;
  picks: { label: string; value: string }[];
  oldOdds: number;
  newOdds: number;
}

export interface MultiBetLeg {
  id: string;
  time: string;
  match: string;
  pick: string;
  odds: number;
}

export interface HistoryRecord {
  id: string;
  type: 'Sports Bet' | 'JetX Crash' | 'Slot Spin' | 'Deposit' | 'Withdraw';
  title: string;
  stake: number;
  payout: number;
  odds?: number;
  status: 'Open' | 'Won' | 'Lost' | 'Completed';
  date: string;
}

export const GAMES_CATALOG: GameItem[] = [
  {
    id: 'multi-hot-5',
    title: 'MULTI HOT 5',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/multi_hot_5.jpg',
    categories: ['Slots'],
    isPopular: true,
    isMostLiked: true,
    isExclusive: true,
    isChristmas: true,
  },
  {
    id: 'safari-simba',
    title: 'SAFARI SIMBA',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/safari_simba.jpg',
    categories: ['Slots'],
    isPopular: true,
    isExclusive: true,
  },
  {
    id: 'bingo-star',
    title: 'BINGO STAR',
    provider: 'GALAXSYS',
    image: '/assets/zplay/bingo_star.jpg',
    categories: ['TV Games', 'Slots'],
    badge: 'TOP',
    limit: '2 - 10K ETB',
    isPopular: true,
    isNew: true,
  },
  {
    id: 'maestro',
    title: 'Maestro',
    provider: 'GALAXSYS',
    image: '/assets/zplay/maestro.jpg',
    categories: ['Crash Game'],
    badge: 'TOP',
    limit: '2 - 10K ETB',
    isCrash: true,
    isPopular: true,
    isMostLiked: true,
  },
  {
    id: 'coins-hold',
    title: 'COINS Hold & Win 3x3',
    provider: 'TADA',
    image: '/assets/zplay/coins_hold.jpg',
    categories: ['Slots'],
    badge: 'HOT',
    isPopular: true,
    isChristmas: true,
  },
  {
    id: 'fast-keno',
    title: 'FAST KENO 80',
    provider: 'ATLAS-V',
    image: '/assets/zplay/fast_keno.jpg',
    categories: ['TV Games', 'Virtual sport'],
    isPopular: true,
    isMostLiked: true,
  },
  {
    id: 'winning-clover-booster',
    title: 'Winning Clover 5 Booster',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/winning_clover_booster.jpg',
    categories: ['Slots'],
    isNew: true,
    isChristmas: true,
  },
  {
    id: 'aviator',
    title: 'Aviator',
    provider: 'SPRIBE',
    image: '/assets/zplay/aviator_video_card.jpg',
    categories: ['Crash Game'],
    limit: '4 - 4K ETB',
    isCrash: true,
    isPopular: true,
    isMostLiked: true,
    isExclusive: true,
  },
  {
    id: 'power-crown',
    title: 'POWER CROWN',
    provider: 'TADA',
    image: '/assets/zplay/power_crown.jpg',
    categories: ['Slots'],
    isPopular: true,
    isNew: true,
  },
  {
    id: 'fortune-coins-2',
    title: 'FORTUNE COINS 2',
    provider: 'TADA',
    image: '/assets/zplay/fortune_coins_2.jpg',
    categories: ['Slots'],
    isPopular: true,
    isExclusive: true,
  },
  {
    id: 'jokers-jewels',
    title: "Joker's Jewels Hold & Spin",
    provider: 'TADA',
    image: '/assets/zplay/jokers_jewels.jpg',
    categories: ['Slots'],
    isPopular: true,
  },
  {
    id: 'foxy-hot-20',
    title: 'Foxy Hot 20',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/foxy_hot_20.jpg',
    categories: ['Slots'],
    isNew: true,
    isChristmas: true,
  },
  {
    id: 'fruity-wilds',
    title: 'Fruity Wilds Jackpot',
    provider: 'GALAXSYS',
    image: '/assets/zplay/fruity_wilds.jpg',
    categories: ['Slots'],
    badge: 'TOP',
    isPopular: true,
    isMostLiked: true,
  },
  {
    id: 'olympian-legends',
    title: 'Olympian Legends',
    provider: 'GALAXSYS',
    image: '/assets/zplay/olympian_legends.jpg',
    categories: ['Slots'],
    badge: 'TOP',
    isPopular: true,
  },
  {
    id: 'jetx',
    title: 'JetX',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/jetx.jpg',
    categories: ['Crash Game'],
    badge: 'ZPLAY BRANDED',
    isCrash: true,
    isPopular: true,
    isMostLiked: true,
    isExclusive: true,
  },
  {
    id: 'avixo',
    title: 'AviXO',
    provider: 'GALAXSYS',
    image: '/assets/zplay/avixo.jpg',
    categories: ['Crash Game'],
    limit: '6 - 6K ETB',
    isCrash: true,
    isNew: true,
  },
  {
    id: 'hot-spicy',
    title: 'Hot & Spicy Chili Rush',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/hot_spicy.jpg',
    categories: ['Slots'],
    isPopular: true,
  },
  {
    id: 'winning-clover-5',
    title: 'Winning Clover 5',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/winning_clover_5.jpg',
    categories: ['Slots'],
    isChristmas: true,
  },
  {
    id: 'empire-gold',
    title: 'Empire Gold Hold and Win',
    provider: 'TADA',
    image: '/assets/zplay/empire_gold.jpg',
    categories: ['Slots'],
    isPopular: true,
  },
  {
    id: 'egyptian-legends',
    title: 'Egyptian Legends',
    provider: 'TADA',
    image: '/assets/zplay/egyptian_legends.jpg',
    categories: ['Slots'],
    isNew: true,
  },
  {
    id: 'habesha-fortune-5',
    title: 'Habesha Fortune 5',
    provider: 'SMARTSOFT',
    image: '/assets/zplay/habesha_fortune_5.jpg',
    categories: ['Slots'],
    isExclusive: true,
    isPopular: true,
    isMostLiked: true,
  },
  {
    id: 'chicken-crash',
    title: 'Crash Chicken',
    provider: 'SPRIBE',
    image: '/assets/zplay/chicken_crash.jpg',
    categories: ['Crash Game'],
    badge: 'TOP',
    limit: '3 - 3K ETB',
    isCrash: true,
    isNew: true,
  },
  {
    id: 'keno',
    title: 'Keno Virtual',
    provider: 'ATLAS-V',
    image: '/assets/zplay/keno.jpg',
    categories: ['Virtual sport', 'TV Games'],
    badge: 'HOT',
    limit: '5 - 5K ETB',
    isPopular: true,
  },
  {
    id: 'zeus-olympus',
    title: 'Gates of Olympus',
    provider: 'TADA',
    image: '/assets/zplay/zeus_olympus.jpg',
    categories: ['Slots', 'LiveCasino'],
    isPopular: true,
    isExclusive: true,
  },
];

export const GAMES_PROVIDERS = [
  { id: 'ALL', label: 'ALL (11021)', premium: false },
  { id: 'SPRIBE', label: 'SPRIBE (11)', premium: false },
  { id: 'SMARTSOFT', label: 'SMARTSOFT (73)', premium: true },
  { id: 'GALAXSYS', label: 'GALAXSYS (77)', premium: false },
  { id: 'ATLAS-V', label: 'ATLAS-V (24)', premium: false },
  { id: 'TADA', label: 'TADA (288)', premium: false },
];

export const POPULAR_PROVIDERS = [
  { id: 'ALL', label: 'ALL (10737)' },
  { id: 'ATLAS-V', label: 'ATLAS-V (24)' },
  { id: 'GALAXSYS', label: 'GALAXSYS (77)' },
  { id: 'TADA', label: 'TADA (288)' },
  { id: 'SMARTSOFT', label: 'SMARTSOFT (73)' },
  { id: 'SPRIBE', label: 'SPRIBE (11)' },
];

export const TOP_WINNERS_GAMES: TopWinner[] = [
  {
    id: 'tw-1',
    gameTitle: 'JetX',
    image: '/assets/zplay/jetx.jpg',
    playerMask: '36****125',
    amount: 930500,
    date: '3/12/2026, 08:15:15',
    period: 'MONTHLY',
  },
  {
    id: 'tw-2',
    gameTitle: 'Very Hot 5 Extreme',
    image: '/assets/zplay/very_hot_5.jpg',
    playerMask: '31****715',
    amount: 2008479,
    date: '25/11/2026, 21:12:26',
    period: 'MONTHLY',
  },
  {
    id: 'tw-3',
    gameTitle: 'Aviator',
    image: '/assets/zplay/aviator_video_card.jpg',
    playerMask: '91****408',
    amount: 482300,
    date: '24/12/2026, 17:42:09',
    period: 'DAILY',
  },
  {
    id: 'tw-4',
    gameTitle: 'Habesha Fortune 5',
    image: '/assets/zplay/habesha_fortune_5.jpg',
    playerMask: '70****882',
    amount: 164900,
    date: '24/12/2026, 19:03:51',
    period: 'DAILY',
  },
];

export const FEATURED_MATCHES: FeaturedMatch[] = [
  {
    id: 'hull-liverpool',
    home: 'Hull City',
    away: 'Liverpool',
    date: '26.12.2026',
    time: '21:30',
    league: 'Premier League',
    image: '/assets/zplay/sports_hull_liv.jpg',
    homeColor: '#2563eb',
    awayColor: '#ef4444',
    odds: [
      { label: 'Win1', value: 6.1 },
      { label: 'X', value: 4.6 },
      { label: 'Win2', value: 1.53 },
    ],
  },
  {
    id: 'newcastle-mancity',
    home: 'Newcastle Utd',
    away: 'Manchester City',
    date: '27.12.2026',
    time: '00:00',
    league: 'Premier League',
    image: '/assets/zplay/sports_hull_liv.jpg',
    homeColor: '#1e293b',
    awayColor: '#38bdf8',
    odds: [
      { label: 'Win1', value: 4.1 },
      { label: 'X', value: 3.85 },
      { label: 'Win2', value: 1.89 },
    ],
  },
  {
    id: 'tottenham-bournemouth',
    home: 'Tottenham Hotspur',
    away: 'Bournemouth',
    date: '26.12.2026',
    time: '18:00',
    league: 'Premier League',
    image: '/assets/zplay/sports_hull_liv.jpg',
    homeColor: '#f8fafc',
    awayColor: '#dc2626',
    odds: [
      { label: 'Win1', value: 2.3 },
      { label: 'X', value: 3.65 },
      { label: 'Win2', value: 2.95 },
    ],
  },
];

export const TOP_SPORTS_WINS: TopSportsWin[] = [
  { id: 'tsw-1', legs: 9, winning: 1161532.66, amount: 21000 },
  { id: 'tsw-2', legs: 12, winning: 893382.95, amount: 10000 },
  { id: 'tsw-3', legs: 10, winning: 801755.12, amount: 5000 },
  { id: 'tsw-4', legs: 8, winning: 685651.0, amount: 7700 },
];

export const PREDEFINED_BUILDERS: PredefinedBuilder[] = [
  {
    id: 'pb-1',
    match: 'Aston Villa - Leeds Utd',
    picks: [
      { label: 'Result:', value: 'Win1' },
      { label: 'Both teams to score:', value: 'Yes' },
      { label: 'To Score:', value: 'Nicolas Jackson' },
    ],
    oldOdds: 5.3,
    newOdds: 5.83,
  },
  {
    id: 'pb-2',
    match: 'Everton - Sunderland',
    picks: [
      { label: 'Result:', value: 'Win1' },
      { label: 'Both teams to score:', value: 'Yes' },
      { label: 'To Score:', value: 'Thiemo Barry' },
    ],
    oldOdds: 5.9,
    newOdds: 6.49,
  },
  {
    id: 'pb-3',
    match: 'Hull City - Liverpool',
    picks: [
      { label: 'Result:', value: 'Win2' },
      { label: 'Total Goals:', value: 'Over 2.5' },
      { label: 'To Score:', value: 'Mohamed Salah' },
    ],
    oldOdds: 2.95,
    newOdds: 3.45,
  },
];

export const MULTI_BET_OF_THE_DAY: MultiBetLeg[] = [
  { id: 'mbod-1', time: '19:00', match: 'Ipswich Town - Brentford', pick: 'Win2', odds: 1.69 },
  { id: 'mbod-2', time: '19:00', match: 'Tottenham Hotspur - Bournemouth', pick: 'Win1', odds: 2.3 },
  { id: 'mbod-3', time: '21:30', match: 'Hull City - Liverpool', pick: 'Win2', odds: 1.53 },
  { id: 'mbod-4', time: '00:00', match: 'Newcastle Utd - Manchester City', pick: 'Win2', odds: 1.89 },
];

export const LIVE_FIXTURES: SportsFixture[] = [
  {
    id: 'live-trabzon',
    sport: 'Football',
    league: 'Turkish Cup',
    flag: '🇹🇷',
    dateTime: 'Live',
    isLive: true,
    period: '2nd half',
    clock: '50:49',
    home: 'Trabzonspor',
    away: 'Sebat Genclikspor',
    homeScores: [2],
    awayScores: [0],
    marketLabel: 'Total',
    odds: [
      { id: 'live-trabzon-o45', label: 'O (4.5)', value: 2.02 },
      { id: 'live-trabzon-u45', label: 'U (4.5)', value: 1.74 },
    ],
  },
  {
    id: 'live-wtt',
    sport: 'Tennis',
    league: 'WTT 15. Monastir. Hard. Tunisia',
    flag: '🇹🇳',
    dateTime: 'Live',
    isLive: true,
    period: '3rd set',
    home: 'Ammar Elamin',
    away: 'Volodymyr Iakubenko',
    homeScores: [1, 3, 0],
    awayScores: [1, 1, 15],
    marketLabel: 'Result',
    odds: [
      { id: 'live-wtt-w1', label: 'W1', value: 1.2 },
      { id: 'live-wtt-w2', label: 'W2', value: 4.33 },
    ],
  },
  {
    id: 'live-bball',
    sport: 'Basketball',
    league: 'Women. Israel. Premier League',
    flag: '🇮🇱',
    dateTime: 'Live',
    isLive: true,
    period: "1st quarter 05' 03\"",
    home: 'Elitzur Ramla(W)',
    away: 'Maccabi Karmiel(W)',
    homeScores: [13, 13],
    awayScores: [8, 8],
    marketLabel: 'Total',
    odds: [
      { id: 'live-bball-o154', label: 'O (154.5)', value: 1.89 },
      { id: 'live-bball-u154', label: 'U (154.5)', value: 1.81 },
    ],
  },
  {
    id: 'live-tt',
    sport: 'Table Tennis',
    league: 'Russia. Liga Pro',
    flag: '🇷🇺',
    dateTime: 'Live',
    isLive: true,
    period: '3rd set',
    home: 'Nozdrunov Yuri',
    away: 'Popov Dmitry',
    homeScores: [1, 7],
    awayScores: [1, 7],
    marketLabel: 'Result',
    odds: [
      { id: 'live-tt-w1', label: 'W1', value: 1.45 },
      { id: 'live-tt-w2', label: 'W2', value: 2.6 },
    ],
  },
  {
    id: 'live-khl',
    sport: 'Ice Hockey',
    league: 'KHL',
    flag: '🏒',
    dateTime: 'Live',
    isLive: true,
    period: "Break Time 20'",
    home: 'Lokomotiv',
    away: 'CSKA Moscow',
    homeScores: [0, 0],
    awayScores: [0, 0],
    marketLabel: 'Result',
    odds: [
      { id: 'live-khl-w1', label: 'W1', value: 2.35 },
      { id: 'live-khl-x', label: 'X', value: 3.2 },
      { id: 'live-khl-w2', label: 'W2', value: 2.95 },
    ],
  },
];

export const UPCOMING_FIXTURES: SportsFixture[] = [
  {
    id: 'up-tot-bou',
    sport: 'Football',
    league: 'Premier League',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    dateTime: '26.12 18:00',
    isLive: false,
    home: 'Tottenham Hotspur',
    away: 'Bournemouth',
    marketLabel: 'Result',
    odds: [
      { id: 'up-tot-w1', label: 'W1', value: 2.3 },
      { id: 'up-tot-x', label: 'X', value: 3.65 },
      { id: 'up-tot-w2', label: 'W2', value: 2.95 },
    ],
  },
  {
    id: 'up-ips-bre',
    sport: 'Football',
    league: 'Premier League',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    dateTime: '26.12 18:00',
    isLive: false,
    home: 'Ipswich Town',
    away: 'Brentford',
    marketLabel: 'Result',
    odds: [
      { id: 'up-ips-w1', label: 'W1', value: 4.5 },
      { id: 'up-ips-x', label: 'X', value: 3.8 },
      { id: 'up-ips-w2', label: 'W2', value: 1.69 },
    ],
  },
  {
    id: 'up-eve-sun',
    sport: 'Football',
    league: 'Premier League',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    dateTime: '26.12 18:00',
    isLive: false,
    home: 'Everton',
    away: 'Sunderland',
    marketLabel: 'Result',
    odds: [
      { id: 'up-eve-w1', label: 'W1', value: 1.88 },
      { id: 'up-eve-x', label: 'X', value: 3.5 },
      { id: 'up-eve-w2', label: 'W2', value: 4.15 },
    ],
  },
  {
    id: 'up-bla-bir',
    sport: 'Football',
    league: 'Championship',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    dateTime: '26.12 18:00',
    isLive: false,
    home: 'Blackburn Rovers',
    away: 'Birmingham City',
    marketLabel: 'Result',
    odds: [
      { id: 'up-bla-w1', label: 'W1', value: 3.45 },
      { id: 'up-bla-x', label: 'X', value: 3.6 },
      { id: 'up-bla-w2', label: 'W2', value: 2.06 },
    ],
  },
  {
    id: 'up-car-mil',
    sport: 'Football',
    league: 'Championship',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    dateTime: '26.12 18:00',
    isLive: false,
    home: 'Cardiff City',
    away: 'Millwall',
    marketLabel: 'Result',
    odds: [
      { id: 'up-car-w1', label: 'W1', value: 2.11 },
      { id: 'up-car-x', label: 'X', value: 3.95 },
      { id: 'up-car-w2', label: 'W2', value: 3.05 },
    ],
  },
];

export const PAYMENT_METHODS = [
  { id: 'telebirr', name: 'Telebirr', fee: '0% fee', speed: 'Instant', min: 10, max: 50000, accent: '#00a651', badge: 'TB' },
  { id: 'cbebirr', name: 'CBE Birr', fee: '0% fee', speed: 'Instant', min: 20, max: 100000, accent: '#7c3aed', badge: 'CBE' },
  { id: 'mpesa', name: 'M-Pesa', fee: '0% fee', speed: 'Instant', min: 10, max: 75000, accent: '#16a34a', badge: 'MP' },
  { id: 'amole', name: 'Amole', fee: '0% fee', speed: '1-2 min', min: 50, max: 100000, accent: '#eab308', badge: 'AM' },
  { id: 'chapa', name: 'Chapa Pay', fee: '0% fee', speed: 'Instant', min: 10, max: 150000, accent: '#14b8a6', badge: 'CH' },
  { id: 'bank', name: 'Bank Transfer', fee: '0% fee', speed: '5-15 min', min: 100, max: 500000, accent: '#3b82f6', badge: 'BK' },
];

export const SPORT_ICON_COUNTS = [
  { id: 'Top Leagues', label: 'Top Leagues', count: null },
  { id: 'Football', label: 'Football', count: 957 },
  { id: 'Tennis', label: 'Tennis', count: 58 },
  { id: 'Basketball', label: 'Basketball', count: 195 },
  { id: 'Table Tennis', label: 'Table Tennis', count: 141 },
  { id: 'Ice Hockey', label: 'Ice Hockey', count: 84 },
];

export const INITIAL_HISTORY: HistoryRecord[] = [
  {
    id: 'hist-1',
    type: 'Sports Bet',
    title: 'Multi (4): Multi Bet Of The Day',
    stake: 500,
    payout: 7305,
    odds: 14.61,
    status: 'Open',
    date: '24.12.2026 19:45',
  },
  {
    id: 'hist-2',
    type: 'JetX Crash',
    title: 'JetX Auto Cash-out (2.45x)',
    stake: 200,
    payout: 490,
    odds: 2.45,
    status: 'Won',
    date: '24.12.2026 18:12',
  },
];
