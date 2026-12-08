import Category from '../models/Category.model.js';
import Product from '../models/Product.model.js';
import Deal from '../models/Deal.model.js';
import Drink from '../models/Drink.model.js';

const slugify = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

// GET /api/seo/sitemap.xml — Dynamic XML sitemap from live MongoDB menu
export const getDynamicSitemap = async (req, res) => {
  try {
    const baseUrl = (
      process.env.FRONTEND_URL ||
      `${req.protocol}://${req.get('host')}`
    ).replace(/\/+$/, '');

    const [categories, products, deals, drinks] = await Promise.all([
      Category.find({ isActive: true }).select('slug updatedAt').lean(),
      Product.find({ isAvailable: { $ne: false } })
        .select('slug name updatedAt')
        .lean(),
      Deal.find({ isActive: true }).select('slug name updatedAt').lean(),
      Drink.find({ isAvailable: { $ne: false } })
        .select('name updatedAt')
        .lean(),
    ]);

    const today = new Date().toISOString().split('T')[0];

    const urls = [
      { loc: `${baseUrl}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/about`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
      { loc: `${baseUrl}/category/deals`, lastmod: today, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/category/drinks`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    ];

    categories.forEach((c) => {
      if (!c.slug) return;
      urls.push({
        loc: `${baseUrl}/category/${c.slug}`,
        lastmod: (c.updatedAt ? new Date(c.updatedAt) : new Date()).toISOString().split('T')[0],
        changefreq: 'weekly',
        priority: '0.8',
      });
    });

    products.forEach((p) => {
      const slug = p.slug || slugify(p.name);
      if (!slug) return;
      urls.push({
        loc: `${baseUrl}/menu/${slug}`,
        lastmod: (p.updatedAt ? new Date(p.updatedAt) : new Date()).toISOString().split('T')[0],
        changefreq: 'weekly',
        priority: '0.8',
      });
    });

    deals.forEach((d) => {
      const slug = d.slug || slugify(d.name);
      if (!slug) return;
      urls.push({
        loc: `${baseUrl}/deals/${slug}`,
        lastmod: (d.updatedAt ? new Date(d.updatedAt) : new Date()).toISOString().split('T')[0],
        changefreq: 'daily',
        priority: '0.85',
      });
    });

    drinks.forEach((dr) => {
      const slug = slugify(dr.name);
      if (!slug) return;
      urls.push({
        loc: `${baseUrl}/drinks/${slug}`,
        lastmod: (dr.updatedAt ? new Date(dr.updatedAt) : new Date()).toISOString().split('T')[0],
        changefreq: 'weekly',
        priority: '0.7',
      });
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    return res.status(200).send(xml);
  } catch (error) {
    console.error('Dynamic Sitemap Error:', error);
    return res.status(500).send('Error generating sitemap');
  }
};
