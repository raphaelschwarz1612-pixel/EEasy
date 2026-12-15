// Mystery Files: the five cases.
// Each case has places with objects to inspect, people to interview, evidence, and contradictions.
// Locks on objects: 'vocab' (a word from the player's EEasy word list, chosen by the game),
// 'grammar' and 'complete' (written for the story: 4 options, `answer` is the index of the right one).
// A question with `needs` only appears after that evidence was found.
// A question with `ask` must be asked in correct English first (grammar).
// `links` are the contradictions: any item from `a` compared with any item from `b`.
// Items are evidence ids or question ids (a question id stands for that person's statement).
// `key: true` links must be found before the player can name the culprit.

window.MF_CASES = [
  {
    id: 'diamond',
    title: 'The Missing Diamond',
    place: 'Hotel Bellview',
    tagline: 'A famous diamond disappears from a hotel safe on a busy Friday night.',
    words: ['accommodation', 'reservation', 'luggage', 'departure', 'delay', 'cancel', 'overbooked', 'budget', 'souvenir', 'customs', 'destination'],
    briefing: [
      'Mrs Ada Fairfax, a rich traveller, is staying at Hotel Bellview, the most expensive accommodation in town. She travels with the "Star of Linz", a diamond necklace worth two million euros.',
      'On Friday evening she went down to dinner at eight o\'clock. When she came back at ten, the safe in Room 312 was open and the diamond was gone.',
      'The hotel was overbooked that night and full of guests. Find out who opened the safe.'
    ],
    people: [
      { id: 'ada', name: 'Ada Fairfax', role: 'Owner of the diamond', type: 'witness', color: '#AF52DE',
        bio: 'A businesswoman from London. She is angry, but she remembers every detail.',
        qs: [
          { id: 'ada1', q: 'What happened on Friday evening?', a: 'I went down to dinner at eight o\'clock. When I came back at ten, the safe was open and my diamond was gone.' },
          { id: 'ada2', q: 'Who knew that the diamond was in your room?', a: 'Only the receptionist, Mr Baker. I wanted to leave it in the hotel safe downstairs, but he said the safe in my room was better.' },
          { id: 'ada3', q: 'Was the safe broken?', a: 'No, it wasn\'t broken at all. Somebody opened it. Only I know the code, but the hotel has a master card that opens every door and every safe.' }
        ] },
      { id: 'tom', name: 'Tom Baker', role: 'Receptionist', type: 'suspect', color: '#007AFF',
        bio: 'Works the evening shift at the reception desk. He looks tired and nervous.',
        qs: [
          { id: 'tom1', q: 'Where were you between eight and ten o\'clock?', a: 'I was at the reception desk the whole evening. I didn\'t leave it for a single minute.',
            ask: { text: 'Ask the question correctly:', options: ['Where were you between eight and ten?', 'Where was you between eight and ten?', 'Where you were between eight and ten?', 'Where did you were between eight and ten?'], answer: 0, explain: 'With "you" we use "were": Where were you ...?' } },
          { id: 'tom2', q: 'Who can use the master card?', a: 'Only the reception. The master card never leaves the desk. I keep it in the drawer.' },
          { id: 'tom3', q: 'Why did you buy a train ticket to Zurich?', a: 'Zurich? I... I am visiting my sister. It\'s a family thing. I booked it weeks ago.', needs: 'ticket' }
        ] },
      { id: 'lisa', name: 'Lisa Grant', role: 'Hotel guest, Room 310', type: 'suspect', color: '#FF2D55',
        bio: 'Stays next door to Mrs Fairfax. She travels on a tight budget, but she wears expensive clothes.',
        qs: [
          { id: 'lisa1', q: 'Where were you yesterday evening?', a: 'I was at the restaurant yesterday evening. I had dinner there from eight until ten.' },
          { id: 'lisa2', q: 'Did you know about the diamond?', a: 'Everybody knew! She showed it to half the hotel at breakfast.' },
          { id: 'lisa3', q: 'Why was there a cinema ticket in your coat?', a: 'Fine, I was at the cinema. I met an old friend there and I didn\'t want my husband to know. I came back at eleven.', needs: 'cinema' }
        ] },
      { id: 'mark', name: 'Mark Doyle', role: 'Porter', type: 'suspect', color: '#FF9500',
        bio: 'Carries the guests\' luggage. He knows every corner of the hotel.',
        qs: [
          { id: 'mark1', q: 'What did you do on Friday evening?', a: 'A bus with twenty guests arrived at nine. There was a long delay at the airport, so everybody was tired. I carried their luggage in.' },
          { id: 'mark2', q: 'Did you see the reception desk?', a: 'Yes. At about a quarter past nine the reception desk was empty. I waited ten minutes for the room keys, but nobody came.' },
          { id: 'mark3', q: 'Did you go upstairs?', a: 'Only with the guests, to the second floor. Room 312 is on the third floor. The guests were with me the whole time.' }
        ] },
      { id: 'rosa', name: 'Rosa Diaz', role: 'Waitress', type: 'witness', color: '#34C759',
        bio: 'Works in the hotel restaurant. She remembers every table.',
        qs: [
          { id: 'rosa1', q: 'Did you see Mrs Grant last night?', a: 'No. She had a reservation for eight, but she cancelled it at half past seven. Her table was empty all evening.' },
          { id: 'rosa2', q: 'Who was in the restaurant from eight to ten?', a: 'Mrs Fairfax ate alone by the window. She stayed until ten. The receptionist brought her a message at about nine.' }
        ] }
    ],
    places: [
      { id: 'room', name: 'Room 312', art: 'room', text: 'A large suite on the third floor. The safe is in the wardrobe.',
        objects: [
          { id: 'safe', name: 'Safe', icon: 'safe', text: 'The door of the safe is open. There are no scratches and no marks. Somebody opened it with the code or with a card.', gives: 'safe' },
          { id: 'window', name: 'Window', icon: 'window', text: 'The window is locked from the inside. It is a long way down to the street. Nobody came in this way.', gives: 'window' },
          { id: 'tray', name: 'Room service tray', icon: 'cup', text: 'A tray with an empty cup. The note on it says "Delivered 7:45 pm". Before dinner, so not important.' }
        ] },
      { id: 'reception', name: 'Reception', art: 'desk', text: 'The front desk. A computer controls all the electronic door locks.',
        objects: [
          { id: 'pc', name: 'Door lock computer', icon: 'computer', text: 'The computer is protected. It asks a security question before it shows the door log.', lock: { type: 'vocab', frame: 'Security question: answer it to open the door log.' }, gives: 'doorlog' },
          { id: 'book', name: 'Restaurant bookings', icon: 'book', text: 'The list of table reservations for Friday night. Some lines are smudged.',
            lock: { type: 'complete', prompt: 'Restaurant list, Friday: "Table 6, 8 pm, Mrs L. Grant. Reservation ___ by the guest at 7:30 pm."', options: ['cancelled', 'confirmed', 'paid', 'delayed'], answer: 0, explain: 'Rosa said the table stayed empty, so the guest cancelled it.' }, gives: 'booking' },
          { id: 'drawer', name: 'Desk drawer', icon: 'drawer', text: 'The drawer where the master card is kept. It is unlocked and the card is here now.', gives: 'drawer' }
        ] },
      { id: 'lobby', name: 'Lobby and staff room', art: 'hall', text: 'The busy lobby with a coat stand. Behind it, a small room for the staff.',
        objects: [
          { id: 'coat', name: 'Red coat on the coat stand', icon: 'bag', text: 'A red coat with the room number 310 on the hanger. Something is in the pocket.', lock: { type: 'vocab', frame: 'The paper in the pocket is folded. Answer the word question to read it.' }, gives: 'cinema' },
          { id: 'locker', name: 'Tom Baker\'s locker', icon: 'box', text: 'A staff locker. Inside are a jacket and a printed train ticket with some words missing.',
            lock: { type: 'grammar', prompt: 'On the ticket: "Your train to Zurich ___ at 6:05 am tomorrow."', options: ['leaves', 'leave', 'leaving', 'is leave'], answer: 0, explain: 'Timetables use the present simple: the train leaves.' }, gives: 'ticket' }
        ] }
    ],
    evidence: {
      safe: { title: 'Open safe', text: 'The safe in Room 312 was opened without force: with the code or with a card.' },
      window: { title: 'Locked window', text: 'The window in Room 312 was locked from the inside. The thief used the door.' },
      doorlog: { title: 'Door log', text: 'Room 312, Friday: door and safe opened at 9:14 pm with the MASTER CARD from reception.' },
      booking: { title: 'Restaurant booking', text: 'Mrs Grant\'s table for 8 pm was cancelled by the guest at 7:30 pm.' },
      drawer: { title: 'Master card drawer', text: 'The master card is kept in an unlocked drawer at the reception desk.' },
      cinema: { title: 'Cinema ticket', text: 'Odeon Cinema, Friday, 8:15 pm, film ends 10:40 pm. Found in the coat from Room 310 (Lisa Grant).' },
      ticket: { title: 'Train ticket', text: 'Linz to Zurich, Saturday, departure 6:05 am. Bought online on Friday at 9:40 pm. Found in Tom Baker\'s locker.' }
    },
    links: [
      { a: ['tom1'], b: ['mark2'], key: true, text: 'Tom says he never left the desk, but Mark saw the desk empty at about 9:15 pm.' },
      { a: ['tom2'], b: ['doorlog'], key: true, text: 'Tom says the master card never leaves the desk, but the card opened Room 312 at 9:14 pm, upstairs.' },
      { a: ['tom3'], b: ['ticket'], key: false, text: 'Tom says he booked the ticket weeks ago, but it was bought on Friday at 9:40 pm, just after the theft.' },
      { a: ['lisa1'], b: ['rosa1', 'booking', 'cinema'], key: false, text: 'Lisa says she had dinner at the restaurant, but she cancelled her table and was at the cinema. She lied, but a lie alone does not make her the thief.' }
    ],
    culprit: 'tom',
    innocent: {
      lisa: 'Lisa lied about the restaurant, but her cinema ticket shows the film ended at 10:40 pm on the other side of town. She could not open the safe at 9:14 pm.',
      mark: 'Mark was with twenty tired guests and their luggage the whole time. Room 312 is on the third floor, and he was never there.'
    },
    why: { q: 'Only one of these sentences is true and proves it. Which one?', options: [
      'The master card from reception opened Room 312 at 9:14 pm, and Mark saw Tom\'s desk empty at about 9:15 pm.',
      'The waitress saw Tom go up to Room 312 at nine o\'clock.',
      'Tom\'s fingerprints were found on the open safe.'
    ], answer: 0 },
    ending: 'Tom Baker took the master card at 9:10 pm, while Mrs Fairfax was at dinner. He opened the safe, hid the diamond in his locker and bought a ticket to Zurich. The police found the "Star of Linz" in his bag at the station at 5:50 am, fifteen minutes before departure.'
  },

  {
    id: 'museum',
    title: 'The Museum Mystery',
    place: 'City Museum of History',
    tagline: 'A golden mask is still in its glass case. But is it the real one?',
    words: ['lecture', 'colleague', 'internship', 'deadline', 'essay', 'knowledge', 'overtime', 'workload', 'salary', 'qualification', 'degree'],
    briefing: [
      'On Monday morning, Dr Helen Park, the head of the museum, opened the Egypt room. The famous golden mask of a young king was in its glass case, as always.',
      'But something was wrong. The mask was too light and the gold looked strange. It is a fake. Somebody replaced the real mask between Sunday evening and Monday morning.',
      'The museum was closed on Sunday night. Only a few people had a reason to be inside.'
    ],
    people: [
      { id: 'helen', name: 'Dr Helen Park', role: 'Head of the museum', type: 'witness', color: '#5856D6',
        bio: 'She has worked at the museum for twenty years and knows every object in it.',
        qs: [
          { id: 'helen1', q: 'How did you notice the fake?', a: 'When I opened the Egypt room this morning, the mask looked wrong. It was too light, and the gold was too bright. It\'s a copy.' },
          { id: 'helen2', q: 'Who was interested in the mask?', a: 'Professor Lane. Last week he asked me to let him study the mask alone, at night. I said no, of course.' },
          { id: 'helen3', q: 'Who has a key to the glass case?', a: 'The guard has one in his office. Anybody in the building could take it if the office was open.' }
        ] },
      { id: 'oliver', name: 'Oliver Hunt', role: 'Night guard', type: 'suspect', color: '#8E5A2B',
        bio: 'Has been the night guard for six years. He does a lot of overtime and is always tired.',
        qs: [
          { id: 'oliver1', q: 'What happened during your shift?', a: 'Nothing. I did my rounds every hour. Nobody came into the building after eight o\'clock.' },
          { id: 'oliver2', q: 'Why is the professor\'s name in your logbook?', a: 'Oh. Yes, the professor came back. I forgot. He said he had left his notes in the lecture hall. I let him in and went back to my coffee.', needs: 'logbook' }
        ] },
      { id: 'nina', name: 'Nina Clarke', role: 'Intern', type: 'suspect', color: '#30B0C7',
        bio: 'A history student doing an internship at the museum. She has a heavy workload at university.',
        qs: [
          { id: 'nina1', q: 'Where were you on Sunday night?', a: 'I left the museum at six and went home. I worked on my essay all night because the deadline was Monday morning.' },
          { id: 'nina2', q: 'Did anybody ask you about the museum?', a: 'Professor Lane asked me lots of questions about the alarm and the cameras last week. I thought he was just curious.' }
        ] },
      { id: 'victor', name: 'Prof. Victor Lane', role: 'Visiting expert', type: 'suspect', color: '#FF3B30',
        bio: 'A famous expert on ancient Egypt. He gave a lecture at the museum on Sunday afternoon.',
        qs: [
          { id: 'victor1', q: 'What did you do after your lecture?', a: 'After my lecture on Sunday I went straight back to my hotel. I did not come back to the museum.',
            ask: { text: 'Ask the question correctly:', options: ['What did you do after your lecture?', 'What you did after your lecture?', 'What did you after your lecture?', 'What did you did after your lecture?'], answer: 0, explain: 'In past simple questions: did + subject + base form (did you do).' } },
          { id: 'victor2', q: 'Why did you buy plaster and gold paint?', a: 'Plaster? I... I use it in my classes. Students like to make copies of old objects. It\'s good for their knowledge.', needs: 'receipt' }
        ] },
      { id: 'jake', name: 'Jake Morris', role: 'Cleaner', type: 'witness', color: '#34C759',
        bio: 'Cleans the museum on Sunday evenings. He finishes at midnight.',
        qs: [
          { id: 'jake1', q: 'Did you see anybody on Sunday night?', a: 'Yes. At about ten to twelve I saw Professor Lane. He was walking to the Egypt room with a big box.' },
          { id: 'jake2', q: 'Was the intern here?', a: 'Nina? No. Her desk was empty all evening. Her computer was off.' }
        ] }
    ],
    places: [
      { id: 'egypt', name: 'Egypt room', art: 'hall', text: 'A dark room with stone statues. The mask is in a glass case in the middle.',
        objects: [
          { id: 'mask', name: 'Golden mask', icon: 'mask', text: 'You lift the mask carefully. It is made of plaster painted gold. The paint is still a little soft.', gives: 'fake' },
          { id: 'case', name: 'Glass case', icon: 'box', text: 'The glass is not broken. The lock was opened with a key.', gives: 'glass' },
          { id: 'cam', name: 'Camera control panel', icon: 'camera', text: 'A small panel on the wall controls the camera in this room. It shows a history of all changes.', lock: { type: 'vocab', frame: 'The panel asks a security question.' }, gives: 'camera' }
        ] },
      { id: 'office', name: 'Guard office', art: 'desk', text: 'A small office with screens, a kettle and a logbook.',
        objects: [
          { id: 'log', name: 'Visitor logbook', icon: 'book', text: 'Every visitor after closing time must sign the logbook. Sunday\'s page is hard to read.',
            lock: { type: 'grammar', prompt: 'Logbook, Sunday 11:50 pm: "Prof. V. Lane ___ back for his lecture notes."', options: ['came', 'come', 'comes', 'coming'], answer: 0, explain: 'Something finished in the past: past simple, came.' }, gives: 'logbook' },
          { id: 'keys', name: 'Key box', icon: 'key', text: 'The box with the key to the glass case is open. The key is back on its hook.' }
        ] },
      { id: 'hall', name: 'Lecture hall', art: 'library', text: 'Rows of seats and a big screen. A leather bag is under the front desk.',
        objects: [
          { id: 'bag', name: 'Leather bag', icon: 'bag', text: 'A bag with the initials V. L. Inside is a crumpled shop receipt with some words missing.',
            lock: { type: 'complete', prompt: 'Art shop receipt, Saturday: "5 kg plaster, 1 bottle of gold ___. Paid by V. Lane."', options: ['paint', 'paper', 'cheese', 'water'], answer: 0, explain: 'The fake mask is plaster painted gold, so he bought gold paint.' }, gives: 'receipt' },
          { id: 'desk2', name: 'Intern\'s laptop', icon: 'computer', text: 'Nina\'s museum laptop. It can show her online essay with the history of changes.', lock: { type: 'vocab', frame: 'The laptop is locked with a word question.' }, gives: 'essay' }
        ] }
    ],
    evidence: {
      fake: { title: 'Fake mask', text: 'The mask in the case is plaster painted gold. The paint is still soft: it was made in the last few days.' },
      glass: { title: 'Glass case', text: 'The glass case was opened with a key, not broken.' },
      camera: { title: 'Camera history', text: 'The camera in the Egypt room was switched off at 11:55 pm and on again at 12:30 am, from the panel inside the room.' },
      logbook: { title: 'Logbook', text: 'Sunday, 11:50 pm: Prof. V. Lane came back "for his lecture notes". Signed in by O. Hunt.' },
      receipt: { title: 'Shop receipt', text: 'Saturday: 5 kg plaster and 1 bottle of gold paint, paid by V. Lane.' },
      essay: { title: 'Essay history', text: 'Nina\'s online essay was changed every few minutes from 8 pm to 2 am, from her home internet.' }
    },
    links: [
      { a: ['victor1'], b: ['logbook', 'jake1'], key: true, text: 'Professor Lane says he did not come back, but the logbook and the cleaner put him in the museum at 11:50 pm.' },
      { a: ['victor2'], b: ['fake'], key: true, text: 'Lane says the plaster is for his classes, but the fake mask is made of fresh plaster and gold paint.' },
      { a: ['oliver1'], b: ['logbook'], key: false, text: 'Oliver says nobody came in after eight, but he signed the professor in himself. He was careless, not necessarily a thief.' }
    ],
    culprit: 'victor',
    innocent: {
      oliver: 'Oliver forgot to mention the professor because he was lazy and tired. He stayed in his office, and he had no plaster, no paint and no reason to make a copy.',
      nina: 'Nina\'s essay was changed every few minutes from her home all night, and the cleaner says her desk was empty. She was not in the museum.'
    },
    why: { q: 'Only one of these sentences is true and proves it. Which one?', options: [
      'Lane came back at 11:50 pm, the camera went off at 11:55 pm, and he bought the plaster and gold paint for the fake.',
      'The logbook says that Lane took the key to the glass case.',
      'The cleaner saw Lane carry the real mask out of the museum.'
    ], answer: 0 },
    ending: 'Professor Lane made the copy at home with plaster and gold paint. On Sunday night he came back "for his notes", took the key from the guard office, switched off the camera and changed the masks. The real mask was in his hotel room, packed in the same big box.'
  },

  {
    id: 'painting',
    title: 'The Stolen Painting',
    place: 'Bellini Gallery',
    tagline: 'A painting vanishes during a party, in front of a live stream.',
    words: ['influencer', 'follower', 'streaming', 'comment', 'privacy', 'notification', 'password', 'go viral', 'scroll', 'update', 'trustworthy'],
    briefing: [
      'On Saturday night, the Bellini Gallery had a big party to open a new exhibition. More than a hundred guests came, and a famous influencer was streaming the party live.',
      'At ten o\'clock, the owner, Marco Bellini, went to the small side room to show a buyer the painting "Blue Harbour". The frame was empty. Someone had cut the painting out.',
      'The thief must have left through the back door. Find out who it was.'
    ],
    people: [
      { id: 'marco', name: 'Marco Bellini', role: 'Gallery owner', type: 'witness', color: '#5856D6',
        bio: 'Owns the gallery. "Blue Harbour" was the most valuable painting of the evening.',
        qs: [
          { id: 'marco1', q: 'When did you notice the theft?', a: 'At ten o\'clock I went to the side room with a buyer. The frame was empty. Somebody had cut the painting out.' },
          { id: 'marco2', q: 'Who knows the alarm code?', a: 'Only Ella and I know the code. I was in the main hall all evening, giving my speech. Two hundred people saw me.' }
        ] },
      { id: 'chloe', name: 'Chloe Starr', role: 'Influencer', type: 'suspect', color: '#FF2D55',
        bio: 'Has two million followers. She was paid to stream the party.',
        qs: [
          { id: 'chloe1', q: 'Where were you during the party?', a: 'I was streaming live all evening in the main hall. Thousands of followers watched me the whole time.' },
          { id: 'chloe2', q: 'Did you see anything strange?', a: 'Honestly, I was looking at my phone and reading comments. But you can watch my stream again. It is saved on my phone.' }
        ] },
      { id: 'daniel', name: 'Daniel Moss', role: 'Painter', type: 'suspect', color: '#FF9500',
        bio: 'A painter who wanted his own work in the exhibition. Marco said no.',
        qs: [
          { id: 'daniel1', q: 'When did you leave the party?', a: 'I left at nine and went straight home by taxi. I had a terrible headache.' },
          { id: 'daniel2', q: 'What do you think of "Blue Harbour"?', a: 'It\'s boring! Marco shows that old harbour picture and not my work. But I would never steal it. I wouldn\'t even hang it in my kitchen.' }
        ] },
      { id: 'ella', name: 'Ella Moore', role: 'Gallery assistant', type: 'suspect', color: '#007AFF',
        bio: 'Organised the party. She has worked for Marco for two years and seems very trustworthy.',
        qs: [
          { id: 'ella1', q: 'Where were you from nine to ten?', a: 'I was upstairs in the office, answering emails from buyers. I didn\'t come downstairs at all.',
            ask: { text: 'Ask the question correctly:', options: ['Where were you from nine to ten?', 'Where you were from nine to ten?', 'Where was you from nine to ten?', 'Where are you been from nine to ten?'], answer: 0, explain: 'Question word + were + you: Where were you ...?' } },
          { id: 'ella2', q: 'What was in the package you carried?', a: 'The package? It was just empty boxes for recycling. I took them out to the bins.', needs: 'stream' }
        ] },
      { id: 'ryan', name: 'Ryan Cole', role: 'Security guard', type: 'witness', color: '#34C759',
        bio: 'Stood at the front door all evening and checked the guest list.',
        qs: [
          { id: 'ryan1', q: 'Did anything happen at the back door?', a: 'The alarm on the back door went off at about twenty to ten, but it stopped after ten seconds. Someone switched it off with the code.' },
          { id: 'ryan2', q: 'Did you see Mr Moss after nine?', a: 'Yes, he sat in the bar next door until ten. I saw him through the window when I went outside for some air.' }
        ] }
    ],
    places: [
      { id: 'side', name: 'Side room', art: 'gallery', text: 'A quiet room with three paintings and one empty frame.',
        objects: [
          { id: 'frame', name: 'Empty frame', icon: 'frame', text: 'The canvas was cut out very neatly, close to the frame. The thief had a sharp knife and did not hurry.', gives: 'frame' },
          { id: 'floor', name: 'Floor', icon: 'search', text: 'A few small pieces of blue paint on the floor lead towards the corridor and the back door.', gives: 'trail' }
        ] },
      { id: 'main', name: 'Main hall', art: 'hall', text: 'Glasses, music and a stage. Chloe Starr\'s phone is charging next to the stage.',
        objects: [
          { id: 'phone', name: 'Chloe\'s phone', icon: 'phone', text: 'The saved live stream from Saturday night. The phone is locked.', lock: { type: 'vocab', frame: 'Chloe lets you unlock the phone if you answer her word question.' }, gives: 'stream' },
          { id: 'stage', name: 'Stage', icon: 'mic', text: 'Marco gave his speech here from 9:30 to 9:50. The microphone and the speech notes are still here.' }
        ] },
      { id: 'back', name: 'Office and back door', art: 'desk', text: 'Stairs up to the office. Below, a corridor to the back door and the bins.',
        objects: [
          { id: 'mail', name: 'Office computer', icon: 'computer', text: 'Ella\'s email account is open. The list of sent emails has some words missing.',
            lock: { type: 'grammar', prompt: 'Sent folder: "Last email ___ at 8:52 pm. No emails since then."', options: ['was sent', 'sent was', 'is send', 'were sending'], answer: 0, explain: 'Passive voice in the past: was + past participle (was sent).' }, gives: 'outbox' },
          { id: 'alarm', name: 'Alarm panel', icon: 'lock', text: 'The alarm panel next to the back door keeps a short log.',
            lock: { type: 'complete', prompt: 'Alarm log: "Back door opened 9:40 pm. Alarm switched ___ with staff code after 10 seconds."', options: ['off', 'in', 'up', 'over'], answer: 0, explain: 'To switch off an alarm means to stop it.' }, gives: 'alarmlog' },
          { id: 'bins', name: 'Recycling bins', icon: 'box', text: 'The recycling bins behind the gallery. There are no empty boxes inside. They were emptied on Friday.', gives: 'bins' }
        ] }
    ],
    evidence: {
      frame: { title: 'Empty frame', text: 'The painting was cut out neatly with a sharp knife.' },
      trail: { title: 'Paint pieces', text: 'Small pieces of blue paint lead from the side room to the back door.' },
      stream: { title: 'Live stream at 9:35 pm', text: 'In the background of Chloe\'s stream, Ella carries a large, flat package down the corridor to the back door.' },
      outbox: { title: 'Ella\'s sent emails', text: 'Ella\'s last email was sent at 8:52 pm. Nothing was sent between 9 and 10 pm.' },
      alarmlog: { title: 'Alarm log', text: 'Back door opened at 9:40 pm. The alarm was switched off with the staff code after 10 seconds.' },
      bins: { title: 'Empty bins', text: 'The recycling bins were empty on Saturday night. Nobody put boxes in them.' }
    },
    links: [
      { a: ['ella1'], b: ['stream'], key: true, text: 'Ella says she never came downstairs, but the stream shows her in the corridor at 9:35 pm with a large package.' },
      { a: ['ella1'], b: ['outbox'], key: true, text: 'Ella says she was answering emails, but she sent no emails between 9 and 10 pm.' },
      { a: ['ella2'], b: ['bins'], key: false, text: 'Ella says she took boxes to the recycling bins, but the bins were empty.' },
      { a: ['daniel1'], b: ['ryan2'], key: false, text: 'Daniel says he went home at nine, but he sat in the bar next door until ten. He lied, but the guard could see him the whole time.' }
    ],
    culprit: 'ella',
    innocent: {
      chloe: 'Chloe was streaming live in the main hall the whole time. Her followers saw her every minute, and her stream even shows the real thief.',
      daniel: 'Daniel lied because he didn\'t want anyone to know he was sad in the bar. But the guard saw him through the window until ten, so he could not be at the back door at 9:40 pm.'
    },
    why: { q: 'Only one of these sentences is true and proves it. Which one?', options: [
      'The stream shows Ella with a flat package at 9:35 pm, she sent no emails, and only she and Marco know the alarm code.',
      'The guard saw Ella switch off the alarm at the back door.',
      'Ella\'s knife was found next to the empty frame.'
    ], answer: 0 },
    ending: 'During Marco\'s speech, Ella went down, cut "Blue Harbour" out of its frame and carried it to the back door. She switched off the alarm with the staff code and gave the painting to a buyer waiting in a car. She forgot one thing: the influencer\'s camera was pointing at the corridor. The clip went viral the next morning.'
  },

  {
    id: 'scientist',
    title: 'The Disappearing Scientist',
    place: 'Green River Research Institute',
    tagline: 'A climate scientist vanishes two days before her big presentation.',
    words: ['climate change', 'emissions', 'pollution', 'renewable energy', 'sustainable', 'protest', 'data', 'stressed', 'flood', 'drought', 'reduce'],
    briefing: [
      'Dr Amelia Ross studies climate change at the Green River Research Institute. On Friday she was going to present new data about the emissions of a big energy company.',
      'On Thursday morning she did not come to work. Her phone is off, her car is gone, and her flat is empty.',
      'Her assistant got a message from her: she said she was stressed and needed a break. Her boss does not believe it. Find out who is behind her disappearance.'
    ],
    people: [
      { id: 'ingrid', name: 'Prof. Ingrid Wolf', role: 'Head of the institute', type: 'witness', color: '#5856D6',
        bio: 'Amelia\'s boss. She is worried and wants the police to act fast.',
        qs: [
          { id: 'ingrid1', q: 'Why are you worried about Amelia?', a: 'Amelia was going to present her new results on Friday. She worked on them for two years. She would never just leave.' },
          { id: 'ingrid2', q: 'What do her results show?', a: 'They show that a big energy company has much higher emissions than it reports. Some people were not happy about that.' },
          { id: 'ingrid3', q: 'Who works with Amelia?', a: 'Dr Paul Wright, her colleague. They argued a lot this year. And an energy company pays for some of Paul\'s research.' }
        ] },
      { id: 'paul', name: 'Dr Paul Wright', role: 'Colleague', type: 'suspect', color: '#FF3B30',
        bio: 'Works in the same lab. His own project on renewable energy was stopped last year.',
        qs: [
          { id: 'paul1', q: 'When did you last see Amelia?', a: 'On Tuesday. On Wednesday I was at home all day because I had a bad cold.',
            ask: { text: 'Ask the question correctly:', options: ['When did you last see Amelia?', 'When you did last see Amelia?', 'When did you last saw Amelia?', 'When have you last see Amelia?'], answer: 0, explain: 'did + subject + base form: When did you see ...?' } },
          { id: 'paul2', q: 'Did you ask Amelia to go to the field station?', a: 'The field station? No, never. Why would I? I haven\'t been there for months.', needs: 'diary' }
        ] },
      { id: 'sara', name: 'Sara Kim', role: 'Assistant', type: 'suspect', color: '#30B0C7',
        bio: 'Amelia\'s assistant. She has access to all of Amelia\'s data and passwords.',
        qs: [
          { id: 'sara1', q: 'What happened on Wednesday?', a: 'On Wednesday evening Amelia sent me a message. She said she was stressed and needed a break, and that I shouldn\'t look for her.' },
          { id: 'sara2', q: 'Did the message sound like Amelia?', a: 'Not really. Amelia never says she is stressed. She loves her work. And she always signs her messages with "A.", but this one had no name.' }
        ] },
      { id: 'greg', name: 'Greg Nolan', role: 'Leader of a protest group', type: 'suspect', color: '#FF9500',
        bio: 'Organises protests against pollution in the town. He is loud and angry.',
        qs: [
          { id: 'greg1', q: 'Have you been in contact with Dr Ross?', a: 'No, never. I have never contacted Dr Ross in my life.' },
          { id: 'greg2', q: 'Where were you on Wednesday evening?', a: 'At our protest in front of the town hall. Hundreds of people saw me. I was on the stage with a microphone.' },
          { id: 'greg3', q: 'Why did you write angry comments to her?', a: 'OK, I wrote some comments. I was angry that her results came so late! I want them published, not hidden.', needs: 'comments' }
        ] },
      { id: 'mia', name: 'Mia Lopez', role: 'Lab technician', type: 'witness', color: '#34C759',
        bio: 'Looks after the lab and its machines. She notices everything.',
        qs: [
          { id: 'mia1', q: 'Who was in the lab on Wednesday?', a: 'On Wednesday afternoon I saw Paul in the lab. He was sitting at Amelia\'s computer.' },
          { id: 'mia2', q: 'When did he leave?', a: 'At about half past seven. He was in a hurry and he had a set of car keys that weren\'t his.' }
        ] }
    ],
    places: [
      { id: 'lab', name: 'Climate lab', art: 'lab', text: 'Computers, river water samples and maps of floods and droughts on the walls.',
        objects: [
          { id: 'labpc', name: 'Amelia\'s computer', icon: 'computer', text: 'The computer keeps a list of who logged in. Some words are missing.',
            lock: { type: 'grammar', prompt: 'Login list, Wednesday: "User P. Wright ___ in from 3:05 pm to 7:20 pm."', options: ['was logged', 'were logged', 'is log', 'logging'], answer: 0, explain: 'A state in the past with one person: was + past participle.' }, gives: 'login' },
          { id: 'bin', name: 'Recycling bin', icon: 'box', text: 'Under old paper cups is a phone with a green cover. The battery is empty.', gives: 'phone' }
        ] },
      { id: 'amelia', name: 'Amelia\'s office', art: 'library', text: 'Books about climate change, a plant and a paper diary on the desk.',
        objects: [
          { id: 'diary', name: 'Paper diary', icon: 'book', text: 'Amelia writes all her meetings by hand. Wednesday\'s entry is hard to read.',
            lock: { type: 'complete', prompt: 'Wednesday: "5 pm: meeting at the field station. Paul says the river ___ is wrong. Must check before Friday!"', options: ['data', 'water', 'music', 'food'], answer: 0, explain: 'Scientists check data. Paul told her the data was wrong.' }, gives: 'diary' },
          { id: 'sarasphone', name: 'Sara\'s phone', icon: 'phone', text: 'Sara shows you the message from Wednesday. Tap "details" to see where it came from.', lock: { type: 'vocab', frame: 'Sara asks you a word question before she shows the details.' }, gives: 'message' }
        ] },
      { id: 'town', name: 'Town hall square', art: 'outdoor', text: 'The square where the protest took place. A newspaper stand is on the corner.',
        objects: [
          { id: 'paper', name: 'Newspaper', icon: 'news', text: 'Thursday\'s newspaper has a big photo of the protest on page 3.', lock: { type: 'vocab', frame: 'The article uses a difficult word. Answer to understand it.' }, gives: 'photo' },
          { id: 'tablet', name: 'Greg\'s tablet', icon: 'phone', text: 'Greg left his tablet at the protest stand. His social media account is open.', gives: 'comments' }
        ] }
    ],
    evidence: {
      login: { title: 'Login list', text: 'Wednesday: P. Wright was logged in on Amelia\'s computer from 3:05 pm to 7:20 pm.' },
      phone: { title: 'Amelia\'s phone', text: 'Amelia\'s phone was found in the lab bin, with an empty battery.' },
      diary: { title: 'Amelia\'s diary', text: 'Wednesday, 5 pm: meeting at the field station. "Paul says the river data is wrong."' },
      message: { title: 'Message details', text: 'The message "I\'m stressed, don\'t look for me" was sent on Wednesday at 7:10 pm from the lab computer, not from Amelia\'s phone.' },
      photo: { title: 'Protest photo', text: 'Newspaper photo: Greg Nolan speaking on the stage at the protest, Wednesday, 7 pm.' },
      comments: { title: 'Angry comments', text: 'Greg Nolan wrote angry comments to Dr Ross online: "Publish your data now!"' }
    },
    links: [
      { a: ['paul1'], b: ['mia1', 'login'], key: true, text: 'Paul says he was at home all day on Wednesday, but he was in the lab at Amelia\'s computer that afternoon.' },
      { a: ['paul2'], b: ['diary'], key: true, text: 'Paul says he never asked her to go to the field station, but her diary says she met him there because of "wrong data".' },
      { a: ['sara1'], b: ['message'], key: false, text: 'The message looked like it came from Amelia, but it was sent from the lab computer while Paul was logged in.' },
      { a: ['greg1'], b: ['comments'], key: false, text: 'Greg says he never contacted Dr Ross, but he wrote her angry comments. He lied, but the newspaper photo shows he was at the protest.' }
    ],
    culprit: 'paul',
    innocent: {
      sara: 'Sara only received the message. It was sent from the lab computer while Paul was logged in, and Sara was the one who said it did not sound like Amelia.',
      greg: 'Greg lied about the comments, but the newspaper photo shows him on the stage at the protest on Wednesday evening. He wants the results published, not hidden.'
    },
    why: { q: 'Only one of these sentences is true and proves it. Which one?', options: [
      'Paul lied about being at home, he was logged in when the fake message was sent, and Amelia\'s diary says she met him at the field station.',
      'Mia saw Paul drive Amelia to the field station on Wednesday.',
      'Amelia\'s phone was found in Paul\'s desk drawer.'
    ], answer: 0 },
    ending: 'The police drove to the field station and found Amelia there, safe but very angry. Paul had invited her to "check the data", then took her phone and car keys and left her in the middle of nowhere. The energy company had paid him to delay her results. Amelia presented them on Friday after all, and the story about the company\'s emissions was on every news website.'
  },

  {
    id: 'mansion',
    title: 'The Secret of the Old Mansion',
    place: 'Blackwood Manor',
    tagline: 'A will goes missing from a locked library in an old house.',
    words: ['argue', 'jealous', 'reliable', 'apologise', 'embarrassed', 'get on with', 'cope with', 'anxious', 'wildlife', 'endangered', 'independent'],
    briefing: [
      'Old Lord Edward Blackwood died last week. Before he died, he wrote a new will: he wanted to give Blackwood Manor and its forest to the town as a nature park for wildlife.',
      'The will was in the old desk in the library. On Saturday morning, when the lawyer came to read it, it was gone. The library was locked, and the only key was with the housekeeper.',
      'Without the new will, the old one counts, and the house goes to the family. Someone in the house has a secret.'
    ],
    people: [
      { id: 'hale', name: 'Mrs Agatha Hale', role: 'Housekeeper', type: 'witness', color: '#5856D6',
        bio: 'Has worked at Blackwood Manor for forty years. She is reliable and very honest.',
        qs: [
          { id: 'hale1', q: 'Where was the new will?', a: 'In the old desk in the library. I saw Lord Blackwood put it there. I locked the library myself and kept the only key.' },
          { id: 'hale2', q: 'Did you hear anything on Friday night?', a: 'Yes. At midnight I heard steps in the library. I went down with my key, but the room was empty and the door was still locked.' },
          { id: 'hale3', q: 'How did the family get on with Lord Blackwood?', a: 'Henry argued with him all the time about money. Victoria was always sweet to him. Too sweet, maybe.' }
        ] },
      { id: 'henry', name: 'Henry Blackwood', role: 'Nephew', type: 'suspect', color: '#FF9500',
        bio: 'Lives in London and has a lot of debts. He is loud and easily annoyed.',
        qs: [
          { id: 'henry1', q: 'When did you arrive at Blackwood Manor?', a: 'I arrived on Saturday morning by train. I wasn\'t anywhere near the house on Friday night.' },
          { id: 'henry2', q: 'Why is there an inn receipt in your coat?', a: 'All right, I came on Friday. I was too embarrassed to come to the house after our last argument, so I sat in the village inn until one in the morning.', needs: 'inn' }
        ] },
      { id: 'victoria', name: 'Victoria Blackwood', role: 'Niece', type: 'suspect', color: '#FF2D55',
        bio: 'Has lived in the house for three years and looked after her uncle. She sleeps in the blue bedroom.',
        qs: [
          { id: 'victoria1', q: 'What did you do on Friday night?', a: 'I went to bed at ten and slept all night. I was so tired. I didn\'t hear anything.',
            ask: { text: 'Ask the question correctly:', options: ['What did you do on Friday night?', 'What you did on Friday night?', 'What did you on Friday night?', 'What were you do on Friday night?'], answer: 0, explain: 'Past simple question: What did you do ...?' } },
          { id: 'victoria2', q: 'Are there secret passages in this house?', a: 'Secret passages? It\'s an old house, but there are no secret passages here. I\'ve lived here for three years. I would know.' },
          { id: 'victoria3', q: 'What will happen to you without the house?', a: 'I... I don\'t want to talk about that.', needs: 'letter' }
        ] },
      { id: 'reed', name: 'James Reed', role: 'Gardener', type: 'suspect', color: '#34C759',
        bio: 'Lives in the small cottage in the garden. He loves the forest and its wildlife.',
        qs: [
          { id: 'reed1', q: 'Where were you on Friday night?', a: 'In the old tower. An endangered family of owls lives there, and I feed them every night at midnight.' },
          { id: 'reed2', q: 'Did you see anything from the tower?', a: 'At midnight I saw a candle in the window of the blue bedroom. Someone was walking around with it.' },
          { id: 'reed3', q: 'What did you think of the new will?', a: 'A nature park? It would be wonderful for the owls. I would never hide that will.' }
        ] }
    ],
    places: [
      { id: 'library', name: 'Library', art: 'library', text: 'Tall bookshelves, an old desk and a cold fireplace. The door is locked from the outside.',
        objects: [
          { id: 'desk', name: 'Old desk', icon: 'drawer', text: 'The drawer where the will was kept is empty. It was not forced open.', gives: 'desk' },
          { id: 'shelf', name: 'Bookshelf', icon: 'book', text: 'One shelf has a small brass plate with a line of old writing. Some words are missing.',
            lock: { type: 'complete', prompt: 'Brass plate: "Pull the book that tells the ___, and the wall will open for you."', options: ['truth', 'time', 'table', 'tree'], answer: 0, explain: 'A book that "tells the truth". On the shelf is a book called "The Truth".' }, gives: 'passage' },
          { id: 'fire', name: 'Fireplace', icon: 'fire', text: 'The fireplace is cold and clean. Nothing was burned here. The will may still exist.' }
        ] },
      { id: 'blue', name: 'Blue bedroom', art: 'room', text: 'Victoria\'s room on the first floor. A half-burned candle stands on the table.',
        objects: [
          { id: 'candle', name: 'Candle', icon: 'fire', text: 'A tall candle, burned down a lot. Wax drops are on the floor, between the bed and the wardrobe.', gives: 'wax' },
          { id: 'wardrobe', name: 'Wardrobe', icon: 'door', text: 'Behind the dresses, the back of the wardrobe moves. There is a narrow staircase behind it.', lock: { type: 'vocab', frame: 'The wardrobe has an old word lock. Answer the question to open it.' }, gives: 'stairs' },
          { id: 'letter', name: 'Letter on the table', icon: 'paper', text: 'A letter from a bank to Victoria. Some words are hard to read.',
            lock: { type: 'grammar', prompt: 'Bank letter: "If you ___ not pay by 1 March, you will lose your flat."', options: ['do', 'did', 'will', 'are'], answer: 0, explain: 'First conditional: If + present simple, ... will + verb.' }, gives: 'letter' }
        ] },
      { id: 'hall', name: 'Entrance hall', art: 'hall', text: 'A dark hall with portraits of the Blackwood family. Coats hang by the door.',
        objects: [
          { id: 'coat', name: 'Henry\'s coat', icon: 'bag', text: 'A wet coat with a receipt in the pocket.', lock: { type: 'vocab', frame: 'The receipt is wet. Answer the word question to read it.' }, gives: 'inn' },
          { id: 'portrait', name: 'Portrait of Lord Blackwood', icon: 'frame', text: 'The old lord smiles down at you. Under the picture: "The forest belongs to the owls."' }
        ] }
    ],
    evidence: {
      desk: { title: 'Empty drawer', text: 'The drawer with the will was opened normally, not forced.' },
      passage: { title: 'Secret passage', text: 'Behind the bookshelf in the library is a secret passage with stairs going up.' },
      wax: { title: 'Candle wax', text: 'Fresh candle wax on the floor of the blue bedroom, from the bed to the wardrobe.' },
      stairs: { title: 'Hidden stairs', text: 'The wardrobe in the blue bedroom hides a staircase down to the library. A folded paper lies on the steps: Lord Blackwood\'s new will.' },
      letter: { title: 'Bank letter', text: 'Victoria has big debts. If she does not pay by 1 March, she will lose her flat in the city.' },
      inn: { title: 'Inn receipt', text: 'Village inn, Friday: arrived 8 pm, room 2, bar bill until 1 am. Name: H. Blackwood.' }
    },
    links: [
      { a: ['victoria2'], b: ['passage', 'stairs'], key: true, text: 'Victoria says there are no secret passages, but one leads from her wardrobe down to the library.' },
      { a: ['victoria1'], b: ['reed2', 'wax'], key: true, text: 'Victoria says she slept all night, but the gardener saw a candle moving in her room at midnight, and fresh wax leads to the wardrobe.' },
      { a: ['hale2'], b: ['passage', 'stairs'], key: false, text: 'The library was locked, but someone walked there at midnight: they came through the secret passage, not the door.' },
      { a: ['henry1'], b: ['inn'], key: false, text: 'Henry says he arrived on Saturday, but he was at the village inn on Friday. He lied, but the inn was full of people until 1 am.' }
    ],
    culprit: 'victoria',
    innocent: {
      henry: 'Henry lied about his arrival because he was embarrassed after the argument. But the receipt shows he was at the village inn until one in the morning, and the inn is two kilometres away.',
      reed: 'James Reed was in the tower with the owls at midnight. He wants the nature park, so he had every reason to protect the will, not hide it.'
    },
    why: { q: 'Only one of these sentences is true and proves it. Which one?', options: [
      'A secret passage leads from Victoria\'s wardrobe to the library, her candle was moving at midnight, and the will was on her hidden stairs.',
      'Mrs Hale saw Victoria in the library at midnight.',
      'The gardener saw Victoria carry the will through the garden.'
    ], answer: 0 },
    ending: 'Victoria found the old passage years ago. On Friday at midnight she went down the hidden stairs with a candle, took the new will from the desk and hid it on the stairs. She was anxious about her debts and didn\'t know how to cope with them. In the end she apologised to everyone. The lawyer read the new will, and Blackwood Forest is now a nature park, and the owls are safe.'
  }
];
