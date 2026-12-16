// Dungeon Explorer: worlds, monsters, items and the grammar challenges.
// Words come from the app's own list (js/vocab.js), grammar lives here.

window.DX = window.DX || {};

DX.WORLDS = [
  {
    id: 'crypt', name: 'The Forgotten Crypt', short: 'Crypt',
    intro: 'Old bones rest in the dark. Something below is awake.',
    pal: { floor: '#4B4A5C', floor2: '#55546A', wall: '#2B2A38', wallTop: '#6E6A8A', edge: '#1B1A24', light: '255,214,150', fog: '#0D0C14', accent: '#B9A7FF', deco: 'bones' },
    monsters: ['skeleton', 'bat', 'ghost'], boss: 'lich'
  },
  {
    id: 'mines', name: 'The Goblin Mines', short: 'Mines',
    intro: 'Goblins dig for gold here, and they do not like visitors.',
    pal: { floor: '#6B5440', floor2: '#76604A', wall: '#3E2E22', wallTop: '#9A7552', edge: '#261B13', light: '255,190,110', fog: '#140D08', accent: '#FFB347', deco: 'rails' },
    monsters: ['goblin', 'slime', 'bomber'], boss: 'chief'
  },
  {
    id: 'frozen', name: 'The Frozen Caverns', short: 'Caverns',
    intro: 'Ice covers every wall. Your breath turns to clouds.',
    pal: { floor: '#9CC3DD', floor2: '#AED0E6', wall: '#3F6A8C', wallTop: '#D9F0FF', edge: '#25425A', light: '220,240,255', fog: '#0A1622', accent: '#7FDBFF', deco: 'crystals' },
    monsters: ['wolf', 'wisp', 'yeti'], boss: 'giant'
  },
  {
    id: 'castle', name: 'The Dark Castle', short: 'Castle',
    intro: 'Red banners hang in silent halls. The knights still keep watch.',
    pal: { floor: '#5A4048', floor2: '#664A53', wall: '#2E1E25', wallTop: '#8E5A68', edge: '#1A1015', light: '255,170,140', fog: '#100608', accent: '#FF6B6B', deco: 'banners' },
    monsters: ['knight', 'gargoyle', 'mage'], boss: 'shadow'
  },
  {
    id: 'lair', name: "The Dragon's Lair", short: 'Lair',
    intro: 'The air is hot and smells of smoke. Gold shines in the lava light.',
    pal: { floor: '#5C3A2E', floor2: '#6A4436', wall: '#2C1712', wallTop: '#B0543A', edge: '#190B08', light: '255,150,80', fog: '#140503', accent: '#FF8C42', deco: 'lava' },
    monsters: ['imp', 'drake', 'golem'], boss: 'dragon'
  }
];

DX.FLOORS_PER_WORLD = 3;

// ability: what makes the monster special in battle (explained to the player in the battle panel)
DX.ABILITIES = {
  none: '',
  swift: 'Swift: attacks twice when you make a mistake.',
  poison: 'Poison: a mistake poisons you for 3 turns.',
  shield: 'Shield: blocks your first hit.',
  drain: 'Drain: heals itself when it hits you.',
  rage: 'Rage: hits much harder below half health.',
  freeze: 'Freeze: you have less time to answer.',
  curse: 'Curse: asks you in German, you answer in English.',
  burn: 'Burn: a mistake sets you on fire for 3 turns.',
  explode: 'Explode: a mistake makes it explode for big damage.'
};

DX.MONSTERS = {
  skeleton: { name: 'Skeleton', hp: 14, atk: 6, xp: 12, gold: 6, speed: 650, ability: 'none', color: '#ECE6D6' },
  bat: { name: 'Cave Bat', hp: 9, atk: 4, xp: 9, gold: 4, speed: 380, ability: 'swift', color: '#6B4E8C' },
  ghost: { name: 'Ghost', hp: 12, atk: 6, xp: 13, gold: 6, speed: 720, ability: 'drain', color: '#D8E8FF' },
  goblin: { name: 'Goblin', hp: 18, atk: 8, xp: 15, gold: 10, speed: 520, ability: 'rage', color: '#6CBF4A' },
  slime: { name: 'Mud Slime', hp: 20, atk: 7, xp: 14, gold: 7, speed: 800, ability: 'poison', color: '#8BC34A' },
  bomber: { name: 'Goblin Bomber', hp: 14, atk: 7, xp: 16, gold: 12, speed: 560, ability: 'explode', color: '#7DAA3B' },
  wolf: { name: 'Ice Wolf', hp: 22, atk: 10, xp: 18, gold: 10, speed: 400, ability: 'swift', color: '#E3F2FD' },
  wisp: { name: 'Frost Wisp', hp: 18, atk: 9, xp: 18, gold: 11, speed: 600, ability: 'freeze', color: '#7FDBFF' },
  yeti: { name: 'Yeti', hp: 32, atk: 12, xp: 24, gold: 14, speed: 780, ability: 'shield', color: '#F5F9FF' },
  knight: { name: 'Dark Knight', hp: 34, atk: 13, xp: 26, gold: 16, speed: 700, ability: 'shield', color: '#4A4E5A' },
  gargoyle: { name: 'Gargoyle', hp: 28, atk: 12, xp: 24, gold: 14, speed: 560, ability: 'rage', color: '#8A8F98' },
  mage: { name: 'Shadow Mage', hp: 24, atk: 14, xp: 26, gold: 18, speed: 640, ability: 'curse', color: '#7B4FBF' },
  imp: { name: 'Fire Imp', hp: 28, atk: 14, xp: 28, gold: 18, speed: 420, ability: 'burn', color: '#FF5A36' },
  drake: { name: 'Young Drake', hp: 40, atk: 16, xp: 34, gold: 22, speed: 620, ability: 'drain', color: '#D9483B' },
  golem: { name: 'Lava Golem', hp: 48, atk: 17, xp: 38, gold: 24, speed: 820, ability: 'shield', color: '#5A4038' },
  // bosses: phases get harder (see DX.BOSS_PHASES)
  lich: { name: 'The Lich King', hp: 70, atk: 10, xp: 120, gold: 80, ability: 'drain', color: '#B9A7FF', boss: true },
  chief: { name: 'Goblin Chieftain', hp: 100, atk: 13, xp: 170, gold: 110, ability: 'rage', color: '#5DAA3A', boss: true },
  giant: { name: 'Frost Giant', hp: 135, atk: 16, xp: 230, gold: 140, ability: 'freeze', color: '#BDE6FF', boss: true },
  shadow: { name: 'The Shadow Lord', hp: 170, atk: 19, xp: 300, gold: 180, ability: 'curse', color: '#3B2A55', boss: true },
  dragon: { name: 'The Ancient Dragon', hp: 220, atk: 22, xp: 400, gold: 250, ability: 'burn', color: '#C8372D', boss: true }
};

// Each boss fight has three phases. Every phase uses a harder kind of challenge.
DX.BOSS_PHASES = [
  { until: 0.67, type: 'en_de', label: 'Phase 1: Translate the word' },
  { until: 0.34, type: 'grammar', label: 'Phase 2: Grammar' },
  { until: 0, type: 'gap', label: 'Phase 3: Complete the sentence' }
];

// Equipment. tier = the world where it starts to drop.
DX.WEAPONS = [
  { id: 'w0', name: 'Wooden Sword', atk: 3, tier: 0, color: '#B07A45' },
  { id: 'w1', name: 'Iron Sword', atk: 5, tier: 0, color: '#C9CED6' },
  { id: 'w2', name: 'Miner\'s Axe', atk: 7, tier: 1, color: '#D4A055' },
  { id: 'w3', name: 'Frost Blade', atk: 10, tier: 2, color: '#8FE3FF' },
  { id: 'w4', name: 'Knight\'s Longsword', atk: 13, tier: 3, color: '#E6E9EF' },
  { id: 'w5', name: 'Dragon Slayer', atk: 17, tier: 4, color: '#FF7A45' }
];
DX.ARMORS = [
  { id: 'a0', name: 'Travel Clothes', def: 0, tier: 0, color: '#8C6A4A' },
  { id: 'a1', name: 'Leather Armor', def: 2, tier: 0, color: '#A0703C' },
  { id: 'a2', name: 'Chain Mail', def: 4, tier: 1, color: '#AEB4BE' },
  { id: 'a3', name: 'Frost Mail', def: 6, tier: 2, color: '#9FDCF5' },
  { id: 'a4', name: 'Plate Armor', def: 8, tier: 3, color: '#D7DCE4' },
  { id: 'a5', name: 'Dragon Scale', def: 11, tier: 4, color: '#D9483B' }
];

DX.CONSUMABLES = {
  potion: { name: 'Health Potion', desc: 'Heals 40 % of your health.', price: 25 },
  elixir: { name: 'Elixir', desc: 'Heals all of your health.', price: 70 },
  scroll: { name: 'Hint Scroll', desc: 'In battle: removes two wrong answers.', price: 30 }
};

DX.UPGRADE_MAX = 5;
DX.upgradeCost = function (level) { return 60 + level * 50; };

DX.DIFFICULTY = {
  easy: { name: 'Easy', options: 3, time: 0, dmg: 0.75, desc: '3 answers, no timer, monsters hit softer.' },
  normal: { name: 'Normal', options: 4, time: 20, dmg: 1, desc: '4 answers, 20 seconds per question.' },
  hard: { name: 'Hard', options: 4, time: 12, dmg: 1.25, desc: '4 answers, 12 seconds, more German to English.' }
};

// Grammar challenges for doors and bosses. lvl 1 = B1, 2 = B1+, 3 = B2.
DX.GRAMMAR = [
  { lvl: 1, q: 'She ___ to the gym every Monday.', o: ['goes', 'go', 'is going', 'gone'], tip: 'Present simple for habits: he / she / it + -s.' },
  { lvl: 1, q: 'Look! It ___ outside.', o: ['is snowing', 'snows', 'snowed', 'has snow'], tip: 'Present continuous for things happening right now.' },
  { lvl: 1, q: 'We ___ the film last night.', o: ['watched', 'have watched', 'watch', 'were watch'], tip: 'Past simple with a finished time like "last night".' },
  { lvl: 1, q: 'I have lived here ___ 2019.', o: ['since', 'for', 'from', 'ago'], tip: '"since" + a point in time, "for" + a period of time.' },
  { lvl: 1, q: 'This test is ___ than the last one.', o: ['easier', 'more easy', 'easyer', 'the easiest'], tip: 'Short adjectives: -er for comparisons (easy → easier).' },
  { lvl: 1, q: 'He is the ___ player in our team.', o: ['best', 'better', 'most good', 'goodest'], tip: 'Superlative of "good" is "the best".' },
  { lvl: 1, q: 'There isn\'t ___ milk left in the fridge.', o: ['any', 'some', 'many', 'a'], tip: 'Use "any" in negative sentences.' },
  { lvl: 1, q: 'How ___ money do you need?', o: ['much', 'many', 'lot', 'few'], tip: '"much" with uncountable nouns like money.' },
  { lvl: 1, q: 'I\'m good ___ playing the guitar.', o: ['at', 'in', 'on', 'for'], tip: 'good at + -ing.' },
  { lvl: 1, q: 'We arrived ___ the airport at six.', o: ['at', 'in', 'to', 'on'], tip: 'arrive at a building or place, arrive in a city or country.' },
  { lvl: 1, q: 'Can you help me? I ___ carry this box.', o: ['can\'t', 'mustn\'t', 'don\'t must', 'not can'], tip: 'can\'t = not able to.' },
  { lvl: 1, q: 'My brother ___ like spicy food.', o: ['doesn\'t', 'don\'t', 'isn\'t', 'not'], tip: 'he / she / it + doesn\'t + verb.' },
  { lvl: 1, q: 'They ___ playing football when it started to rain.', o: ['were', 'was', 'are', 'did'], tip: 'Past continuous: was / were + -ing.' },
  { lvl: 1, q: 'I\'m going ___ my grandparents this weekend.', o: ['to visit', 'visit', 'visiting', 'visited'], tip: 'be going to + verb for plans.' },
  { lvl: 2, q: 'I ___ never been to Ireland.', o: ['have', 'has', 'am', 'did'], tip: 'Present perfect: have / has + past participle.' },
  { lvl: 2, q: 'If it rains tomorrow, we ___ at home.', o: ['will stay', 'would stay', 'stayed', 'stay'], tip: 'First conditional: if + present, will + verb.' },
  { lvl: 2, q: 'If I ___ more money, I would buy a car.', o: ['had', 'have', 'would have', 'will have'], tip: 'Second conditional: if + past simple, would + verb.' },
  { lvl: 2, q: 'The bridge ___ in 1890.', o: ['was built', 'built', 'is building', 'has build'], tip: 'Passive: was / were + past participle.' },
  { lvl: 2, q: 'She enjoys ___ new people.', o: ['meeting', 'to meet', 'meet', 'met'], tip: 'enjoy + -ing.' },
  { lvl: 2, q: 'I decided ___ abroad next year.', o: ['to study', 'studying', 'study', 'studied'], tip: 'decide + to + verb.' },
  { lvl: 2, q: 'You ___ wear a helmet. It\'s the law.', o: ['must', 'mustn\'t', 'needn\'t', 'could'], tip: '"must" for rules and strong obligation.' },
  { lvl: 2, q: 'You ___ bring food. There is a lot here.', o: ['don\'t have to', 'mustn\'t', 'can\'t', 'have'], tip: '"don\'t have to" = it is not necessary.' },
  { lvl: 2, q: 'That\'s the girl ___ won the race.', o: ['who', 'which', 'whose', 'where'], tip: '"who" for people in relative clauses.' },
  { lvl: 2, q: 'This is the town ___ I grew up.', o: ['where', 'which', 'who', 'what'], tip: '"where" for places in relative clauses.' },
  { lvl: 2, q: 'I\'ve ___ finished my homework.', o: ['just', 'yet', 'ever', 'since'], tip: '"just" = a very short time ago, with present perfect.' },
  { lvl: 2, q: 'Have you finished your project ___?', o: ['yet', 'already', 'just', 'still'], tip: '"yet" in questions and negatives at the end.' },
  { lvl: 2, q: 'He used to ___ in Graz before he moved.', o: ['live', 'living', 'lived', 'lives'], tip: 'used to + verb for past habits.' },
  { lvl: 2, q: 'Neither Tom ___ Lisa came to the party.', o: ['nor', 'or', 'and', 'but'], tip: 'neither ... nor.' },
  { lvl: 2, q: 'I\'m looking forward ___ you soon.', o: ['to seeing', 'to see', 'seeing', 'see'], tip: 'look forward to + -ing.' },
  { lvl: 3, q: 'If I ___ harder, I would have passed the exam.', o: ['had studied', 'studied', 'would study', 'have studied'], tip: 'Third conditional: if + past perfect, would have + past participle.' },
  { lvl: 3, q: 'When we arrived, the film ___ already started.', o: ['had', 'has', 'was', 'have'], tip: 'Past perfect for the earlier of two past actions.' },
  { lvl: 3, q: 'She said that she ___ tired.', o: ['was', 'is', 'were', 'be'], tip: 'Reported speech moves the tense back (is → was).' },
  { lvl: 3, q: 'I wish I ___ speak Spanish.', o: ['could', 'can', 'will', 'would can'], tip: 'wish + past form for present wishes.' },
  { lvl: 3, q: 'By next June, I ___ my degree.', o: ['will have finished', 'will finish', 'finish', 'am finishing'], tip: 'Future perfect: will have + past participle.' },
  { lvl: 3, q: 'The new phones ___ produced in China at the moment.', o: ['are being', 'are been', 'is being', 'have being'], tip: 'Present continuous passive: am / is / are being + past participle.' },
  { lvl: 3, q: 'I\'d rather you ___ smoke in here.', o: ['didn\'t', 'don\'t', 'won\'t', 'not'], tip: 'would rather + person + past form.' },
  { lvl: 3, q: 'You ___ have told me! I would have helped.', o: ['should', 'must', 'can', 'will'], tip: 'should have + past participle = criticism of the past.' },
  { lvl: 3, q: 'He ___ be at home. His car is outside.', o: ['must', 'can\'t', 'should', 'has to'], tip: '"must" for logical certainty.' },
  { lvl: 3, q: 'Hardly ___ the room when the phone rang.', o: ['had I entered', 'I had entered', 'I entered', 'did I entered'], tip: 'Inversion after "hardly": had + subject + participle.' },
  { lvl: 3, q: 'It\'s time we ___ home.', o: ['went', 'go', 'going', 'will go'], tip: '"It\'s time" + past simple.' },
  { lvl: 3, q: 'She got her hair ___ yesterday.', o: ['cut', 'to cut', 'cutting', 'cuts'], tip: 'get something done: get + object + past participle.' },
  { lvl: 3, q: 'Despite ___ tired, he finished the race.', o: ['being', 'he was', 'be', 'to be'], tip: 'despite + -ing or noun.' },
  { lvl: 3, q: 'The more you practise, the ___ you get.', o: ['better', 'best', 'good', 'more good'], tip: 'the + comparative, the + comparative.' }
];

// English lines the characters say. Short and clear on purpose.
DX.LINES = {
  start: ['Find the stairs that lead deeper.', 'Explore the rooms and open the chests.'],
  bossDoor: 'A heavy door. You hear something breathing behind it.',
  secret: 'The wall crumbles! A secret room!',
  locked: 'The door is locked with a magic rune. Answer correctly to open it.',
  stairs: 'Stairs lead down into the dark.',
  lowHp: 'You are badly hurt. Drink a potion.'
};
