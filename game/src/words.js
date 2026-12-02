// Rhyme families: every word in a family rhymes with its target word.
// Curated by hand — no borrowed word list, no network lookup. The target
// itself is never in its own family: stealing the target is not a rhyme.
export const FAMILIES = [
  {
    target: 'NIGHT',
    words: ['light', 'flight', 'bright', 'right', 'sight', 'tight', 'might', 'white', 'kite', 'bite', 'write', 'height', 'slight', 'quite', 'delight', 'fright'],
  },
  {
    target: 'DAY',
    words: ['play', 'stay', 'way', 'say', 'may', 'bay', 'ray', 'gray', 'clay', 'spray', 'tray', 'sway', 'pray', 'delay', 'away', 'today'],
  },
  {
    target: 'STAR',
    words: ['car', 'far', 'bar', 'jar', 'scar', 'guitar', 'afar', 'bazaar', 'cigar', 'avatar', 'radar', 'superstar'],
  },
  {
    target: 'MOON',
    words: ['soon', 'noon', 'spoon', 'tune', 'june', 'balloon', 'cartoon', 'afternoon', 'dune', 'prune', 'croon', 'lagoon'],
  },
  {
    target: 'FIRE',
    words: ['higher', 'wire', 'tire', 'liar', 'choir', 'prior', 'buyer', 'dryer', 'flyer', 'entire', 'inspire', 'retire'],
  },
  {
    target: 'GOLD',
    words: ['old', 'cold', 'bold', 'sold', 'told', 'hold', 'fold', 'mold', 'scold', 'behold', 'threshold', 'unfold'],
  },
  {
    target: 'CAT',
    words: ['hat', 'bat', 'mat', 'rat', 'flat', 'chat', 'that', 'pat', 'sat', 'splat', 'combat', 'acrobat'],
  },
  {
    target: 'KING',
    words: ['sing', 'ring', 'wing', 'thing', 'spring', 'swing', 'bring', 'sting', 'string', 'fling', 'bling', 'darling'],
  },
  {
    target: 'BLUE',
    words: ['true', 'clue', 'glue', 'shoe', 'through', 'crew', 'drew', 'few', 'new', 'chew', 'flew', 'review'],
  },
  {
    target: 'HEART',
    words: ['art', 'part', 'start', 'smart', 'chart', 'apart', 'depart', 'restart', 'cart', 'dart', 'mart', 'tart'],
  },
];

// Every word the book knows, across all families: a word in the book that
// does not rhyme with the current target is a wrong rhyme, not a nonsense word.
export const WORD_BOOK = new Set(FAMILIES.flatMap((family) => family.words));

export const HEIST_COUNT = 3;
export const HEIST_SECONDS = 30;
export const ALARM_WRONG_RHYME = 12;
export const ALARM_UNKNOWN_WORD = 8;
export const ALARM_DUPLICATE = 5;
export const ALARM_COOLDOWN = 15;
export const GOLDEN_MIN_LENGTH = 7;
export const GOLDEN_BONUS = 25;
export const COMBO_EVERY = 3;

// Rank titles for the end screen, by total loot.
export const RANKS = [
  { min: 1000, title: 'MASTERMIND', line: 'The vault never stood a chance.' },
  { min: 600, title: 'CAT BURGLAR', line: 'In through the skylight, out with the rhymes.' },
  { min: 300, title: 'PICKPOCKET', line: 'Quick fingers — now go for the big score.' },
  { min: 0, title: 'ROOKIE', line: 'Every master thief starts with one rhyme.' },
];

export function rankFor(score) {
  for (const rank of RANKS) {
    if (score >= rank.min) return rank;
  }
  return RANKS[RANKS.length - 1];
}
