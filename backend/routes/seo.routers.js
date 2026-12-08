import express from 'express';
import { getDynamicSitemap } from '../controllers/seo.controllers.js';

const seoRouter = express.Router();

seoRouter.get('/sitemap.xml', getDynamicSitemap);

export default seoRouter;
