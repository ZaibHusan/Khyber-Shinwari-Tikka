export const SITE_NAME = 'Raees Khan Khyber Shinwari Tikka';
export const SITE_ALTERNATE_NAMES = [
  'Khyber Shinwari Tikka',
  'Raees Khan Shinwari',
  'Shinwari Tikka',
  'Khyber Shinwari Peshawar',
];
export const DEFAULT_CITY = 'Peshawar';
export const DEFAULT_REGION = 'Khyber Pakhtunkhwa';
export const DEFAULT_COUNTRY = 'PK';
export const DEFAULT_STREET_ADDRESS =
  'Shakeel Plaza, University Rd, Opposite Islamia College, Wahidabad, Rahat Abad';
export const DEFAULT_ADDRESS =
  'Shakeel Plaza, University Rd, Opposite Islamia College, Wahidabad, Rahat Abad, Peshawar, 25000';
export const DEFAULT_PHONE = '+92-333-9585884';
export const DEFAULT_IMAGE = '/images/shinwari-karahi-feast.jpg';

export function getSiteOrigin() {
  const envUrl = import.meta.env.VITE_SITE_URL;
  if (envUrl) return String(envUrl).replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://shinwaritikka.com';
}

export function toAbsoluteUrl(pathOrUrl = '/') {
  if (!pathOrUrl) return getSiteOrigin();
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin = getSiteOrigin();
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${cleanPath}`;
}

export function slugifyText(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getDrinkSlug(drink) {
  if (!drink) return '';
  if (drink.slug) return drink.slug;
  return slugifyText(drink.name || drink._id || 'drink');
}

export function getItemSeoPath(item) {
  if (!item) return '/';
  const raw = item.raw || item;
  const type = item.itemType || (raw.itemsIncluded ? 'deal' : raw.variants?.[0]?.size ? 'drink' : 'product');

  if (type === 'deal') {
    const slug = raw.slug || slugifyText(raw.name || item.title);
    return `/deals/${slug}`;
  }
  if (type === 'drink') {
    const slug = getDrinkSlug(raw);
    return `/drinks/${slug}`;
  }
  const slug = raw.slug || slugifyText(raw.name || item.title);
  return `/menu/${slug}`;
}

export function getCategorySeoPath(category) {
  if (!category) return '/';
  const slug = category.slug || slugifyText(category.name);
  return `/category/${slug}`;
}

const DAY_MAP = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

export function buildOpeningHoursSpec(businessHours) {
  const openTime = businessHours?.openTime || '12:00';
  const closeTime = businessHours?.closeTime || '23:59';
  const openDays =
    Array.isArray(businessHours?.openDays) && businessHours.openDays.length > 0
      ? businessHours.openDays
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: openDays.map((d) => DAY_MAP[d] || d),
      opens: openTime,
      closes: closeTime,
    },
  ];
}

export function buildRestaurantSchema(settings) {
  const origin = getSiteOrigin();
  const phone = settings?.phone || DEFAULT_PHONE;
  const activeZones = (settings?.deliveryZones || []).filter(
    (z) => z.isActive !== false && z.areaName
  );

  const schema = {
    '@context': 'https://schema.org',
    '@type': ['Restaurant', 'LocalBusiness'],
    '@id': `${origin}/#restaurant`,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAMES,
    description:
      'Raees Khan Khyber Shinwari Tikka on University Road, Opposite Islamia College (Shakeel Plaza), Peshawar — authentic Mutton Karahi Peshawar, Shinwari Tikka, Mutton Gunderii, Chicken BBQ & Kabli Pulao.',
    url: origin,
    image: toAbsoluteUrl(DEFAULT_IMAGE),
    logo: toAbsoluteUrl('/images/logo.png'),
    telephone: phone,
    priceRange: 'PKR 500 - 5000',
    servesCuisine: [
      'Pakistani',
      'Pashtun',
      'Peshawari',
      'Shinwari',
      'Mutton Karahi',
      'BBQ',
      'Kabli Pulao',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: DEFAULT_STREET_ADDRESS,
      addressLocality: DEFAULT_CITY,
      addressRegion: DEFAULT_REGION,
      postalCode: '25000',
      addressCountry: DEFAULT_COUNTRY,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 33.9969,
      longitude: 71.4762,
    },
    hasMap:
      'https://maps.google.com/maps/search/shakeel%20plaza%2C%20University%20Rd%2C%20opposite%20to%20islamia%20college%2C%20Wahidabad%20Rahat%20Abad%2C%20Peshawar%2C%2025000%2C%20Pakistan/@33.9969,71.4762,17z?hl=en',
    openingHoursSpecification: buildOpeningHoursSpec(settings?.businessHours),
    hasMenu: `${origin}/#menu`,
    acceptsReservations: false,
    sameAs: [
      'https://web.facebook.com/profile.php?id=100095228325786',
      'https://www.tiktok.com/@khybershinwaritikka1',
      'https://www.instagram.com/khybershinwaritikka1',
    ],
  };

  if (activeZones.length > 0) {
    schema.areaServed = activeZones.map((z) => ({
      '@type': 'Place',
      name: `${z.areaName}, ${DEFAULT_CITY}`,
    }));
  }

  return schema;
}

export function buildWebSiteSchema() {
  const origin = getSiteOrigin();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAMES,
    url: origin,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${origin}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbSchema(crumbs = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: toAbsoluteUrl(crumb.path),
    })),
  };
}

export function buildMenuItemSchema({
  name,
  description,
  image,
  price,
  isAvailable = true,
  categoryName = 'Shinwari Menu',
  urlPath = '/',
}) {
  const absUrl = toAbsoluteUrl(urlPath);
  const absImage = toAbsoluteUrl(image || DEFAULT_IMAGE);

  return {
    '@context': 'https://schema.org',
    '@type': 'MenuItem',
    name,
    description:
      description ||
      `Order ${name} fresh from ${SITE_NAME} on University Road, Peshawar.`,
    image: absImage,
    url: absUrl,
    suitableForDiet: 'https://schema.org/HalalDiet',
    menuAddOn: undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'PKR',
      price: Number(price || 0),
      availability: isAvailable
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: absUrl,
      seller: {
        '@type': 'Restaurant',
        name: SITE_NAME,
      },
    },
    inMenuSection: categoryName
      ? {
          '@type': 'MenuSection',
          name: categoryName,
        }
      : undefined,
  };
}

export function buildCategoryMenuSchema(categoryName, items = [], urlPath = '/') {
  return {
    '@context': 'https://schema.org',
    '@type': 'MenuSection',
    name: categoryName,
    url: toAbsoluteUrl(urlPath),
    hasMenuItem: items.slice(0, 30).map((item) => ({
      '@type': 'MenuItem',
      name: item.title || item.name,
      url: toAbsoluteUrl(getItemSeoPath(item)),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PKR',
        price: Number(item.priceValue || item.price || 0),
      },
    })),
  };
}

export function buildFaqSchema(faqs = []) {
  if (!faqs.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };
}
