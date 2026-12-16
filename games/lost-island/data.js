// Lost Island: story, island vocabulary and English challenges.
// Words from the app's word list (js/vocab.js) are used too, but only the ones that fit an island adventure (FIT_WORDS).

window.LI_DATA = (function () {
  // Island words: [id, English, German, definition, example sentence (contains the word)]
  const ISLAND_WORDS = [
    ['island', 'island', 'Insel', 'a piece of land with water all around it', 'We are stuck on a small island in the ocean.'],
    ['shore', 'shore', 'Ufer, Küste', 'the land along the edge of the sea', 'Kofi walks along the shore every morning.'],
    ['shell', 'shell', 'Muschel', 'the hard outer part of a sea animal', 'She found a golden shell in the sand.'],
    ['coconut', 'coconut', 'Kokosnuss', 'a big brown nut from a palm tree', 'Shake the palm tree and a coconut will fall.'],
    ['shelter', 'shelter', 'Unterschlupf', 'a place that protects you from rain and danger', 'We built a shelter from palm leaves.'],
    ['spring', 'spring', 'Quelle', 'a place where fresh water comes out of the ground', 'The spring gives us clean drinking water.'],
    ['torch', 'torch', 'Fackel', 'a stick that burns at one end and gives light', 'Without a torch the cave is completely dark.'],
    ['rope', 'rope', 'Seil', 'a thick string made of plant fibres', 'Tie the logs together with a rope.'],
    ['raft', 'raft', 'Floß', 'a flat boat made of logs tied together', 'Our raft is ready to sail.'],
    ['sail', 'sail', 'Segel', 'a big piece of cloth that catches the wind', 'The wind pushed the sail and the raft moved.'],
    ['wreck', 'wreck', 'Wrack', 'what is left of a crashed plane or ship', 'There are suitcases near the wreck.'],
    ['survivor', 'survivor', 'Überlebende/r', 'a person who is still alive after an accident', 'Rosa and you are the only survivors.'],
    ['bandage', 'bandage', 'Verband', 'a strip of cloth that you put around a wound', 'Rosa put a bandage on her leg.'],
    ['firewood', 'firewood', 'Brennholz', 'wood that you burn in a fire', 'We need more firewood before night.'],
    ['berries', 'berries', 'Beeren', 'small round fruits that grow on bushes', 'These red berries are sweet and safe to eat.'],
    ['vine', 'vine', 'Ranke, Liane', 'a long plant that climbs up trees', 'A thick vine hangs from the tree.'],
    ['cave', 'cave', 'Höhle', 'a large hole in a hill or under the ground', 'Leo wants to explore the cave.'],
    ['crystal', 'crystal', 'Kristall', 'a clear stone that shines in the light', 'A blue crystal glows on the cave wall.'],
    ['waterfall', 'waterfall', 'Wasserfall', 'a place where a river falls down from a high place', 'You can hear the waterfall from far away.'],
    ['bridge', 'bridge', 'Brücke', 'something you build over a river to cross it', 'The old bridge over the river is broken.'],
    ['temple', 'temple', 'Tempel', 'an old building where people prayed to their gods', 'The ancient temple is hidden behind the cave.'],
    ['statue', 'statue', 'Statue', 'a figure of a person or animal made of stone', 'A stone statue stands at the door.'],
    ['ancient', 'ancient', 'uralt, antik', 'very, very old', 'These ancient walls are two thousand years old.'],
    ['treasure', 'treasure', 'Schatz', 'gold, jewels or other valuable things', 'Pirates hid their treasure on the island.'],
    ['chest', 'chest', 'Truhe', 'a big strong box with a lid', 'The chest is locked with an old lock.'],
    ['compass', 'compass', 'Kompass', 'a tool that shows you where north is', 'Use the compass to find the way home.'],
    ['signal', 'signal', 'Signal, Zeichen', 'a sign that sends a message to someone far away', 'Ships will see our signal from the sea.'],
    ['rescue', 'rescue', 'retten; Rettung', 'to save someone from danger', 'A ship will come to rescue us.'],
    ['escape', 'escape', 'entkommen, fliehen', 'to get away from a place or danger', 'We have to escape from this island.'],
    ['tide', 'tide', 'Gezeiten, Flut', 'the regular rise and fall of the sea', 'At high tide the water covers the rocks.'],
    ['storm', 'storm', 'Sturm, Unwetter', 'very bad weather with strong wind and rain', 'The storm destroyed our plane.'],
    ['herb', 'herb', 'Heilkraut', 'a plant that is used for medicine or cooking', 'Dr. Mira knows every herb in the jungle.'],
    ['explorer', 'explorer', 'Entdecker/in', 'a person who travels to unknown places', 'Leo is a famous explorer.'],
    ['inscription', 'inscription', 'Inschrift', 'words cut into stone or metal', 'An old inscription is carved into the wall.'],
    ['lever', 'lever', 'Hebel', 'a handle that you pull or push to move something', 'Pull the lever to stop the traps.'],
    ['trap', 'trap', 'Falle', 'something hidden that catches or hurts you', 'Be careful, the floor is full of traps.'],
    ['guardian', 'guardian', 'Wächter/in', 'someone who protects something', 'The guardian protects the Sun Stone.'],
    ['flint', 'flint', 'Feuerstein', 'a hard grey stone that makes sparks', 'Hit the flint and you get a spark.'],
    ['thirsty', 'thirsty', 'durstig', 'needing something to drink', 'After the long walk we were very thirsty.'],
    ['exhausted', 'exhausted', 'erschöpft', 'extremely tired', 'I am exhausted after carrying all that wood.']
  ];

  // Words from the app's word list that make sense on the island (matched by the English word).
  const FIT_WORDS = ['delay', 'luggage', 'destination', 'explore', 'off the beaten track', 'souvenir', 'abroad', 'cancel',
    'departure', 'wildlife', 'endangered', 'drought', 'flood', 'waste', 'pollution', 'deforestation', 'injury', 'recover',
    'endurance', 'hydrated', 'symptom', 'nutrition', 'stressed', 'anxious', 'reliable', 'independent', 'grateful',
    'confident', 'cope with', 'apologise', 'argue', 'make up', 'embarrassed', 'annoyed', 'knowledge', 'skills', 'negotiate', 'budget'];

  // Translation puzzles: build the English sentence from word tiles. [German, English]
  const SENTENCES = [
    ['Wir müssen ein Feuer machen.', 'We have to make a fire.'],
    ['Die Tür öffnet sich langsam.', 'The door opens slowly.'],
    ['Der Schlüssel liegt unter dem Stein.', 'The key is under the stone.'],
    ['Ich habe einen alten Schatz gefunden.', 'I have found an old treasure.'],
    ['Wir brauchen frisches Wasser.', 'We need fresh water.'],
    ['Die Höhle ist sehr dunkel.', 'The cave is very dark.'],
    ['Ein Schiff wird uns retten.', 'A ship will rescue us.'],
    ['Folge dem Fluss nach Norden.', 'Follow the river to the north.'],
    ['Der Tempel ist tausend Jahre alt.', 'The temple is a thousand years old.'],
    ['Hinter dem Wasserfall ist ein Geheimnis.', 'There is a secret behind the waterfall.'],
    ['Vergiss deine Fackel nicht.', 'Do not forget your torch.'],
    ['Wir bauen morgen ein Floß.', 'We are building a raft tomorrow.'],
    ['Die Brücke ist kaputt.', 'The bridge is broken.'],
    ['Kannst du mir bitte helfen?', 'Can you help me, please?'],
    ['Die Wellen sind heute sehr hoch.', 'The waves are very high today.'],
    ['Niemand hat diese Truhe geöffnet.', 'Nobody has opened this chest.'],
    ['Ich bin seit drei Tagen hier.', 'I have been here for three days.'],
    ['Wenn es regnet, bleiben wir in der Höhle.', 'If it rains, we stay in the cave.']
  ];
  const DISTRACTORS = ['a', 'the', 'is', 'are', 'was', 'on', 'at', 'did', 'has', 'go', 'very', 'to', 'it', 'been'];

  // Grammar puzzles: [sentence with ___, options (first is right), explanation]
  const GRAMMAR = [
    ['We ___ on this island since Monday.', ['have been', 'are', 'were', 'be'], '"since" + a point in time goes with the present perfect: have been.'],
    ['If we find wood, we ___ a fire.', ['will make', 'would make', 'made', 'make to'], 'First conditional: if + present simple, will + verb.'],
    ['The key is hidden ___ the statue.', ['behind', 'between', 'during', 'since'], '"behind" = hinter. "between" needs two things.'],
    ['Rosa can\'t walk because she ___ her leg.', ['has hurt', 'hurting', 'have hurt', 'is hurt by'], 'She = third person: has + past participle (has hurt).'],
    ['There ___ some coconuts under the palm tree.', ['are', 'is', 'be', 'was'], '"coconuts" is plural, so we use "there are".'],
    ['I ___ the cave when I heard a strange noise.', ['was exploring', 'explored', 'am exploring', 'have explored'], 'Past continuous for a longer action that is interrupted: was exploring.'],
    ['This is the ___ temple I have ever seen.', ['oldest', 'older', 'most old', 'old'], 'Superlative of short adjectives: old - older - the oldest.'],
    ['You ___ drink sea water. It makes you sick.', ['mustn\'t', 'don\'t have to', 'needn\'t', 'can'], '"mustn\'t" = it is not allowed / dangerous (darf nicht).'],
    ['The bridge ___ by the storm last year.', ['was destroyed', 'destroyed', 'is destroying', 'has destroy'], 'Passive voice in the past: was + past participle.'],
    ['Kofi has lived here ___ twenty years.', ['for', 'since', 'ago', 'from'], '"for" + a period of time (for twenty years), "since" + a point in time.'],
    ['If I had a boat, I ___ leave the island.', ['would', 'will', 'can', 'did'], 'Second conditional: if + past simple, would + verb.'],
    ['The torch is ___ than the moonlight.', ['brighter', 'more bright', 'brightest', 'bright'], 'Comparative of short adjectives: bright - brighter.'],
    ['Look! The waves ___ higher and higher.', ['are getting', 'get', 'got', 'have get'], 'Present continuous for something happening right now.'],
    ['Leo, ___ notebook I found, is an explorer.', ['whose', 'who', 'which', 'that'], '"whose" shows possession (dessen).'],
    ['We ___ the temple yet.', ['haven\'t found', 'didn\'t find', 'don\'t find', 'not found'], '"yet" in negative sentences goes with the present perfect.'],
    ['Dr. Mira asked me ___ her the herbs.', ['to bring', 'bring', 'bringing', 'that I bring'], 'ask somebody + to + verb.'],
    ['The darts stop ___ you pull the lever.', ['as soon as', 'unless', 'although', 'despite'], '"as soon as" = sobald.'],
    ['I\'m not used to ___ in a jungle.', ['sleeping', 'sleep', 'slept', 'to sleep'], '"be used to" + -ing form.']
  ];

  // Reading texts with questions: question, options (first is right)
  const READINGS = {
    notebook: {
      title: 'Leo\'s notebook',
      text: 'Day 12. I finally crossed the jungle. The old bridge over the river is broken, so I built a raft from branches. ' +
        'North of the river there is a rocky hill with a big cave. The locals say an ancient temple is hidden behind it. ' +
        'Inside the cave there are writings on the walls. I think they explain where the golden key of the temple is. ' +
        'I must not forget my torch. Without light, the cave is dangerous.',
      qs: [
        ['How did Leo cross the river?', ['He built a raft from branches.', 'He walked over the bridge.', 'He swam across.', 'He used a rope.']],
        ['Where is the temple?', ['Behind the cave.', 'In the middle of the jungle.', 'Next to the beach.', 'On the river.']],
        ['What does Leo think the wall writings explain?', ['Where the golden key is.', 'How to build a raft.', 'Where to find water.', 'Who built the bridge.']]
      ]
    },
    final: {
      title: 'Message from the ship',
      text: 'This is the cargo ship "Northern Star". We can see your signal fire. The sea is too shallow for our ship near the island, ' +
        'so we cannot come closer than two kilometres. Please sail your raft to the south-east, where the water is deep. ' +
        'Leave the island before sunset, because a storm is coming tonight. We have a doctor on board for injured passengers.',
      qs: [
        ['Why can\'t the ship come closer to the island?', ['The water is not deep enough.', 'There is a storm.', 'The captain is afraid.', 'The ship is broken.']],
        ['In which direction should the raft sail?', ['To the south-east.', 'To the north.', 'To the west.', 'Back to the beach.']],
        ['Why do they have to leave before sunset?', ['A storm is coming.', 'The ship will leave without them.', 'It is too dark to see the signal.', 'The doctor goes to bed.']]
      ]
    }
  };

  // Temple plate puzzles: clue text and the right statue (sun, moon, star)
  const PLATE_CLUES = [
    ['The guardian sleeps under the moon, but the door only opens for the sun. Stand on the plate in front of the sun statue.', 'sun'],
    ['Do not trust the sun or the moon. Only the brightest light of the night sky shows the way: the star.', 'star'],
    ['The sun burns and the stars are far away. The statue that is neither hot nor far away will open the door.', 'moon'],
    ['Walk past the statue of the night, and past the statue of the day. The last statue, of the small light, is the right one.', 'star']
  ];

  // Wall inscriptions in the cave: sentence completion. [sentence, options (first right), explanation]
  const INSCRIPTIONS = [
    ['Those who enter this cave ___ bring light.', ['must', 'mustn\'t', 'needn\'t', 'won\'t'], '"must" = it is necessary.'],
    ['The key was hidden here a thousand years ___.', ['ago', 'since', 'for', 'before of'], '"ago" comes after a period of time in the past.'],
    ['Only a brave explorer ___ finds the key will see the temple.', ['who', 'which', 'whose', 'what'], '"who" for people in relative clauses.'],
    ['The lake is quiet, but the crystals ___ in the dark.', ['shine', 'shines', 'shining', 'shone to'], '"the crystals" is plural: they shine.'],
    ['Many explorers have tried, but nobody ___ succeeded.', ['has', 'have', 'had been', 'is'], '"nobody" is singular: nobody has.']
  ];

  const ITEMS = {
    wood: { name: 'Wood', plural: 'pieces of wood', desc: 'Sticks and logs for building and fires.' },
    stone: { name: 'Stone', plural: 'stones', desc: 'Hard stones for tools.' },
    coconut: { name: 'Coconut', plural: 'coconuts', desc: 'Food and drink in one. Restores 20 energy.', food: 20 },
    berries: { name: 'Berries', plural: 'handfuls of berries', desc: 'Sweet red berries. Restores 12 energy.', food: 12 },
    water: { name: 'Water', plural: 'bottles of water', desc: 'Fresh water from the spring. Restores 25 energy.', food: 25 },
    fiber: { name: 'Plant fibre', plural: 'plant fibres', desc: 'Long leaves. You can make rope from them.' },
    cloth: { name: 'Cloth', plural: 'pieces of cloth', desc: 'Pieces of cloth from the suitcases.' },
    flint: { name: 'Flint', plural: 'pieces of flint', desc: 'A hard stone that makes sparks.' },
    herb: { name: 'Moon leaf', plural: 'moon leaves', desc: 'A rare herb from the deep jungle.' },
    rope: { name: 'Rope', plural: 'ropes', desc: 'Strong rope made from plant fibre.' },
    bandage: { name: 'Bandage', plural: 'bandages', desc: 'Heals 40 health.', heal: 40 },
    salad: { name: 'Fruit salad', plural: 'fruit salads', desc: 'Coconut with berries. Restores 50 energy.', food: 50 },
    kit: { name: 'First-aid kit', plural: 'first-aid kits', desc: 'Rosa needs this for her leg.', key: true },
    bottle: { name: 'Empty bottle', plural: 'bottles', desc: 'Fill it at a spring.', key: true },
    axe: { name: 'Stone axe', plural: 'axes', desc: 'Chops trees and cuts through wood.', key: true },
    pickaxe: { name: 'Pickaxe', plural: 'pickaxes', desc: 'Breaks rocks.', key: true },
    torch: { name: 'Torch', plural: 'torches', desc: 'Gives light in dark places.', key: true },
    ropeBridge: { name: 'Rope bridge', plural: 'rope bridges', desc: 'Use it to repair a broken bridge.', key: true },
    notebook: { name: 'Leo\'s notebook', plural: 'notebooks', desc: 'Notes from Leo, the explorer.', key: true },
    goldenKey: { name: 'Golden key', plural: 'golden keys', desc: 'An ancient key with a sun on it.', key: true },
    sunStone: { name: 'Sun Stone', plural: 'Sun Stones', desc: 'A glowing stone. It always points to the nearest ship route.', key: true },
    sail: { name: 'Sail', plural: 'sails', desc: 'A sail for a raft.' },
    raft: { name: 'Raft', plural: 'rafts', desc: 'Your way home.', key: true },
    campfire: { name: 'Campfire', plural: 'campfires', desc: 'Keeps you warm at night.', key: true }
  };

  // chapter: the chapter in which the recipe appears
  const RECIPES = [
    { id: 'campfire', chapter: 0, needs: { wood: 5, stone: 3 }, desc: 'A ring of stones with wood in the middle. Built at the camp.' },
    { id: 'rope', chapter: 1, needs: { fiber: 3 }, desc: 'Twist plant fibres into a strong rope.' },
    { id: 'axe', chapter: 1, needs: { wood: 2, stone: 2, fiber: 2 }, desc: 'A sharp stone tied to a stick. Chops trees.' },
    { id: 'salad', chapter: 1, needs: { coconut: 1, berries: 2 }, desc: 'A tasty meal. Restores a lot of energy.' },
    { id: 'bandage', chapter: 2, needs: { cloth: 1, herb: 1 }, desc: 'Cloth with a healing herb. Heals 40 health.' },
    { id: 'ropeBridge', chapter: 2, needs: { wood: 6, rope: 3 }, desc: 'Planks and ropes to repair a broken bridge.' },
    { id: 'pickaxe', chapter: 3, needs: { wood: 3, stone: 3, rope: 1 }, desc: 'A heavy tool that breaks rocks.' },
    { id: 'torch', chapter: 3, needs: { wood: 1, cloth: 1, flint: 1 }, desc: 'A stick with cloth on top. Lights dark places.' },
    { id: 'sail', chapter: 5, needs: { cloth: 3, rope: 1 }, desc: 'Cloth sewn together to catch the wind.' },
    { id: 'raft', chapter: 5, needs: { wood: 12, rope: 4, sail: 1 }, desc: 'Logs tied together with a sail. Built at the shore.' }
  ];

  // Story. Step types: talk (npc), deliver (npc + items), collect (items), craft (item), find (flag), unlock (gate), reach (area), signs (count)
  const CHAPTERS = [
    { title: 'The Crash', intro: 'A storm. A loud noise. Then silence. You wake up on a beach next to the wreck of your plane.', steps: [
      { type: 'talk', npc: 'rosa', goal: 'Talk to Rosa, the pilot. She is sitting next to the plane.',
        lines: ['You\'re awake! Thank goodness. I\'m Rosa, the pilot.', 'Our plane crashed on this island during the storm. I hurt my leg, so I can\'t walk far.',
          'There was a first-aid kit on board. I think it fell out under the broken wing, west of the plane. Can you find it?'] },
      { type: 'find', flag: 'kit', goal: 'Find the first-aid kit. Rosa thinks it is under the broken wing, west of the plane.' },
      { type: 'deliver', npc: 'rosa', items: { kit: 1 }, goal: 'Bring the first-aid kit back to Rosa.',
        lines: ['You found it! Thank you so much. That feels much better already.', 'The sun will go down soon, and it gets cold at night. We need a fire.',
          'Please collect five pieces of wood and three stones. There are sticks and stones all over the beach.'] },
      { type: 'collect', items: { wood: 5, stone: 3 }, goal: 'Collect five pieces of wood and three stones.' },
      { type: 'craft', item: 'campfire', goal: 'Open the crafting menu (hammer button) and build a campfire.' },
      { type: 'talk', npc: 'rosa', goal: 'Tell Rosa that the fire is burning.',
        lines: ['Well done! Now we are warm and safe for the night.', 'Tomorrow we have to find food and fresh water.',
          'Look, there is smoke in the east of the beach. Maybe somebody lives on this island!'] }
    ] },
    { title: 'Surviving the Beach', intro: 'A new day. Somewhere in the east, a thin line of smoke rises into the sky.', steps: [
      { type: 'talk', npc: 'kofi', goal: 'Somebody lives in the east of the beach. Find the hut and say hello.',
        lines: ['Well, well. Visitors! I\'m Kofi. My boat sank here twenty years ago.', 'I can help you, but first I need something to eat. My legs are too old to climb palm trees.',
          'Bring me three coconuts and two handfuls of berries. Shake the palm trees for coconuts.'] },
      { type: 'deliver', npc: 'kofi', items: { coconut: 3, berries: 2 }, goal: 'Bring Kofi three coconuts and two handfuls of berries.',
        lines: ['Delicious, thank you! Now listen: you need fresh water. Sea water will make you sick.',
          'There is a spring between the two tall rocks at the eastern end of the beach. Take this empty bottle and fill it there.'], give: { bottle: 1 } },
      { type: 'collect', items: { water: 2 }, goal: 'Fill your bottle at the spring between the two tall rocks in the east. Get water twice.' },
      { type: 'talk', npc: 'kofi', goal: 'Go back to Kofi.',
        lines: ['Good. Now you can survive here.', 'But if you want to leave this island, you must go into the jungle. A huge fallen tree blocks the path north of your camp.',
          'You need a stone axe. Collect plant fibre from the bushes with long leaves, then craft the axe.'] },
      { type: 'craft', item: 'axe', goal: 'Craft a stone axe. You need wood, stones and plant fibre.' },
      { type: 'unlock', gate: 'fallenTree', goal: 'Use your axe on the fallen tree that blocks the path north of the camp.' }
    ] },
    { title: 'Exploring the Jungle', intro: 'The jungle is loud with birds and insects. Somewhere in the east you see a small tent.', steps: [
      { type: 'talk', npc: 'mira', goal: 'Explore the jungle and look for a tent in the eastern part.',
        lines: ['Oh! Another human! I\'m Dr. Mira, I study plants. I\'ve been here for three weeks.',
          'I\'m looking for a rare herb, the moon leaf. It only grows in the shade of very big trees.', 'Bring me three moon leaves, and I\'ll tell you how to get off this island.'] },
      { type: 'deliver', npc: 'mira', items: { herb: 3 }, goal: 'Find three moon leaves. They grow in the shade of very big trees. Bring them to Dr. Mira.',
        lines: ['Perfect! These leaves can heal almost anything.', 'An explorer called Leo went north last week to visit an old cave. He knows the way to the ancient temple.',
          'Leo lost his notebook. He told me he hid it in a hollow tree, west of the broken bridge. Read it before you go.'] },
      { type: 'find', flag: 'notebook', goal: 'Find Leo\'s notebook. It is in a hollow tree west of the broken bridge.' },
      { type: 'craft', item: 'ropeBridge', goal: 'The bridge over the river is broken. Make three ropes and craft a rope bridge.' },
      { type: 'unlock', gate: 'bridge', goal: 'Repair the broken bridge over the river with your rope bridge.' }
    ] },
    { title: 'The Mysterious Cave', intro: 'North of the river, grey rocks rise into the sky. A cold wind comes out of a dark cave.', steps: [
      { type: 'talk', npc: 'leo', goal: 'Cross the river and find Leo, the explorer.',
        lines: ['Hey! You found my notebook! Thanks a lot.', 'I came here to explore the cave, but rocks fell down and now the entrance is blocked.',
          'If you had a pickaxe, you could break the rocks. You\'ll need wood, stones and a rope.'] },
      { type: 'craft', item: 'pickaxe', goal: 'Craft a pickaxe. You need wood, stones and a rope.' },
      { type: 'unlock', gate: 'boulders', goal: 'Break the rocks at the cave entrance with your pickaxe.' },
      { type: 'talk', npc: 'leo', goal: 'Talk to Leo again.',
        lines: ['Amazing! But it\'s pitch black in there.', 'Make a torch: wood, cloth and a piece of flint. Flint lies near the dark grey rocks up here.',
          'Inside, look for the glowing writings on the walls. Each one tells you a little more about the golden key.'] },
      { type: 'craft', item: 'torch', goal: 'Craft a torch. You need wood, cloth and flint. Flint lies near the dark grey rocks in the highlands.' },
      { type: 'signs', count: 3, goal: 'Enter the cave and read the three glowing inscriptions on the walls.' },
      { type: 'find', flag: 'goldenKey', goal: 'Find the golden key. It rests beside the underground lake, below the tallest crystal.' },
      { type: 'reach', area: 'courtyard', goal: 'Follow the tunnel in the east of the cave to find the way out.' }
    ] },
    { title: 'The Ancient Temple', intro: 'Sunlight, at last. In front of you stands a huge temple, covered in vines.', steps: [
      { type: 'unlock', gate: 'templeDoor', goal: 'Open the temple door with the golden key.' },
      { type: 'unlock', gate: 'traps', goal: 'Careful, darts! Find the lever inside the temple and switch off the traps.' },
      { type: 'unlock', gate: 'innerDoor', goal: 'Read the stone tablet near the entrance and stand on the right plate.' },
      { type: 'guardian', npc: 'guardian', goal: 'Speak to the temple guardian and win the Sun Stone.' }
    ] },
    { title: 'Escape from the Island', intro: 'The Sun Stone glows in your hand. For the first time, you feel that you can go home.', steps: [
      { type: 'talk', npc: 'rosa', goal: 'Go back to Rosa at the camp on the beach.',
        lines: ['You found the Sun Stone! Kofi says old sailors used it as a compass.', 'It always points to the nearest ship route. Now we can escape!',
          'We need a raft with a sail. You\'ll need a lot of wood, so chop some trees with your axe.'] },
      { type: 'craft', item: 'raft', goal: 'Build a raft. You need a sail, four ropes and twelve pieces of wood.' },
      { type: 'unlock', gate: 'signalFire', goal: 'Light the signal fire on the hill in the west of the beach, so that ships can see us. You need wood and flint.' },
      { type: 'final', npc: 'rosa', goal: 'A ship! Run back to Rosa at the camp.' }
    ] }
  ];

  const NPCS = {
    rosa: { name: 'Rosa', role: 'Pilot', idle: ['My leg still hurts, but I\'ll be fine.', 'I wonder if anyone is looking for us.', 'Keep the fire burning, please.'] },
    kofi: { name: 'Kofi', role: 'Old sailor', idle: ['The tide is low today. Good for finding shells.', 'Twenty years... and I still love this island.', 'Never drink sea water, my friend.'] },
    mira: { name: 'Dr. Mira', role: 'Plant scientist', idle: ['Did you know that some plants here can cure a headache?', 'Be careful in the jungle after dark.', 'This island is full of endangered wildlife.'] },
    leo: { name: 'Leo', role: 'Explorer', idle: ['I always wanted to explore an ancient temple.', 'Do not get lost in the cave!', 'Adventure is out there, my friend.'] },
    guardian: { name: 'Guardian', role: 'Temple spirit', idle: ['The Sun Stone is yours now. Use it well.'] }
  };

  return { ISLAND_WORDS, FIT_WORDS, SENTENCES, DISTRACTORS, GRAMMAR, READINGS, PLATE_CLUES, INSCRIPTIONS, ITEMS, RECIPES, CHAPTERS, NPCS };
})();
