import type { ClueIconId, DisguiseStyleId } from './types';

export const DISGUISE_STYLES: readonly DisguiseStyleId[] = [
  'spy-rumor',
  'tabloid-leak',
  'deadpan-dossier',
  'noir-whisper',
  'chaos-stamp'
] as const;

const STYLE_TEMPLATES: Record<DisguiseStyleId, readonly string[]> = {
  'spy-rumor': [
    'Allegedly {TEXT}',
    'Suspected of: {TEXT}',
    'Rumor says: {TEXT}',
    'Intel claims: {TEXT}',
    'Witnesses swear: {TEXT}',
    'Wiretap caught: {TEXT}',
    'Field report: {TEXT}',
    'Tip-off reads: {TEXT}',
    'Leaked note: {TEXT}',
    'Case memo: {TEXT}'
  ],
  'tabloid-leak': [
    'EXCLUSIVE: {TEXT}',
    'CAUGHT ON TAPE: {TEXT}',
    'INSIDER LEAK: {TEXT}',
    'SHOCKING CLAIM: {TEXT}',
    'FRONT PAGE: {TEXT}',
    'HOT SCOOP: {TEXT}',
    'BACKSTAGE BUZZ: {TEXT}',
    'PAPARAZZI NOTE: {TEXT}',
    'LATE EDITION: {TEXT}',
    'SECRET TIP: {TEXT}'
  ],
  'deadpan-dossier': [
    'Exhibit A — {TEXT}',
    'Filed under: {TEXT}',
    'Confirmed rumor: {TEXT}',
    'Unverified tip: {TEXT}',
    'Archive note: {TEXT}',
    'Bureau log: {TEXT}',
    'Redacted clue: {TEXT}',
    'Desk memo: {TEXT}',
    'Footnoted as: {TEXT}',
    'Dossier line: {TEXT}'
  ],
  'noir-whisper': [
    'Word on the street: {TEXT}',
    'The informant swore: {TEXT}',
    'Off the record: {TEXT}',
    'Plot twist: {TEXT}',
    'Overheard at midnight: {TEXT}',
    'Under the lamppost: {TEXT}',
    'Whispered in alley 4: {TEXT}',
    'Source insisted: {TEXT}',
    'Behind closed blinds: {TEXT}',
    'Cold-case hunch: {TEXT}'
  ],
  'chaos-stamp': [
    'Totally real fact: {TEXT}',
    '100% legit claim: {TEXT}',
    'Plot leak: {TEXT}',
    'Classified gossip: {TEXT}',
    'Wild theory: {TEXT}',
    'Suspiciously specific: {TEXT}',
    'Zero-proof claim: {TEXT}',
    'Certified rumor: {TEXT}',
    'Secret sauce: {TEXT}',
    'Deep-cover take: {TEXT}'
  ]
};

const ALL_ICONS: readonly ClueIconId[] = [
  'fedora',
  'magnifying-glass',
  'envelope',
  'dossier',
  'key',
  'fingerprint',
  'briefcase',
  'camera',
  'coffee',
  'pizza',
  'bowl',
  'toothbrush',
  'plant',
  'crown',
  'globe',
  'music',
  'coin',
  'bolt',
  'paw',
  'phone'
];

const KEYWORD_ICONS: Array<{ icon: ClueIconId; pattern: RegExp }> = [
  { icon: 'pizza', pattern: /\b(pizza|crust|slice|cheese|pepperoni|buffet)\b/i },
  { icon: 'bowl', pattern: /\b(cereal|soup|noodle|ramen|rice|snack|food|eat|juice|honey|ketchup|chips|ice cream|diner)\b/i },
  { icon: 'toothbrush', pattern: /\b(brush|teeth|shower|soap|bath|morning|tooth)\b/i },
  { icon: 'plant', pattern: /\b(plant|tree|flower|leaf|garden|banana|carrot|berry|pineapple|saffron|spice|herb)\b/i },
  { icon: 'coffee', pattern: /\b(coffee|tea|drink|tequila|bar|mug|cafe|latte)\b/i },
  { icon: 'paw', pattern: /\b(dog|cat|guinea|pig|parrot|animal|bear|shark|whale|dolphin|koala|otter|wombat|bird|rabbit|bee|giraffe|bat|unicorn|flamingo|goldfish)\b/i },
  { icon: 'music', pattern: /\b(song|music|karaoke|sing|guitar|radio|whistle|band|concert)\b/i },
  { icon: 'coin', pattern: /\b(money|million|buy|price|bank|cash|dollar|cart|shop|store|rent|gold|expensive)\b/i },
  { icon: 'globe', pattern: /\b(country|world|city|continent|ocean|space|planet|travel|flight|trip|desert|lake|tower|switzerland|canada|finland|scotland|france|wales|singapore|istanbul)\b/i },
  { icon: 'crown', pattern: /\b(king|queen|mayor|royal|president|emperor|napoleon|celebrity|famous|boss|villain)\b/i },
  { icon: 'phone', pattern: /\b(text|phone|chat|app|message|call|search|viral|internet|youtube|google|block|read|ex)\b/i },
  { icon: 'camera', pattern: /\b(movie|film|photo|painting|show|tape|video|watch|stare|selfie)\b/i },
  { icon: 'bolt', pattern: /\b(war|crime|arrest|chaos|wild|fast|electric|fire|explosion|superpower|zombie|dare)\b/i },
  { icon: 'key', pattern: /\b(lock|secret|door|hotel|escape|room|house|home|banned|illegal|law|rule)\b/i }
];

const KEEP_UPPER_WORDS = new Set(['I', 'PM', 'AM', 'TV', 'FBI', 'CIA', 'USA', 'VIP', 'HOA', 'TED', 'WWII']);

export function normalizeForComparison(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeAnswer(raw: string, preserveNames: string[] = []): string {
  let s = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip matching outer quotes repeatedly
  while (
    s.length >= 2 &&
    ((s.startsWith('"') && s.endsWith('"')) ||
      (s.startsWith("'") && s.endsWith("'")) ||
      (s.startsWith('\u201c') && s.endsWith('\u201d')))
  ) {
    s = s.slice(1, -1).trim();
  }

  // Strip trailing sentence punctuation
  s = s.replace(/[.!?]+$/g, '').trim();

  if (s.length > 90) {
    s = s.slice(0, 90).trim();
  }

  if (!s) return 'redacted statement';

  // Detect ALL-CAPS shouting and tame to lowercase
  const letters = s.replace(/[^a-zA-Z]/g, '');
  const upperLetters = s.replace(/[^A-Z]/g, '');
  if (letters.length >= 4 && upperLetters.length / letters.length > 0.72) {
    s = s.toLowerCase();
  }

  // Build exact-case restoration map for player names + known short tokens
  const preserveLookup = new Map<string, string>();
  for (const name of preserveNames) {
    const clean = name.trim();
    if (clean.length >= 2) {
      preserveLookup.set(clean.toLowerCase(), clean);
    }
  }

  // Restore standalone "I" / contractions and player names
  s = s
    .split(' ')
    .map((token, idx) => {
      const bare = token.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9']+$/g, '');
      const lower = bare.toLowerCase();

      if (lower === 'i' || lower === "i'm" || lower === "i'd" || lower === "i've" || lower === "i'll") {
        return token.replace(/^([^a-zA-Z]*)i/i, '$1I');
      }
      if (preserveLookup.has(lower)) {
        const proper = preserveLookup.get(lower)!;
        return token.replace(new RegExp(bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), proper);
      }
      if (KEEP_UPPER_WORDS.has(bare.toUpperCase()) && bare.length >= 2 && bare === bare.toUpperCase()) {
        return token;
      }
      // Lowercase leading character of the sentence unless it's a preserved token
      if (idx === 0 && /^[A-Z][a-z]/.test(token)) {
        return token.charAt(0).toLowerCase() + token.slice(1);
      }
      return token;
    })
    .join(' ');

  return s;
}

export function pickClueIcon(text: string, usedIcons: Set<ClueIconId>, seed: number): ClueIconId {
  for (const entry of KEYWORD_ICONS) {
    if (!usedIcons.has(entry.icon) && entry.pattern.test(text)) {
      return entry.icon;
    }
  }

  const start = Math.abs(seed) % ALL_ICONS.length;
  for (let offset = 0; offset < ALL_ICONS.length; offset++) {
    const candidate = ALL_ICONS[(start + offset) % ALL_ICONS.length];
    if (!usedIcons.has(candidate)) {
      return candidate;
    }
  }

  return ALL_ICONS[start];
}

export function disguiseSinglePreview(
  raw: string,
  style: DisguiseStyleId,
  slotIndex: number,
  preserveNames: string[] = []
): { disguisedText: string; iconId: ClueIconId } {
  const templates = STYLE_TEMPLATES[style];
  const tpl = templates[Math.abs(slotIndex) % templates.length];
  const normalized = normalizeAnswer(raw, preserveNames);
  const disguisedText = tpl.replace('{TEXT}', normalized);
  const iconId = pickClueIcon(normalized, new Set<ClueIconId>(), slotIndex + 3);
  return { disguisedText, iconId };
}

export function disguiseRoundOptions(
  items: Array<{ id: string; rawText: string }>,
  style: DisguiseStyleId,
  seed: number,
  preserveNames: string[] = []
): Array<{ id: string; disguisedText: string; iconId: ClueIconId }> {
  const templates = STYLE_TEMPLATES[style];
  const usedIcons = new Set<ClueIconId>();

  return items.map((item, idx) => {
    const slot = (Math.abs(seed) + idx) % templates.length;
    const normalized = normalizeAnswer(item.rawText, preserveNames);
    const disguisedText = templates[slot].replace('{TEXT}', normalized);
    const iconId = pickClueIcon(normalized, usedIcons, seed + idx * 7);
    usedIcons.add(iconId);
    return {
      id: item.id,
      disguisedText,
      iconId
    };
  });
}
