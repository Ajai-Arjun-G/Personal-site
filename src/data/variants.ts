// Home page variants. To add one: create src/pages/v/<slug>.astro (copy an existing one), then add a line here.
// `defaultVariant` is what "/" redirects to.
export const variants = [
  { slug: 'notebook', name: 'Notebook', note: 'Post-its on graph paper' },
  { slug: 'gallery', name: 'Gallery', note: 'Framed paintings on a wall' },
  { slug: 'corduroy', name: 'Corduroy', note: 'A scroll-driven notebook' },
  { slug: 'notebook-pages', name: 'Pages', note: 'Notebook pages, one per project' },
  { slug: 'dots', name: 'Dots', note: 'Dots that become a name' },
  { slug: 'rain', name: 'Rain', note: 'Raindrops on an umbrella' },
  { slug: 'gallery-wall', name: 'Wall', note: 'Walk a wall of framed paintings' },
  { slug: 'notebook-pages-2', name: 'Pages 2', note: 'Half notebook, click a page to enter' },
] as const;
export const defaultVariant = 'gallery';
