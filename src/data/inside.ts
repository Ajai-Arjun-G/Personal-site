// What you read when you go into a painting in the gallery. The moving scenes are in src/scripts/gallery/inside.js.
export type Inside = {
  id: string; name: string; line: string;
  enter?: { href: string; label: string }; // the way out to the real thing, shown at the start and at the end
  more?: string; // the longer page on this site
  parts: { k: string; h: string; p: string; note?: string }[];
  end: string;
};
export const inside: Inside[] = [
  {
    id: 'your-sky', name: 'Your sky', line: 'The people in your life, as stars.',
    enter: { href: 'https://your-sky.vercel.app', label: 'Enter Your sky' }, more: '/projects/your-sky',
    parts: [
      { k: 'How it began', h: 'A graph that turned into a sky', p: 'Staying in touch with people is important, and I find it difficult. I wanted something that would help. My first picture of it was a graph, with me in the middle and lines out to everyone. It became a sky, where people are stars and the lines are constellations.' },
      { k: 'What it is for', h: 'Seeing who has gone quiet', p: 'Stay in touch and a star shines. Go quiet for longer than you meant to and it slowly fades. One look tells you who to call, and calling them brings the light back.', note: 'Watch the star. The name is made up.' },
      { k: 'What it became', h: 'Seventeen constellations', p: 'The figure in the sky changes through the year. You fly from person to person, see when you last spoke, and note down what you want to do next. Your sky is private to you.' },
    ],
    end: 'There is a sample sky to look around before you make your own.',
  },
  {
    id: 'wonderla', name: 'Wonderla', line: 'One day at the park, still going round.',
    enter: { href: 'https://wonderla-trip.vercel.app/', label: 'Enter Wonderla' }, more: '/projects/wonderla',
    parts: [
      { k: 'How it began', h: 'I wanted to go again', p: 'We went to Wonderla Chennai on an office trip. It was a little terrifying at times, and I enjoyed it so much that I wanted to go back.' },
      { k: 'What it is for', h: 'Keeping the day', p: 'I wanted one place to talk about the trip and say what I thought of every ride we got on: the ones I would queue for again, and the one I regretted.' },
      { k: 'What it became', h: 'A park that never stops moving', p: 'It started with a single Ferris wheel I was trying to make spin while its cabins stayed upright. Now a giant hand picks me up out of the park and brings in my favourite rides, one by one.' },
    ],
    end: 'Follow the day, then press “Light it up”.',
  },
  {
    id: 'township', name: 'Township', line: 'A to-do list with a town in it.',
    enter: { href: 'https://township-five.vercel.app/', label: 'Enter Township' }, more: '/projects/township',
    parts: [
      { k: 'How it began', h: 'Points, and a shop to spend them in', p: 'The first idea was a plain command-line tool. Set goals for the day, earn points for finishing them, and spend the points in a shop on things like a film or a day out.' },
      { k: 'What it is for', h: 'A finished task should pay', p: 'Tasks hang in the kitchen as tickets. Tick one off and it goes out as a dish and earns coins. The coins buy treats you give yourself on Shop Street.' },
      { k: 'What it became', h: 'The shop grew a town', p: 'There is a kitchen for today, a garden for long-term goals, a street of shops, and a bank for a monthly pool of real money. Day turns to night there too.' },
    ],
    end: 'You need a free account to start a town.',
  },
  {
    id: 'cinema', name: 'Cinema hall of fame', line: 'For the films of the 50s, 60s, 70s and 80s.',
    parts: [
      { k: 'The idea', h: 'A site that behaves like a film reel', p: 'I want a place to talk about older films: the ones I have seen, and what I love about them. I have also found some beautiful pictures of old actors, and they deserve frames of their own.' },
      { k: 'Where it stands', h: 'Coming soon', p: 'This one is still an idea. For now, take any seat.' },
    ],
    end: 'Nothing is showing yet.',
  },
  {
    id: 'money', name: 'Where the money went', line: 'One river in, many streams out.',
    parts: [
      { k: 'The idea', h: 'Understanding my own spending', p: 'I wanted to understand my finances a little better. Bank statements go in at one end, and a chart shaped like a river shows where it all flowed.' },
      { k: 'Where it stands', h: 'The first step works', p: 'A script can already read the statements. The site that draws the river is not built yet.' },
    ],
    end: 'The river is still being dug.',
  },
  {
    id: 'carbon', name: 'Carbon footprint', line: 'What did that trip cost the air?',
    parts: [
      { k: 'The idea', h: 'Same trip, different ride', p: 'If I go from here to there, how much does it emit by bus, and how much by bike or car? I want a simple page that answers that, and does the same for the appliances at home.' },
      { k: 'Where it stands', h: 'Coming soon', p: 'This one is not built yet. It will stay simple on purpose.' },
    ],
    end: 'Take the bus in the meantime.',
  },
  {
    id: 'sauce', name: 'Sauce packet', line: 'Samosas, with a packet of sauce.',
    parts: [
      { k: 'The idea', h: 'A side project', p: 'A small project about a sauce packet. The details are on their way.' },
      { k: 'Where it stands', h: 'Coming soon', p: 'This one is still being worked out.' },
    ],
    end: 'Mind the drips.',
  },
  {
    id: 'music', name: 'Music dashboard', line: 'What I listen to, laid out.',
    parts: [
      { k: 'The idea', h: 'A dashboard for my music', p: 'A dashboard built on Spotify that shows what I listen to: the artists, the songs on repeat, and how it all changes over time.' },
      { k: 'Where it stands', h: 'Coming soon', p: 'This one is not built yet.' },
    ],
    end: 'Headphones on.',
  },
  {
    id: 'blog', name: 'Blog', line: 'Notes on what I am building and learning.', enter: { href: '/blog', label: 'Open the blog' },
    parts: [{ k: 'What is here', h: 'An open notebook', p: 'Things I am building, things I am learning, and whatever else ends up on the page.' }],
    end: 'Pull up a chair.',
  },
  {
    id: 'me', name: 'Me', line: 'Creative at heart, curious about tech.', enter: { href: '/me', label: 'More about me' },
    parts: [{ k: 'The desk', h: 'Where the other paintings start', p: 'A notebook, a lamp and a late night. Most of the ideas on this wall began as a line in a notebook like that one.' }],
    end: 'Come and say hello.',
  },
];
