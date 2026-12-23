// The real projects. Used by the home page, /projects and each project's own page.
export type Project = {
  id: string; name: string; tag: string; color: string; fg: string; dark: string; live: string; code?: string;
  lead: string; note?: string; bullets: string[]; made: string; credit?: { text: string; href: string };
  shots: { src: string; alt: string; caption: string }[];
  parts: { title: string; text: string }[];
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
    parts: [
      { title: 'Four floating platforms', text: 'The kitchen holds today’s tasks, the garden holds long-term goals, the shop street sells treats you give yourself, and the bank keeps a monthly pool of real money.' },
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
