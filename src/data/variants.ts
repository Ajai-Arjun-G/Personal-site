// Home page variants. To add one: create src/pages/v/<slug>.astro (copy an existing one), then add a line here.
// `defaultVariant` is what "/" redirects to.
export const variants = [
  { slug: 'notebook', name: 'Notebook', note: 'Post-its on graph paper' },
  { slug: 'gallery', name: 'Gallery', note: 'Walk a wall of framed paintings' },
  { slug: 'corduroy', name: 'Corduroy', note: 'A scroll-driven notebook' },
  { slug: 'notebook-pages', name: 'Pages', note: 'Half notebook, click a page to enter' },
  { slug: 'dots', name: 'Dots', note: 'Dots that become a name' },
  { slug: 'rain', name: 'Rain', note: 'Raindrops on an umbrella' },
] as const;
export const defaultVariant = 'gallery';
