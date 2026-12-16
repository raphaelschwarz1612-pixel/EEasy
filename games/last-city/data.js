// Last City: world map, items, buildings, missions and dialogue.
// Positions are in tiles (1 tile = 40 px). The game code turns them into pixels.
// English text is written for B1–B2 learners. Words that are in EEasy's word list (js/vocab.js)
// are highlighted automatically in dialogue, so players can tap them for the German meaning.

window.LC_DATA = (function () {
  const W = 92, H = 62;

  // ---------- districts (unlocked chapter by chapter) ----------
  const DISTRICTS = [
    { id: 'A', name: 'Maple Lane', x: 0, y: 31, w: 30, h: 31, chapter: 1, topics: ['travel', 'life'] },
    { id: 'B', name: 'Oak Street', x: 31, y: 31, w: 30, h: 31, chapter: 2, topics: ['life', 'work'] },
    { id: 'C', name: 'Market Quarter', x: 0, y: 0, w: 61, h: 30, chapter: 3, topics: ['study', 'life', 'tech'] },
    { id: 'D', name: 'Hospital District', x: 62, y: 31, w: 30, h: 31, chapter: 4, topics: ['health'] },
    { id: 'E', name: 'North Park', x: 62, y: 0, w: 30, h: 30, chapter: 5, topics: ['environment', 'tech', 'work'] }
  ];

  // ---------- roads (drawn on the ground, walkable) ----------
  const ROADS = [
    { name: 'Maple Lane', x: 0, y: 44, w: 30, h: 4 },
    { name: 'Elm Street', x: 12, y: 31, w: 4, h: 31, v: true },
    { name: 'Oak Street', x: 31, y: 44, w: 30, h: 4 },
    { name: 'Station Road', x: 44, y: 31, w: 4, h: 31, v: true },
    { name: 'Clinic Way', x: 62, y: 44, w: 30, h: 4 },
    { name: 'Hospital Drive', x: 76, y: 31, w: 4, h: 31, v: true },
    { name: 'Main Street', x: 0, y: 20, w: 92, h: 4 },
    { name: 'School Street', x: 12, y: 0, w: 4, h: 30, v: true },
    { name: 'Market Road', x: 44, y: 0, w: 4, h: 30, v: true },
    { name: 'Tower Road', x: 76, y: 0, w: 4, h: 30, v: true }
  ];

  // Street name signs (reading road signs is part of finding places)
  const SIGNS = [
    { x: 17.2, y: 43.2, text: 'Maple Lane' }, { x: 11, y: 49, text: 'Elm Street' },
    { x: 32.5, y: 43.2, text: 'Oak Street' }, { x: 43, y: 49, text: 'Station Road' },
    { x: 63.5, y: 43.2, text: 'Clinic Way' }, { x: 75, y: 49, text: 'Hospital Drive' },
    { x: 3, y: 19.2, text: 'Main Street' }, { x: 11, y: 26, text: 'School Street' },
    { x: 43, y: 26, text: 'Market Road' }, { x: 75, y: 26, text: 'Tower Road' }, { x: 64, y: 19.2, text: 'Main Street' }
  ];

  // ---------- gates between districts ----------
  const GATES = [
    { id: 'G1', name: 'Oak Street gate', x: 30, y: 44, w: 1, h: 4, chapter: 2, questions: 3 },
    { id: 'G2', name: 'Elm Street north gate', x: 12, y: 30, w: 4, h: 1, chapter: 3, questions: 2 },
    { id: 'G3', name: 'Station Road north gate', x: 44, y: 30, w: 4, h: 1, chapter: 3, questions: 3 },
    { id: 'G4', name: 'Clinic Way gate', x: 61, y: 44, w: 1, h: 4, chapter: 4, questions: 3 },
    { id: 'G5', name: 'Main Street east gate', x: 61, y: 20, w: 1, h: 4, chapter: 5, questions: 2 },
    { id: 'G6', name: 'Tower Road gate', x: 76, y: 30, w: 4, h: 1, chapter: 5, questions: 3 }
  ];

  // Fences between districts (gaps are where the gates are)
  const FENCES = [
    { x: 0, y: 30, w: 12, h: 1 }, { x: 16, y: 30, w: 28, h: 1 }, { x: 48, y: 30, w: 28, h: 1 }, { x: 80, y: 30, w: 12, h: 1 },
    { x: 30, y: 31, w: 1, h: 13 }, { x: 30, y: 48, w: 1, h: 14 },
    { x: 61, y: 0, w: 1, h: 20 }, { x: 61, y: 24, w: 1, h: 20 }, { x: 61, y: 48, w: 1, h: 14 }
  ];

  // ---------- items ----------
  // kind: food (eat for energy), heal (restore health), mat (crafting), quest, weapon
  const ITEMS = {
    water: { name: 'Bottle of water', plural: 'bottles of water', kind: 'food', energy: 20, icon: 'bottle', color: '#4FA3F7', price: 6 },
    juice: { name: 'Bottle of orange juice', plural: 'bottles of orange juice', kind: 'food', energy: 15, icon: 'bottle', color: '#FF9F0A', price: 5 },
    oil: { name: 'Bottle of cooking oil', plural: 'bottles of cooking oil', kind: 'mat', icon: 'bottle', color: '#D4B106', price: 4 },
    can: { name: 'Can of food', plural: 'cans of food', kind: 'food', energy: 35, icon: 'can', color: '#E0533D', price: 8 },
    apple: { name: 'Apple', plural: 'apples', kind: 'food', energy: 15, icon: 'apple', color: '#34C759', price: 3 },
    bandage: { name: 'Bandage', plural: 'bandages', kind: 'heal', heal: 35, icon: 'bandage', color: '#FF6B81', price: 10 },
    painkillers: { name: 'Painkillers', plural: 'packs of painkillers', kind: 'heal', heal: 20, icon: 'pill', color: '#AF52DE', price: 8 },
    antibiotics: { name: 'Antibiotics', plural: 'packs of antibiotics', kind: 'quest', icon: 'medicine', color: '#30B0C7' },
    cloth: { name: 'Piece of cloth', plural: 'pieces of cloth', kind: 'mat', icon: 'cloth', color: '#5E9CEC', price: 3 },
    planks: { name: 'Wooden plank', plural: 'wooden planks', kind: 'mat', icon: 'plank', color: '#B7793E', price: 4 },
    scrap: { name: 'Scrap metal', plural: 'pieces of scrap metal', kind: 'mat', icon: 'scrap', color: '#8E9AAF', price: 4 },
    nails: { name: 'Box of nails', plural: 'boxes of nails', kind: 'mat', icon: 'nails', color: '#6C7A89', price: 5 },
    toolbox: { name: 'Toolbox', plural: 'toolboxes', kind: 'quest', icon: 'toolbox', color: '#FF3B30' },
    battery: { name: 'Car battery', plural: 'car batteries', kind: 'quest', icon: 'battery', color: '#34C759' },
    cable: { name: 'Cable', plural: 'cables', kind: 'mat', icon: 'cable', color: '#FF9500', price: 6 },
    antenna: { name: 'Antenna', plural: 'antennas', kind: 'quest', icon: 'antenna', color: '#8E8E93' },
    seeds: { name: 'Packet of seeds', plural: 'packets of seeds', kind: 'mat', icon: 'seeds', color: '#7CB342', price: 6 },
    bat: { name: 'Baseball bat', kind: 'weapon', icon: 'bat', color: '#C68642', dmg: 2, rate: 0.42, reach: 50 },
    crowbar: { name: 'Crowbar', kind: 'weapon', icon: 'crowbar', color: '#E5484D', dmg: 2.6, rate: 0.36, reach: 52 },
    spikedbat: { name: 'Spiked bat', kind: 'weapon', icon: 'bat', color: '#8B5A2B', dmg: 3.6, rate: 0.42, reach: 54 },
    axe: { name: 'Fire axe', kind: 'weapon', icon: 'axe', color: '#FF3B30', dmg: 4.6, rate: 0.55, reach: 58 }
  };
  const FISTS = { name: 'Fists', dmg: 1, rate: 0.35, reach: 40 };

  // Loot tables: [item, weight, min, max]. 'coins' gives coins.
  const LOOT = {
    food: [['can', 4, 1, 1], ['water', 3, 1, 1], ['juice', 3, 1, 1], ['apple', 2, 1, 2]],
    drinks: [['water', 4, 1, 2], ['juice', 4, 1, 2], ['oil', 3, 1, 1]],
    cans: [['can', 6, 1, 2], ['oil', 1, 1, 1]],
    medical: [['bandage', 4, 1, 1], ['painkillers', 3, 1, 1], ['cloth', 3, 1, 2]],
    cloth: [['cloth', 6, 1, 2], ['coins', 2, 3, 6]],
    tools: [['nails', 4, 1, 1], ['scrap', 4, 1, 2], ['planks', 3, 1, 2]],
    wood: [['planks', 8, 2, 3], ['nails', 2, 1, 1]],
    metal: [['scrap', 8, 1, 2], ['nails', 3, 1, 1]],
    elec: [['cable', 6, 1, 1], ['scrap', 3, 1, 1], ['coins', 2, 4, 8]],
    seeds: [['seeds', 6, 1, 1], ['cloth', 2, 1, 1]],
    small: [['coins', 5, 3, 8], ['cloth', 3, 1, 1], ['juice', 2, 1, 1], ['bandage', 1, 1, 1]],
    coins: [['coins', 1, 12, 25]],
    locker: [['bandage', 3, 1, 2], ['coins', 3, 10, 20], ['nails', 2, 2, 2], ['can', 2, 2, 2]]
  };

  // ---------- buildings ----------
  // door: where the player stands to search. side 'b' = door on the front (south), 't' = door at the back (north).
  // Containers: [name, loot table, locked?] – locked ones need an English challenge.
  function B(id, name, x, y, w, h, side, wall, roof, district, topics, rooms) {
    return { id, name, x, y, w, h, side, wall, roof, district, topics, rooms: rooms.map(function (r) {
      return { name: r[0], containers: r[1].map(function (c) { return { name: c[0], loot: c[1], locked: !!c[2] }; }) };
    }) };
  }
  const BUILDINGS = [
    B('apt', 'Your apartment', 1, 33, 10, 9, 'b', '#E8C39E', '#B65D4B', 'A', ['life'], [
      ['Kitchen', [['Fridge', 'food'], ['Cupboard', 'cans']]],
      ['Bathroom', [['Mirror cabinet', 'medical']]],
      ['Bedroom', [['Wardrobe', 'cloth'], ['Under the bed', 'small']]]]),
    B('shop', 'Corner Shop', 17, 33, 12, 9, 'b', '#9FD3C7', '#2F7F79', 'A', ['life', 'travel'], [
      ['Shop floor', [['Drinks shelf', 'drinks'], ['Food shelf', 'cans'], ['Counter', 'small']]],
      ['Storage room', [['Cardboard boxes', 'food'], ['Locked cash box', 'coins', true]]]]),
    B('bluehouse', 'Blue House', 1, 50, 10, 9, 't', '#7FB2E5', '#3C5A99', 'A', ['life'], [
      ['Living room', [['Sofa', 'small'], ['Bookshelf', 'cloth']]],
      ['Kitchen', [['Fridge', 'food'], ['Drawer', 'tools']]]]),
    B('garage', 'Garage', 17, 50, 9, 7, 't', '#C9CED6', '#6B7280', 'A', ['travel'], [
      ['Garage', [['Workbench', 'tools'], ['Behind the lawn mower', 'wood'], ['Metal cabinet', 'locker', true]]]]),

    B('hardware', 'Hardware Store', 32, 33, 11, 9, 'b', '#F4C06A', '#B3541E', 'B', ['work'], [
      ['Shop floor', [['Wood shelf', 'wood'], ['Metal shelf', 'metal'], ['Nails aisle', 'tools']]],
      ['Back office', [['Under the counter', 'tools'], ['Locked safe', 'coins', true]]]]),
    B('diner', 'Diner', 49, 33, 11, 9, 'b', '#F7A6A6', '#C0392B', 'B', ['life'], [
      ['Kitchen', [['Fridge', 'food'], ['Freezer', 'cans'], ['Pantry', 'food']]],
      ['Dining room', [['Behind the bar', 'drinks']]]]),
    B('flats', 'Apartment Block', 32, 50, 11, 11, 't', '#D7C4E8', '#6B4C9A', 'B', ['life', 'study'], [
      ['Flat 1', [['Kitchen cupboard', 'food'], ['Wardrobe', 'cloth']]],
      ['Flat 2', [['Bathroom cabinet', 'medical'], ['Under the bed', 'small']]]]),
    B('firestation', 'Fire Station', 54, 55, 7, 6.5, 't', '#E5484D', '#9B1C1C', 'B', ['work'], [
      ['Garage', [['First aid box', 'medical'], ['Firefighter locker', 'locker', true]]]]),

    B('electronics', 'Electronics Shop', 1, 4, 10, 13, 'b', '#A7C7E7', '#2B5D8A', 'C', ['tech'], [
      ['Shop', [['Phone counter', 'small'], ['Cable wall', 'elec']]],
      ['Storage', [['Locked cage', 'elec', true]]]]),
    B('supermarket', 'Supermarket', 17, 3, 13, 14, 'b', '#B5E48C', '#3F7D20', 'C', ['life'], [
      ['Aisles', [['Drinks aisle', 'drinks'], ['Canned food aisle', 'cans'], ['Household aisle', 'cloth']]],
      ['Storage', [['Wooden pallets', 'wood'], ['Locked office', 'coins', true]]]]),
    B('school', 'School', 31, 3, 12, 14, 'b', '#F9D976', '#C77D16', 'C', ['study'], [
      ['Classroom', [["Teacher's desk", 'small'], ['Lockers', 'cloth']]],
      ['Library', [['Reading table', 'small'], ['Behind the tall bookshelf', 'small'], ['Behind the small bookshelf', 'cloth']]],
      ['Staff room', [['Locked first aid cabinet', 'medical', true]]]]),
    B('bakery', 'Bakery', 1, 25, 10, 4.5, 't', '#F3D2B3', '#A0522D', 'C', ['life'], [
      ['Bakery', [['Flour sacks', 'cloth'], ['Storage shelf', 'food']]]]),
    B('police', 'Police Station', 17, 25, 13, 4.5, 't', '#9DB4D0', '#1F3A5F', 'C', ['work'], [
      ['Office', [['Desk', 'small'], ['Locked weapon cabinet', 'locker', true]]],
      ['Garage', [['Next to the police car', 'metal'], ['Tool wall', 'tools']]]]),

    B('hospital', 'City Hospital', 63, 33, 12, 10, 'b', '#EEF2F7', '#5AA9E6', 'D', ['health'], [
      ['Reception', [['Desk', 'small']]],
      ['Ward', [['Medical trolley', 'medical'], ['Bedside table', 'food']]],
      ['Storage', [['Locked medicine cabinet', 'medical', true]]]]),
    B('pharmacy', 'Pharmacy', 81, 33, 10, 9, 'b', '#C9F2E0', '#1E9E6A', 'D', ['health'], [
      ['Pharmacy', [['White cabinet, top shelf', 'medical'], ['White cabinet, bottom shelf', 'cloth'], ['Grey cabinet', 'medical'], ['Desk drawer', 'small'], ['Fridge', 'drinks']]]]),
    B('clinic', 'Clinic Office', 63, 50, 12, 10, 't', '#D9E4F5', '#41658A', 'D', ['health', 'work'], [
      ['Office', [['Desk drawer', 'small'], ['Filing cabinet', 'cloth']]],
      ['Staff kitchen', [['Fridge', 'drinks']]]]),
    B('coffee', 'Coffee Shop', 81, 50, 10, 9, 't', '#E7C8A0', '#6F4E37', 'D', ['life'], [
      ['Café', [['Counter fridge', 'drinks'], ['Storage shelf', 'cans'], ['Behind the counter', 'small']]]]),

    B('office', 'Office Tower', 63, 2, 12, 15, 'b', '#B8C4D6', '#34495E', 'E', ['work', 'tech'], [
      ['Lobby', [['Reception desk', 'small']]],
      ['Storage room', [['Top shelf', 'elec'], ['Boxes', 'elec']]],
      ['Kitchen', [['Fridge', 'food']]]]),
    B('gas', 'Gas Station', 81, 25, 10, 4.5, 't', '#FFE08A', '#D35400', 'E', ['travel', 'environment'], [
      ['Shop', [['Snack shelf', 'cans'], ['Drinks fridge', 'drinks']]],
      ['Back room', [['Garden supplies', 'seeds'], ['Locked tool box', 'tools', true]]]])
  ];

  // ---------- props (cars, trees, etc.) ----------
  // type, x, y, (w, h), extra
  const PROPS = [
    // District A
    { t: 'car', x: 19, y: 45.3, color: '#E5484D', dir: 'h', label: 'red car' },
    { t: 'car', x: 4, y: 45.3, color: '#3B82F6', dir: 'h' },
    { t: 'car', x: 24, y: 46.4, color: '#F5F5F5', dir: 'h' },
    { t: 'car', x: 12.6, y: 53, color: '#FFD60A', dir: 'v' },
    { t: 'busstop', x: 16.6, y: 58.6 },
    { t: 'tree', x: 27.5, y: 51 }, { t: 'tree', x: 28, y: 58 }, { t: 'tree', x: 11.6, y: 32.6 }, { t: 'tree', x: 27.6, y: 36 },
    { t: 'bin', x: 11.4, y: 42.6 }, { t: 'bin', x: 16.6, y: 42.6 }, { t: 'bench', x: 20, y: 42.7 },
    { t: 'cone', x: 8, y: 47 }, { t: 'cone', x: 9, y: 47.4 },
    { t: 'lamp', x: 2, y: 43 }, { t: 'lamp', x: 26, y: 43 },
    // District B
    { t: 'car', x: 37, y: 45.4, color: '#30B0C7', dir: 'h' },
    { t: 'car', x: 44.7, y: 38, color: '#8E8E93', dir: 'v' },
    { t: 'car', x: 53, y: 46.5, color: '#FF9F0A', dir: 'h' },
    { t: 'truck', x: 45.2, y: 55, color: '#E5484D' },
    { t: 'tree', x: 32.5, y: 43.2 }, { t: 'tree', x: 60, y: 43.2 }, { t: 'tree', x: 43.4, y: 61 },
    { t: 'bin', x: 48.6, y: 42.6 }, { t: 'bench', x: 34, y: 42.7 }, { t: 'lamp', x: 40, y: 43 }, { t: 'lamp', x: 57, y: 43 },
    { t: 'hydrant', x: 49, y: 48.8 },
    // District C
    { t: 'car', x: 6, y: 21.3, color: '#3B82F6', dir: 'h' },
    { t: 'car', x: 25, y: 22.3, color: '#FFFFFF', dir: 'h' },
    { t: 'car', x: 12.7, y: 8, color: '#E5484D', dir: 'v' },
    { t: 'bus', x: 33, y: 21 },
    { t: 'police', x: 40, y: 22.4 },
    { t: 'pond', x: 51, y: 5, w: 7, h: 6 },
    { t: 'tree', x: 50, y: 3 }, { t: 'tree', x: 59.5, y: 3.5 }, { t: 'tree', x: 49.6, y: 13 }, { t: 'tree', x: 55, y: 15.5 },
    { t: 'tree', x: 59.5, y: 12 }, { t: 'tree', x: 53, y: 18.4 }, { t: 'tree', x: 59.6, y: 17.6 },
    { t: 'bench', x: 54, y: 12.6 }, { t: 'lamp', x: 30.5, y: 19 }, { t: 'lamp', x: 8, y: 19 },
    { t: 'bin', x: 16.5, y: 19 }, { t: 'tree', x: 1, y: 2 }, { t: 'tree', x: 30.6, y: 2 },
    // District D
    { t: 'ambulance', x: 70, y: 45.4 },
    { t: 'car', x: 84, y: 46.4, color: '#5856D6', dir: 'h' },
    { t: 'car', x: 76.6, y: 55, color: '#F5F5F5', dir: 'v' },
    { t: 'tree', x: 80.5, y: 32.6 }, { t: 'tree', x: 91, y: 43.3 }, { t: 'tree', x: 76, y: 61 }, { t: 'tree', x: 91, y: 61 },
    { t: 'bench', x: 66, y: 43.6 }, { t: 'lamp', x: 72, y: 43.4 }, { t: 'lamp', x: 88, y: 43 }, { t: 'bin', x: 80.5, y: 42.6 },
    // District E
    { t: 'tower', x: 84, y: 4, w: 4, h: 5 },
    { t: 'car', x: 70, y: 21.3, color: '#34C759', dir: 'h' },
    { t: 'pump', x: 84, y: 23.6 }, { t: 'pump', x: 88, y: 23.6 },
    { t: 'tree', x: 81, y: 14 }, { t: 'tree', x: 90.5, y: 14.5 }, { t: 'tree', x: 82, y: 18 }, { t: 'tree', x: 89, y: 2 },
    { t: 'tree', x: 75.6, y: 2 }, { t: 'tree', x: 91, y: 9 }, { t: 'bench', x: 86, y: 16 }, { t: 'lamp', x: 72, y: 19 }
  ];

  // ---------- the safehouse (fire station yard) ----------
  const BASE = {
    zone: { x: 48.4, y: 48.6, w: 12.6, h: 13.4 },
    door: { x: 57.5, y: 54.4 },
    bell: { x: 49.6, y: 53.2 },
    bench: { x: 51.4, y: 49.6, w: 2.4, h: 1 },   // workbench
    radio: { x: 49.6, y: 50.6 },                // study desk (training)
    // barricade segments (block zombies, not you)
    barricades: [
      { x: 48.4, y: 48.4, w: 3.2, h: 0.5 }, { x: 51.6, y: 48.4, w: 3.2, h: 0.5 }, { x: 54.8, y: 48.4, w: 3.2, h: 0.5 }, { x: 58, y: 48.4, w: 3, h: 0.5 },
      { x: 48.1, y: 48.4, w: 0.5, h: 3.4 }, { x: 48.1, y: 51.8, w: 0.5, h: 3.4 }, { x: 48.1, y: 55.2, w: 0.5, h: 3.4 }, { x: 48.1, y: 58.6, w: 0.5, h: 3.4 }
    ],
    spawns: [{ x: 34, y: 46 }, { x: 46, y: 36 }, { x: 59, y: 46 }, { x: 46, y: 60.5 }, { x: 40, y: 45 }],
    spots: {
      maya: { x: 55.6, y: 52.6 }, sam: { x: 58.4, y: 53.8 }, zoe: { x: 53.4, y: 53.6 }, novak: { x: 53.6, y: 57 }
    },
    // where built structures appear
    structures: {
      beds: { x: 49.2, y: 59.4, w: 4.4, h: 2 },
      infirmary: { x: 49, y: 55.6, w: 3.6, h: 2.6 },
      workshop: { x: 55, y: 49.4, w: 2.6, h: 1.4 },
      garden: { x: 58, y: 49.2, w: 2.8, h: 3 },
      watchtower: { x: 59.4, y: 52.8, w: 1.4, h: 1.4 }
    }
  };

  // Things you build at the workbench
  const STRUCTURES = {
    barricades: { name: 'Barricades', desc: 'Wooden barricades around the yard. Zombies have to break them before they reach the door.', cost: { planks: 6, scrap: 4 } },
    beds: { name: 'Beds', desc: 'Somewhere to sleep for the survivors. Sleeping in a bed fills your energy.', cost: { planks: 4, cloth: 2 } },
    workshop: { name: 'Workshop', desc: "Sam's workshop. You can make better weapons here.", cost: { toolbox: 1, battery: 1, scrap: 2 } },
    infirmary: { name: 'Infirmary', desc: 'A small medical tent. Dr. Novak heals you for free.', cost: { planks: 4, cloth: 3, painkillers: 1 } },
    walls: { name: 'Strong walls', desc: 'Metal sheets on the barricades. They are twice as strong.', cost: { scrap: 6, nails: 2, planks: 2 }, needs: 'barricades' },
    garden: { name: 'Garden', desc: 'Vegetables and fruit trees. You can pick fresh apples here.', cost: { seeds: 1, water: 2, planks: 3 } },
    watchtower: { name: 'Watchtower', desc: 'A lookout on the wall. A survivor on the tower helps you during attacks.', cost: { planks: 8, scrap: 3, nails: 2 } }
  };

  // Crafting recipes (items)
  const RECIPES = [
    { id: 'bandage', makes: 'bandage', n: 1, cost: { cloth: 2 }, desc: 'Heals 35 health.' },
    { id: 'spikedbat', makes: 'spikedbat', n: 1, cost: { bat: 1, nails: 2, scrap: 1 }, needs: 'workshop', desc: 'Stronger than a normal bat.' },
    { id: 'nails', makes: 'nails', n: 1, cost: { scrap: 2 }, needs: 'workshop', desc: 'Turn scrap metal into nails.' }
  ];

  // What Maya sells once the safehouse is open
  const SHOP = ['water', 'can', 'bandage', 'planks', 'scrap', 'nails', 'cloth', 'seeds'];

  // ---------- street pickups (come back every new day) ----------
  const PICKUPS = [
    // A
    { x: 8, y: 43.4, item: 'juice' }, { x: 22, y: 48.6, item: 'water' }, { x: 3, y: 48.7, item: 'planks' }, { x: 27, y: 49, item: 'scrap' },
    { x: 18, y: 59.6, item: 'can' }, { x: 13.2, y: 34, item: 'cloth' }, { x: 26.6, y: 60.5, item: 'planks' },
    // B
    { x: 35, y: 43.2, item: 'planks' }, { x: 41, y: 48.8, item: 'planks' }, { x: 46.2, y: 33, item: 'scrap' }, { x: 33, y: 47.4, item: 'scrap' },
    { x: 58, y: 43.4, item: 'oil' }, { x: 44.3, y: 50, item: 'planks' }, { x: 47.4, y: 59, item: 'scrap' }, { x: 39, y: 61.2, item: 'cloth' },
    // C
    { x: 3, y: 23.6, item: 'scrap' }, { x: 15, y: 2, item: 'planks' }, { x: 29, y: 19.4, item: 'water' }, { x: 45.5, y: 12, item: 'can' },
    { x: 57, y: 14, item: 'apple' }, { x: 40, y: 24.6, item: 'nails' }, { x: 13, y: 27, item: 'juice' },
    // D
    { x: 66, y: 46.6, item: 'water' }, { x: 78.6, y: 36, item: 'juice' }, { x: 88, y: 48.8, item: 'water' }, { x: 73, y: 49, item: 'oil' },
    { x: 77.2, y: 60, item: 'water' }, { x: 63.5, y: 61, item: 'juice' }, { x: 90.6, y: 45, item: 'bandage' },
    // E
    { x: 79, y: 10, item: 'scrap' }, { x: 66, y: 23.4, item: 'cable' }, { x: 87, y: 19, item: 'apple' }, { x: 90, y: 27, item: 'planks' }
  ];

  // ---------- supply crates (locked with an English challenge) ----------
  // topics: which words from the word list fit this place
  const CRATES = [
    { id: 'c1', x: 17.4, y: 61, topics: ['travel'], loot: ['can', 'water'], note: 'Abandoned luggage at the bus stop' },
    { id: 'c2', x: 27.6, y: 43, topics: ['travel', 'life'], loot: ['bandage', 'planks'] },
    { id: 'c3', x: 6, y: 49, topics: ['life'], loot: ['cloth', 'can'] },
    { id: 'c4', x: 42, y: 43.2, topics: ['work'], loot: ['planks', 'scrap', 'nails'] },
    { id: 'c5', x: 60.2, y: 37.5, topics: ['life'], loot: ['can', 'juice'] },
    { id: 'c6', x: 34, y: 61.2, topics: ['life', 'study'], loot: ['bandage', 'cloth'] },
    { id: 'c7', x: 42.8, y: 19.2, topics: ['study'], loot: ['nails', 'cloth', 'water'] },
    { id: 'c8', x: 16.6, y: 2, topics: ['life'], loot: ['can', 'can'] },
    { id: 'c9', x: 2, y: 19.3, topics: ['tech'], loot: ['cable', 'scrap'] },
    { id: 'c10', x: 49.6, y: 18.6, topics: ['environment'], loot: ['seeds', 'apple'] },
    { id: 'c11', x: 75.4, y: 43.2, topics: ['health'], loot: ['bandage', 'painkillers'] },
    { id: 'c12', x: 91, y: 32.6, topics: ['health'], loot: ['bandage', 'water'] },
    { id: 'c13', x: 62.6, y: 49, topics: ['health', 'work'], loot: ['painkillers', 'cloth'] },
    { id: 'c14', x: 75.4, y: 18.6, topics: ['work', 'tech'], loot: ['cable', 'nails'] },
    { id: 'c15', x: 90.6, y: 19, topics: ['environment'], loot: ['seeds', 'water'] },
    { id: 'c16', x: 62.6, y: 26, topics: ['environment', 'travel'], loot: ['scrap', 'planks', 'can'] }
  ];

  // ---------- characters ----------
  const NPCS = {
    maya: { name: 'Maya', role: 'Your neighbour', skin: '#F1C27D', hair: '#2B1B12', hairStyle: 'long', shirt: '#FF9F0A', pants: '#3A4A6B', start: { x: 19.6, y: 43.5 } },
    sam: { name: 'Sam', role: 'Mechanic', skin: '#8D5524', hair: '#111111', hairStyle: 'short', shirt: '#30B0C7', pants: '#4A3B2A', cap: '#FF3B30', start: { x: 23.5, y: 19.2 } },
    zoe: { name: 'Zoe', role: 'Student', skin: '#FFDBAC', hair: '#C2562B', hairStyle: 'pony', shirt: '#AF52DE', pants: '#2C3E50', backpack: '#FF3B30', start: { x: 37, y: 18.5 } },
    novak: { name: 'Dr. Novak', role: 'Doctor', skin: '#E0AC69', hair: '#6B6B6B', hairStyle: 'bun', shirt: '#FFFFFF', pants: '#5AA9E6', start: { x: 69, y: 43.9 } },
    radio: { name: 'Radio', role: 'Walkie-talkie', hidden: true }
  };

  // ---------- missions ----------
  // Each mission has an intro (dialogue), objectives in order, and an ending.
  // Objective types: talk, reach, collect, deliver, kill, find, build, escort, defend, gate, use, read, sleep
  const CHAPTERS = [
    { n: 1, title: 'The Outbreak', sub: 'Day one. The city has gone quiet.' },
    { n: 2, title: 'Finding Shelter', sub: 'You need a safe place before night comes.' },
    { n: 3, title: 'The Survivors', sub: 'You are not alone in this city.' },
    { n: 4, title: 'The Hospital', sub: 'Someone is sick. You need a doctor.' },
    { n: 5, title: 'Rebuilding the City', sub: 'Time to call for help and build a real home.' }
  ];

  const MISSIONS = [
    // ===== Chapter 1: The Outbreak =====
    { id: 'm1', ch: 1, title: 'Find Maya',
      intro: [
        ['narrator', 'You wake up on the floor of your apartment. Your phone has no signal and the streets are strangely quiet.'],
        ['narrator', 'Through the window you see your neighbour Maya. She is waving at you. She is standing next to the red car on Maple Lane.']
      ],
      obj: [{ t: 'talk', npc: 'maya', text: 'Talk to Maya. She is standing next to the red car.' }],
      end: [
        ['maya', "You're alive! I thought I was the only one left on this street."],
        ['maya', 'People got sick last night and now they attack everybody. I feel so anxious, I can hardly breathe.']
      ],
      reward: { xp: 15, coins: 5 } },

    { id: 'm2', ch: 1, title: 'Food for two', giver: 'maya',
      intro: [
        ['maya', "We can't cope with this on empty stomachs. The Corner Shop is on this side of the street."],
        ['maya', 'Please get two cans of food and one bottle of water, and bring them back to me. Be careful, the shop is not empty.']
      ],
      obj: [{ t: 'deliver', items: { can: 2, water: 1 }, npc: 'maya', text: 'Bring two cans of food and one bottle of water to Maya.' }],
      end: [['maya', "Thank you! I'm really grateful. Keep some food for yourself too. If your energy gets low, eat something from your bag."]],
      reward: { xp: 20, coins: 10, items: { can: 1 } } },

    { id: 'm3', ch: 1, title: 'Something to fight with', giver: 'maya',
      intro: [
        ['maya', "You can't fight those things with your bare hands. My brother kept an old baseball bat in the garage next to the blue house."],
        ['maya', "It's behind the lawn mower. Go and get it."]
      ],
      obj: [{ t: 'find', b: 'garage', c: 'Behind the lawn mower', item: 'bat', text: 'Find the baseball bat in the garage. It is behind the lawn mower.' }],
      end: [['narrator', 'You found the baseball bat. Press Space or the attack button to swing it.']],
      reward: { xp: 15, coins: 5 } },

    { id: 'm4', ch: 1, title: 'Clear the bus stop', giver: 'maya',
      intro: [['maya', 'Three of them are standing at the bus stop on Elm Street. We have to get past them. Can you deal with them?']],
      obj: [{ t: 'kill', n: 3, spawn: [{ x: 15, y: 58, z: 'walker' }, { x: 17, y: 60.5, z: 'walker' }, { x: 13.5, y: 60, z: 'walker' }], text: 'Defeat the three zombies at the bus stop on Elm Street.' }],
      end: [['maya', 'You did it! Come back to me, I have an idea.']],
      reward: { xp: 15, coins: 15 } },

    { id: 'm5', ch: 1, title: 'Time to leave', giver: 'maya',
      intro: [
        ['maya', "We can't stay on Maple Lane. The army closed the gate to Oak Street at the end of this road, but it has a code lock."],
        ['maya', 'The code is in English. Answer the questions on the lock and the gate will open.']
      ],
      obj: [{ t: 'gate', g: 'G1', text: 'Open the Oak Street gate at the east end of Maple Lane.' }],
      end: [['narrator', 'The gate opens with a loud click. Oak Street lies in front of you.']],
      reward: { xp: 25, coins: 15 }, chapterEnd: true },

    // ===== Chapter 2: Finding Shelter =====
    { id: 'm6', ch: 2, title: 'A safe place', giver: 'maya',
      intro: [
        ['maya', 'Walkie-talkie check. Can you hear me? Good.', 'radio'],
        ['maya', 'My uncle was a firefighter. The old fire station is at the south end of Station Road, on the east side, behind a small yard. It has thick walls. That could be our new home.', 'radio']
      ],
      obj: [
        { t: 'read', q: 'Where is the old fire station?', options: ['At the south end of Station Road, on the east side', 'Next to the Diner on Oak Street', 'Behind the Hardware Store', 'At the north end of Station Road'], a: 0, text: 'Understand where the fire station is.' },
        { t: 'reach', x: 54.5, y: 52, r: 3, text: 'Go to the fire station yard.' }
      ],
      end: [['narrator', 'The fire station looks strong. But the yard is full of zombies.']],
      reward: { xp: 20, coins: 10 } },

    { id: 'm7', ch: 2, title: 'Clear the yard',
      intro: [['maya', 'I can see them from the roof of the diner. Four of them in the yard. Get rid of them!', 'radio']],
      obj: [{ t: 'kill', n: 4, spawn: [{ x: 51, y: 51, z: 'walker' }, { x: 56, y: 52, z: 'walker' }, { x: 52, y: 57, z: 'walker' }, { x: 58, y: 50.5, z: 'runner' }], text: 'Defeat the four zombies in the fire station yard.' }],
      end: [['maya', "The yard is clear! I'm on my way.", 'radio']],
      reward: { xp: 15, coins: 20 }, effect: { npc: { maya: 'base' } } },

    { id: 'm8', ch: 2, title: 'Barricade materials', giver: 'maya',
      intro: [
        ['maya', 'This place is perfect, but we need barricades before it gets dark.'],
        ['maya', 'Collect six wooden planks and four pieces of scrap metal. The Hardware Store on Oak Street is a good place to start. Look on the streets too.']
      ],
      obj: [{ t: 'collect', items: { planks: 6, scrap: 4 }, text: 'Collect six wooden planks and four pieces of scrap metal.' }],
      end: [['maya', "That's enough! Now use the workbench in the yard to build the barricades."]],
      reward: { xp: 20, coins: 10 } },

    { id: 'm9', ch: 2, title: 'Build barricades', giver: 'maya',
      intro: [],
      obj: [{ t: 'build', s: 'barricades', text: 'Build barricades at the workbench in the yard.' }],
      end: [['maya', 'They look strong. Not perfect, but reliable enough for tonight.']],
      reward: { xp: 15, coins: 10 } },

    { id: 'm10', ch: 2, title: 'The first night', giver: 'maya',
      intro: [
        ['maya', 'The sun is going down. They always come when it gets dark.'],
        ['maya', 'When you are ready, ring the bell next to the yard. Then defend the fire station until the sun comes up. If a zombie gets through, stop it before it reaches the door.']
      ],
      obj: [{ t: 'defend', waves: [{ walker: 4 }, { walker: 4, runner: 2 }], text: 'Ring the bell, then defend the fire station.' }],
      end: [
        ['maya', 'We made it! The sun is coming up.'],
        ['maya', 'I will stay here and keep our supplies. If you have coins, you can buy things from me.']
      ],
      reward: { xp: 30, coins: 30 }, chapterEnd: true },

    // ===== Chapter 3: The Survivors =====
    { id: 'm11', ch: 3, title: 'A voice on the radio',
      intro: [
        ['radio', '... is anybody out there? This is Sam. I\'m stuck on the roof of the supermarket on Main Street.'],
        ['radio', 'There are zombies at the front door, I can\'t get down. If you hear this, please help me!'],
        ['maya', 'We have to help him! The north gate on Station Road is the fastest way to Main Street.']
      ],
      obj: [{ t: 'gate', g: 'G3', text: 'Open the north gate at the end of Station Road.' }],
      end: [['narrator', 'The gate is open. Main Street is in front of you.']],
      reward: { xp: 20, coins: 10 } },

    { id: 'm12', ch: 3, title: 'Sam on the roof', startEffect: { npc: { sam: 'start' } },
      intro: [['radio', 'I can see you! The supermarket is the big green building. Please, clear the entrance!']],
      obj: [
        { t: 'kill', n: 5, spawn: [{ x: 22, y: 20.4, z: 'walker' }, { x: 25, y: 19.5, z: 'walker' }, { x: 20, y: 22, z: 'runner' }, { x: 27, y: 21.5, z: 'walker' }, { x: 24, y: 23, z: 'runner' }], text: 'Defeat the zombies in front of the supermarket.' },
        { t: 'talk', npc: 'sam', text: 'Talk to Sam at the supermarket entrance.' }
      ],
      end: [
        ['sam', "Thanks, friend. I've been up there for two days. I was so embarrassed when I fell asleep on the roof!"],
        ['sam', "I'm a mechanic. If you have a safe place, I can fix things there."]
      ],
      reward: { xp: 20, coins: 15 } },

    { id: 'm13', ch: 3, title: 'Bring Sam home', giver: 'sam',
      intro: [['sam', 'Lead the way. I will stay close behind you.']],
      obj: [{ t: 'escort', npc: 'sam', x: 54.5, y: 52, r: 3.5, text: 'Bring Sam to the fire station. He follows you.' }],
      end: [['sam', 'Nice place! Hey, there is something I forgot to tell you.']],
      reward: { xp: 15, coins: 15 }, effect: { npc: { sam: 'base' } } },

    { id: 'm14', ch: 3, title: 'The missing student', giver: 'sam',
      intro: [
        ['sam', 'Before I climbed onto the roof, I saw a teenage girl with a red backpack. She ran into the school next to the supermarket.'],
        ['sam', 'I think she was hiding in the library, behind the tall bookshelf. She looked very independent, but nobody should be alone out there.']
      ],
      obj: [
        { t: 'read', q: 'Where is the girl hiding?', options: ['In the library, behind the tall bookshelf', 'In the classroom, under the teacher\'s desk', 'In the supermarket storage', 'Behind the small bookshelf in the library'], a: 0, text: 'Understand where the girl is hiding.' },
        { t: 'find', b: 'school', c: 'Behind the tall bookshelf', rescue: 'zoe', text: 'Find the girl in the school.' },
        { t: 'escort', npc: 'zoe', x: 54.5, y: 52, r: 3.5, text: 'Bring Zoe to the fire station.' }
      ],
      end: [['zoe', "Thank you. I'm Zoe. I had an assignment due on Friday, and now... well, I don't think anybody will check it."]],
      reward: { xp: 25, coins: 20 }, effect: { npc: { zoe: 'base' } } },

    { id: 'm15', ch: 3, title: "Sam's workshop", giver: 'sam',
      intro: [
        ['sam', 'If I build a workshop, I can make better weapons for you. I need a toolbox and a car battery.'],
        ['sam', 'The toolbox is in the Hardware Store, under the counter in the back office. The car battery is in the Police Station garage, next to the police car.']
      ],
      obj: [
        { t: 'find', b: 'hardware', c: 'Under the counter', item: 'toolbox', text: 'Get the toolbox from the Hardware Store (back office, under the counter).' },
        { t: 'find', b: 'police', c: 'Next to the police car', item: 'battery', text: 'Get the car battery from the Police Station garage. It is next to the police car.' },
        { t: 'build', s: 'workshop', text: 'Build the workshop at the workbench.' }
      ],
      end: [['sam', 'Now we are talking! Use the workbench to make a spiked bat. It hits much harder.']],
      reward: { xp: 25, coins: 20 } },

    { id: 'm16', ch: 3, title: 'Beds for everyone', giver: 'zoe',
      intro: [['zoe', "I haven't slept properly for days. Sleep deprivation is making me crazy. Could you build some beds?"]],
      obj: [{ t: 'build', s: 'beds', text: 'Build beds at the workbench.' }],
      end: [['zoe', 'A real bed! You can use them too. Sleeping fills your energy.']],
      reward: { xp: 20, coins: 20 }, chapterEnd: true },

    // ===== Chapter 4: The Hospital =====
    { id: 'm17', ch: 4, title: 'Zoe is sick',
      intro: [
        ['sam', 'We have a problem. Zoe has a high fever, and it is getting worse.'],
        ['radio', 'This is Doctor Lena Novak. I am in the City Hospital on Clinic Way. If anybody needs medical help, come to the main entrance.'],
        ['sam', 'Did you hear that? The Clinic Way gate is at the east end of Oak Street. Go!']
      ],
      obj: [{ t: 'gate', g: 'G4', text: 'Open the Clinic Way gate at the east end of Oak Street.' }],
      end: [],
      reward: { xp: 20, coins: 10 } },

    { id: 'm18', ch: 4, title: 'Find the doctor', startEffect: { npc: { novak: 'start' } },
      intro: [['radio', 'I can see movement on Clinic Way. If that is you, be careful. There is a big one near the entrance.']],
      obj: [
        { t: 'kill', n: 4, spawn: [{ x: 68, y: 45.5, z: 'walker' }, { x: 71, y: 47, z: 'runner' }, { x: 66, y: 47.4, z: 'walker' }, { x: 69.5, y: 46.2, z: 'brute' }], text: 'Defeat the zombies in front of the City Hospital.' },
        { t: 'talk', npc: 'novak', text: 'Talk to Dr. Novak at the hospital entrance.' }
      ],
      end: [
        ['novak', 'You came! I am Doctor Novak. Tell me about the symptoms. A high fever? I can treat that, but I need a few things first.']
      ],
      reward: { xp: 20, coins: 20 } },

    { id: 'm19', ch: 4, title: 'Water for the doctor', giver: 'novak',
      intro: [['novak', 'The water in the hospital is not safe. Find three bottles of water and bring them to me. Not juice, and not oil. Water!']],
      obj: [{ t: 'deliver', items: { water: 3 }, npc: 'novak', text: 'Find three bottles of water and bring them to the doctor.' }],
      end: [['novak', 'Good. Staying hydrated is important for a patient with a fever.']],
      reward: { xp: 25, coins: 15 } },

    { id: 'm20', ch: 4, title: 'The right medicine', giver: 'novak',
      intro: [
        ['novak', 'Now I need antibiotics. Go to the Pharmacy across the street.'],
        ['novak', 'The antibiotics are in the white cabinet, on the top shelf. Do not waste time with the grey cabinet. There are only painkillers in it, and they will not help Zoe.']
      ],
      obj: [
        { t: 'read', q: 'Where are the antibiotics?', options: ['In the white cabinet, on the top shelf', 'In the grey cabinet', 'In the white cabinet, on the bottom shelf', 'In the fridge'], a: 0, text: 'Understand where the antibiotics are.' },
        { t: 'find', b: 'pharmacy', c: 'White cabinet, top shelf', item: 'antibiotics', text: 'Find the antibiotics in the Pharmacy.' }
      ],
      end: [],
      reward: { xp: 25, coins: 15 } },

    { id: 'm21', ch: 4, title: 'Back to base', giver: 'novak',
      intro: [['novak', 'Excellent, these are the right ones. Take me to your friends, I will follow you.']],
      obj: [{ t: 'escort', npc: 'novak', x: 54.5, y: 52, r: 3.5, text: 'Bring Dr. Novak to the fire station.' }],
      end: [
        ['novak', 'Zoe will recover in a few days. She needs rest, water and the antibiotics.'],
        ['zoe', "I feel better already. I'm so grateful. Thank you both!"]
      ],
      reward: { xp: 25, coins: 25, take: { antibiotics: 1 } }, effect: { npc: { novak: 'base' } } },

    { id: 'm22', ch: 4, title: 'An infirmary', giver: 'novak',
      intro: [['novak', 'If you build an infirmary, I can treat everybody here. I need planks, cloth and one pack of painkillers.']],
      obj: [{ t: 'build', s: 'infirmary', text: 'Build the infirmary at the workbench.' }],
      end: [['novak', 'Perfect. Come and talk to me whenever you are injured. I will heal you for free.']],
      reward: { xp: 20, coins: 20 }, chapterEnd: true },

    // ===== Chapter 5: Rebuilding the City =====
    { id: 'm23', ch: 5, title: 'Call for help', giver: 'sam',
      intro: [
        ['sam', 'There is an old radio tower in North Park. If we repair it, we can contact the army outside the city.'],
        ['sam', 'Go through the Tower Road gate. It is at the north end of Hospital Drive.']
      ],
      obj: [
        { t: 'read', q: 'How do you get to North Park?', options: ['Through the Tower Road gate at the north end of Hospital Drive', 'Through the Oak Street gate', 'Across the pond in the Market Quarter', 'Along Maple Lane to the west'], a: 0, text: 'Understand how to get to North Park.' },
        { t: 'gate', g: 'G6', text: 'Open the Tower Road gate at the north end of Hospital Drive.' }
      ],
      end: [],
      reward: { xp: 20, coins: 15 } },

    { id: 'm24', ch: 5, title: 'Parts for the tower', giver: 'sam',
      intro: [
        ['sam', 'To repair the tower I need two cables and one antenna.', 'radio'],
        ['sam', 'You can find cables in the Electronics Shop on Main Street. The antenna should be in the Office Tower, in the storage room, on the top shelf.', 'radio']
      ],
      obj: [
        { t: 'find', b: 'office', c: 'Top shelf', item: 'antenna', text: 'Get the antenna from the Office Tower (storage room, top shelf).' },
        { t: 'collect', items: { cable: 2 }, text: 'Collect two cables.' },
        { t: 'use', o: 'tower', need: { cable: 2, antenna: 1 }, text: 'Repair the radio tower in North Park.' }
      ],
      end: [
        ['radio', 'This is Captain Reyes of the rescue team. We hear you loud and clear!'],
        ['radio', 'We will reach your area in seven days. Make your base as strong as possible until then. Good luck.']
      ],
      reward: { xp: 30, coins: 30 } },

    { id: 'm25', ch: 5, title: 'A real home', giver: 'zoe',
      intro: [
        ['zoe', "If we have to stay a week, we need food that doesn't come from cans. Let's build a garden. It's more sustainable."],
        ['sam', 'And I want a watchtower. From up there I can help you when they attack.']
      ],
      obj: [
        { t: 'build', s: 'garden', text: 'Build a garden at the workbench (you need a packet of seeds).' },
        { t: 'build', s: 'watchtower', text: 'Build a watchtower at the workbench.' }
      ],
      end: [['zoe', 'It finally feels like home.']],
      reward: { xp: 25, coins: 25 } },

    { id: 'm26', ch: 5, title: 'The last night', giver: 'maya',
      intro: [
        ['maya', 'The radio tower is making a lot of noise. Every zombie in the city is coming here tonight.'],
        ['maya', 'This is the last night before the rescue team arrives. Ring the bell when you are ready. Strong walls would help a lot.']
      ],
      obj: [{ t: 'defend', waves: [{ walker: 5, runner: 2 }, { walker: 5, runner: 3, brute: 1 }, { walker: 6, runner: 4, brute: 2 }], text: 'Ring the bell, then survive the last night.' }],
      end: [
        ['radio', 'This is Captain Reyes. We have landed. The city is safe from today.'],
        ['maya', 'We did it. All of us. Thank you for never giving up.'],
        ['narrator', 'The city is quiet again. This time it is a good kind of quiet. Last City is yours to rebuild.']
      ],
      reward: { xp: 60, coins: 60 }, chapterEnd: true, final: true }
  ];

  // Short lines NPCs say when you talk to them without a mission
  const CHATTER = {
    maya: ['Do you need anything? I have water, food and building materials.', 'Remember to eat something when your energy is low.', 'I used to work part-time in a café. Now I run a shop for zombie hunters.'],
    sam: ['If you find scrap metal, bring it. I can always use it.', 'A spiked bat is a reliable friend.', 'I miss my old garage. And my old salary.'],
    zoe: ['I started a diary. Writing helps me cope with all this.', 'When this is over, I want to take a gap year and travel.', 'The garden needs a lot of water. Climate change would be the least of our problems now!'],
    novak: ['Come to me when you are hurt. I can heal you.', 'Drink enough water. Stay hydrated.', 'Mental health is important too. Talk to the others.']
  };

  return { W, H, DISTRICTS, ROADS, SIGNS, GATES, FENCES, ITEMS, FISTS, LOOT, BUILDINGS, PROPS, BASE, STRUCTURES, RECIPES, SHOP, PICKUPS, CRATES, NPCS, CHAPTERS, MISSIONS, CHATTER };
})();
