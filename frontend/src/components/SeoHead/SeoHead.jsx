import { useEffect } from 'react';
import { DEFAULT_IMAGE, SITE_NAME, toAbsoluteUrl } from '../../utils/seo';

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, val]) => {
    el.setAttribute(key, val);
  });
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export default function SeoHead({
  title,
  description,
  canonicalPath = '/',
  image = DEFAULT_IMAGE,
  ogType = 'website',
  noindex = false,
  schemas = [],
}) {
  const fullTitle = title
    ? title.includes(SITE_NAME)
      ? title
      : `${title} | ${SITE_NAME}`
    : `${SITE_NAME} Peshawar | Mutton Karahi, Tikka & Kabli Pulao`;

  const cleanDesc =
    description ||
    'Order authentic Mutton Shinwari Karahi, Mutton Tikka, Mutton Gunderii, Chicken Badami, Chicken BBQ & Kabli Pulao from Raees Khan Khyber Shinwari Tikka at Shakeel Plaza, University Road (Opposite Islamia College), Peshawar.';

  const canonicalUrl = toAbsoluteUrl(canonicalPath);
  const absImage = toAbsoluteUrl(image);
  const robotsValue = noindex ? 'noindex, nofollow' : 'index, follow';

  const serializedSchemas = JSON.stringify(schemas.filter(Boolean));

  useEffect(() => {
    document.title = fullTitle;

    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: cleanDesc,
    });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: robotsValue,
    });

    upsertLink('canonical', canonicalUrl);

    upsertMeta('meta[property="og:site_name"]', {
      property: 'og:site_name',
      content: SITE_NAME,
    });
    upsertMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: fullTitle,
    });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: cleanDesc,
    });
    upsertMeta('meta[property="og:type"]', {
      property: 'og:type',
      content: ogType,
    });
    upsertMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: canonicalUrl,
    });
    upsertMeta('meta[property="og:image"]', {
      property: 'og:image',
      content: absImage,
    });

    upsertMeta('meta[name="twitter:title"]', {
      name: 'twitter:title',
      content: fullTitle,
    });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: cleanDesc,
    });
    upsertMeta('meta[name="twitter:image"]', {
      name: 'twitter:image',
      content: absImage,
    });

    const gscCode = import.meta.env.VITE_GSC_VERIFICATION;
    if (gscCode) {
      upsertMeta('meta[name="google-site-verification"]', {
        name: 'google-site-verification',
        content: gscCode,
      });
    }

    // Remove static fallback & previous route JSON-LD tags and inject current ones
    document.head
      .querySelectorAll('script[data-kst-seo-ld="true"], script[data-kst-static-ld="true"]')
      .forEach((node) => node.remove());

    const parsedSchemas = JSON.parse(serializedSchemas);
    parsedSchemas.forEach((schemaObj) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-kst-seo-ld', 'true');
      script.textContent = JSON.stringify(schemaObj);
      document.head.appendChild(script);
    });

    return () => {
      document.head
        .querySelectorAll('script[data-kst-seo-ld="true"]')
        .forEach((node) => node.remove());
    };
  }, [
    fullTitle,
    cleanDesc,
    robotsValue,
    canonicalUrl,
    ogType,
    absImage,
    serializedSchemas,
  ]);

  return null;
}
