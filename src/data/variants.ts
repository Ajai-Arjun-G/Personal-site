// The two home page designs. "/" is the dots home (src/pages/index.astro); the gallery lives at /v/gallery.
export const variants = [
  { slug: 'dots', name: 'Dots', note: 'Dots that become a name', href: '/' },
  { slug: 'gallery', name: 'Gallery', note: 'Oil paintings you can step inside', href: '/v/gallery' },
] as const;
