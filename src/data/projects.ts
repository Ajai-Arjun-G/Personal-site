// The real projects. Used by the home page, /projects and each project's own page.
export type Project = {
  id: string; name: string; tag: string; color: string; fg: string; dark: string; live: string; code?: string;
  lead: string; note?: string; bullets: string[]; made: string; credit?: { text: string; href: string };
  shots: { src: string; alt: string; caption: string }[];
  parts: { title: string; text: string }[];
  clip: { src: string; alt: string; caption: string }; // public/real/<src>.mp4 and .webp, recorded from the site itself
};
export const projects: Project[] = [
  {
    id: 'wonderla', name: 'Wonderla', tag: 'An animated story', color: '#615ee4', fg: '#ffffff', dark: '#322f94',
    live: 'https://wonderla-trip.vercel.app/', code: 'https://github.com/Ajai-Arjun-G/wonderla-trip',
    lead: 'An office trip to Wonderla Chennai, told by a park that never stops moving. A giant hand picks me up and brings me my favourite rides, one by one.',
    bullets: ['A wheel, a coaster, a swing ride and a carousel', 'Day turns to night, with fireworks', 'Slides you can watch people come down'],
    made: 'SVG and GSAP, in a single page',
    credit: { text: 'The original park drawing is "Amusement park" (Bro style) by Storyset, recoloured, animated and extended.', href: 'https://storyset.com/illustration/amusement-park/bro' },
    shots: [
      { src: '/shots/wonderla-day.webp', alt: 'The park by day in violet and yellow: a Ferris wheel, a roller coaster, a swing ride and a carousel', caption: 'The park by day' },
      { src: '/shots/wonderla-night.webp', alt: 'The same park at night with its lights on and fireworks in the sky', caption: 'Press “Light it up” and it is night' },
    ],
    clip: { src: 'wonderla-story', alt: 'A giant hand lifts Ajai out of the park and sets down the Tanjora roller coaster', caption: 'Recorded from the site: the hand picks me up, then brings in a ride' },
    parts: [
      { title: 'The wheel', text: 'Every cabin hangs from its own point on the rim. The script works out each cabin’s radius and angle and moves it along the circle, so the wheel turns and the cabins stay upright.' },
      { title: 'The little people', text: 'Visitors and carousel horses are rounded strokes placed in 3D and flattened to the page on every frame. They turn like solid things instead of flipping like cards.' },
      { title: 'The rides', text: 'Korneto, Tornado, Fusion, the wave pool and more are lowered in by the giant hand, land with a puff of dust, and start running.' },
    ],
  },
  {
    id: 'township', name: 'Township', tag: 'A to-do list with a town in it', color: '#46b3ae', fg: '#12302f', dark: '#1c5e5b',
    live: 'https://township-five.vercel.app/', code: 'https://github.com/Ajai-Arjun-G/township',
    lead: 'A little voxel town that runs on your to-do list. Tasks are tickets in the kitchen, and serving them earns coins for treats on the shop street.',
    note: 'You need a free account to start a town.',
    bullets: ['Long-term goals grow in the garden', 'A monthly cash pool lives at the bank', 'Every town is private to its owner'],
    made: 'three.js and Supabase, with no build step',
    shots: [
      { src: '/shots/township-kitchen.webp', alt: 'A voxel kitchen on a floating island in the clouds', caption: 'The kitchen, where tasks hang as tickets' },
      { src: '/shots/township-street.webp', alt: 'A street of small voxel shops on a floating island', caption: 'Shop Street, where the coins go' },
    ],
    clip: { src: 'township-day', alt: 'Buses and cars drive along Shop Street as day turns to sunset and then night', caption: 'Recorded from the town: Shop Street from day to night' },
    parts: [
      { title: 'Every town is private', text: 'The database itself checks that you can only read and change your own town, and a change on your phone shows up on your laptop.' },
      { title: 'Made of cubes', text: 'Every model is built in code out of small blocks. The icons in the panels are the same models, photographed once when the page opens.' },
      { title: 'Rules in one place', text: 'Every number in the game lives in one file of pure functions with its own tests, separate from the 3D town that shows the result.' },
    ],
  },
  {
    id: 'your-sky', name: 'Your sky', tag: 'A gentler address book', color: '#0b1433', fg: '#eaf2ff', dark: '#0b1433',
    live: 'https://your-sky.vercel.app',
    lead: 'The people in your life, as stars. Stay in touch and they shine. Go quiet and they fade.',
    note: 'There is a sample sky to look around without signing in.',
    bullets: ['Seventeen constellations through the year', 'A guided walk to whoever needs you', 'Being in touch sends light to their star'],
    made: 'SVG, plain JavaScript and Supabase',
    shots: [
      { src: '/shots/your-sky.webp', alt: 'The constellation Sagittarius, with a made-up person’s name at each star', caption: 'The sample sky in December. These people are made up' },
      { src: '/shots/your-sky-walk.webp', alt: 'The camera close to one star, with a note about when you last spoke', caption: 'The walk, visiting one star at a time' },
    ],
    clip: { src: 'your-sky-walk', alt: 'The camera flies from star to star, stopping at each person with a note about them', caption: 'Recorded from the sample sky: the walk to whoever needs you. The people are made up' },
    parts: [
      { title: 'How a star fades', text: 'You choose how often you want to be in touch. Until that time has passed, silence costs nothing. After that the light slowly halves, and getting in touch wins back part of what is missing.' },
      { title: 'One continuous sky', text: 'There are no separate screens. A camera flies between stars, and the figure, the star field and the clouds behind it move at different speeds to give depth.' },
      { title: 'Why plans fell through', text: 'When something you planned doesn’t happen, you can write down why. The next time you visit that star, it reminds you.' },
    ],
  },
];
// Still sketches.
export const sketches = [
  { name: 'Carbon footprint', text: 'Trips and appliances, counted in kilos of CO₂.' },
  { name: 'Cinema hall of fame', text: 'A shrine to favourite films.' },
  { name: 'Where the money went', text: 'Statements in, a river of spending out.' },
];

// Wonderla, in the words Ajai wrote on the site itself. Pictures: public/real/ride-<id>.webp.
export const rides = {
  top: [
    { id: 'maverick', name: 'Maverick', text: 'It spins you a full 360 degrees while you’re also rotating along an axis. My colleagues hated me for taking them on it. I loved it. It’s the best ride out there, and I’d 100% recommend it.' },
    { id: 'kite', name: 'Kite Flyer', text: 'You are strapped in lying down. Close your eyes and it’s like you’re flying out in the sky. Not too fast, not too slow. They got it perfectly right.' },
    { id: 'freestyler', name: 'Freestyler', text: 'This one is also a pretty good second. I’d pick it over the roller coaster.' },
    { id: 'tanjora', name: 'Tanjora', text: 'The roller coaster. There is a big line for it, and honestly, it felt a little short.' },
  ],
  land: [
    { id: 'techno', name: 'Techno Jump', text: 'You sit at the end of an arm, like an octopus, and go round fast while it keeps going up and down.' },
    { id: 'towers', name: 'Drop Zone, G Fall & Spin Mill', text: 'The best part is hanging at the top while they are still seating people at the bottom.' },
    { id: 'sights', name: 'Sky Wheel, Sky Rail & Insanity', text: 'Sky Rail is very slow. I regretted that one. Insanity was closed for works.' },
  ],
  water: [
    { id: 'wondersplash', name: 'Wonder Splash', text: 'The land rides were so crowded that we really did the water rides first.' },
    { id: 'droploop', name: 'Drop Loop', text: 'You stand in a capsule, the floor opens, and you fall almost straight down into a loop.' },
    { id: 'vertical', name: 'Vertical Fall', text: 'Stay straight and on your back. If you bend forward, the water goes up your nose.' },
    { id: 'korneto', name: 'Korneto', text: 'You slide down, swing around the giant funnel, go a little bit more, and then fall into the pool.' },
    { id: 'tornado', name: 'Tornado', text: 'Round and round through the tunnels, and then one big splash.' },
    { id: 'fusion', name: 'Fusion Slide & Screw', text: 'I did Fusion Slide with a colleague and it was very fun. Then the corkscrew one, which they call Screw.' },
    { id: 'pool', name: 'Wave Pool', text: 'You get a big wave and it crashes on you. You can float around even if you can’t swim.' },
  ],
};
// Township's four places, and what its own rules make of a few everyday tasks (public/rules.js in its repository).
export const places = [
  { id: 'kitchen', name: 'The Kitchen', text: 'Today’s tasks hang here as tickets. Tick one off and it goes out as a dish.' },
  { id: 'street', name: 'Shop Street', text: 'Where the coins go: Patty & Pop, Bun Rush, Crumb & Kettle and the other shops sell treats you give yourself.' },
  { id: 'garden', name: 'Long-term Goals', text: 'Slow dishes. Pick a plot, start something slow, and tap it to log progress.' },
  { id: 'bank', name: 'Cash Pool', text: 'A monthly pool of real money. Finish the day’s tickets and that day’s share is saved. What you miss goes to friends.' },
];
export const tickets = [
  { task: 'Drink water', size: 'Habit', dish: 'Fresh juice', coins: 5 },
  { task: 'Reply to the landlord', size: 'Small', dish: 'Salad', coins: 10 },
  { task: 'Cook dinner', size: 'Regular', dish: 'Lasagne', coins: 20 },
  { task: 'Interview prep', size: 'Big', dish: 'Potato gratin', coins: 35 },
];
export const constellations = [['sagittarius', 'Sagittarius', 'December'], ['taurus', 'Taurus', 'May'], ['leo', 'Leo', 'August'], ['scorpius', 'Scorpius', 'November'], ['cygnus', 'Cygnus', 'Any time'], ['orion', 'Orion', 'Any time']];
