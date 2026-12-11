// Home page variants. To add one: create src/pages/v/<slug>.astro (copy an existing one), then add a line here.
// `defaultVariant` is what "/" redirects to.
export const variants = [
  { slug: 'notebook', name: 'Notebook', note: 'Post-its on graph paper' },
  { slug: 'gallery', name: 'Gallery', note: 'Framed paintings on a wall' },
] as const;
export const defaultVariant = 'gallery';
