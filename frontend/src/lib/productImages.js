const productImages = {
  'woody-essence': '/images/woody-essence.jpg',
  'ocean-fresh': '/images/ocean-fresh.jpg',
  'noir-oriental': '/images/noir-oriental.jpg',
  'sport-dynamic': '/images/sport-dynamic.jpg',
  'woody-leather': '/images/woody-leather.jpg',
  'fresh-marine': '/images/fresh-marine.jpg',
  'oriental-oud': '/images/oriental-oud.jpg',
  'fresh-impact': '/images/fresh-impact.jpg',
};

export function getProductImage(product) {
  return product?.imageUrl || productImages[product?.slug] || null;
}

export const categoryImages = {
  woody: '/images/woody.jpg',
  fresh: '/images/fresh.jpg',
  oriental: '/images/oriental.jpg',
  sporty: '/images/sporty.jpg',
};
