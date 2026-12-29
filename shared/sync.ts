// Six choices per round, with at least twelve distinct prompts for a full knockout.
export const prompts = [
  {
    title: 'Build your dream desk',
    items: ['🪴 Plant', '🎧 Headphones', '🖥️ Monitor', '☕ Coffee mug', '📓 Notebook', '💡 Desk lamp'],
    ask: 'What’s the one thing on your desk you’d never give up?',
  },
  {
    title: 'Plan a team day out',
    items: ['🎳 Bowling', '🧩 Escape room', '🧺 Picnic', '🎤 Karaoke', '🥾 Hike', '🎬 Movie'],
    ask: 'Where would you take a new teammate on their first Friday?',
  },
  {
    title: 'Stock the snack drawer',
    items: ['🍫 Chocolate', '🍿 Popcorn', '🍪 Cookies', '🥜 Nuts', '🍎 Apples', '🥨 Pretzels'],
    ask: 'Which snack would you bring for everyone to try?',
  },
  {
    title: 'Design the break room',
    items: ['🎮 Console', '🛋️ Sofa', '📚 Bookshelf', '🏓 Ping-pong', '🔊 Speakers', '☕ Coffee bar'],
    ask: 'What would your ideal ten-minute break look like?',
  },
  {
    title: 'Pack for a work trip',
    items: ['📷 Camera', '🔋 Power bank', '🛌 Neck pillow', '🎧 Headphones', '📖 Novel', '🍬 Candy'],
    ask: 'What’s the best travel tip someone has given you?',
  },
  {
    title: 'Pick a Friday lunch',
    items: ['🍕 Pizza', '🍜 Noodles', '🥙 Wraps', '🍣 Sushi', '🍛 Biryani', '🌮 Tacos'],
    ask: 'Which local lunch spot should the team try next?',
  },
  {
    title: 'Choose two office mascots',
    items: ['🐼 Panda', '🦥 Sloth', '🦉 Owl', '🐶 Dog', '🐈 Cat', '🐧 Penguin'],
    ask: 'What would you name your office mascot?',
  },
  {
    title: 'Spend a surprise hour off',
    items: ['🌳 Take a walk', '💤 Nap', '🎮 Play a game', '📞 Call a friend', '🧑‍🍳 Cook', '🎨 Draw'],
    ask: 'What would you do with an extra hour every week?',
  },
  {
    title: 'Set the team playlist',
    items: ['🎷 Jazz', '🎸 Rock', '🎹 Classical', '🎤 Pop', '🎧 Lo-fi', '🪩 Disco'],
    ask: 'Which song would you play to kick off a team celebration?',
  },
  {
    title: 'Pick two new skills',
    items: ['🎥 Filming', '📸 Photography', '🎸 Guitar', '🪴 Gardening', '🥖 Baking', '🎨 Painting'],
    ask: 'What’s one skill you could teach the team in ten minutes?',
  },
  {
    title: 'Build a rooftop hangout',
    items: [
      '🌿 Herb garden',
      '🔭 Telescope',
      '🍢 Grill',
      '⛱️ Sun shades',
      '🎬 Projector',
      '🪩 Dance floor',
    ],
    ask: 'What’s the first event you’d host on that rooftop?',
  },
  {
    title: 'Plan a team retreat',
    items: ['🏖️ Beach', '🏔️ Mountains', '🌇 City', '🏕️ Campsite', '🌴 Island', '🛶 Lake'],
    ask: 'Which destination would you put on the team itinerary?',
  },
  {
    title: 'Fill the drinks fridge',
    items: ['🧃 Juice', '🥤 Cola', '🧋 Bubble tea', '🧊 Iced coffee', '🍋 Lemonade', '🥥 Coconut water'],
    ask: 'What’s your go-to drink on a hot afternoon?',
  },
  {
    title: 'Start two office clubs',
    items: ['📖 Reading', '♟️ Chess', '🚴 Cycling', '🧶 Crafts', '📷 Photography', '🎲 Board games'],
    ask: 'What would you do at your first club meeting?',
  },
  {
    title: 'Upgrade your commute',
    items: ['🚲 E-bike', '🚀 Jetpack', '🚆 Fast train', '🛴 Scooter', '🚁 Helicopter', '⛴️ Ferry'],
    ask: 'Where would you go first if the journey took five minutes?',
  },
  {
    title: 'Design a dessert bar',
    items: ['🍦 Ice cream', '🍩 Donuts', '🧇 Waffles', '🍰 Cake', '🥭 Mangoes', '🍮 Pudding'],
    ask: 'Which dessert would you bring to a team celebration?',
  },
] as const

export type Icebreaker = {
  prompt: number
  partner: { name: string; avatar: number }
  shared: number[]
}

export type SyncView = {
  prompt: number
  partner?: { name: string; avatar: number }
  hint?: number
  options?: number[]
  reveal?: { hidden: number; shared: number[]; favourite?: { index: number; votes: number } }
}
