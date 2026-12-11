import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer, loadEnv } from 'vite';
import {
  buildAboutPageGraph,
  buildBreadcrumbListJsonLd,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildOpenApiSpec,
  buildTechArticleJsonLd,
  buildWebApiGraph,
  jsonLdScript,
  stripHtml,
} from './geo.mjs';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(projectDir, 'dist');
const manifest = JSON.parse(await fs.readFile(path.join(projectDir, '..', 'api.json'), 'utf8'));
const identity = JSON.parse(await fs.readFile(path.join(projectDir, 'src', 'content', 'identity.json'), 'utf8'));
const about = JSON.parse(await fs.readFile(path.join(projectDir, 'src', 'content', 'about.json'), 'utf8'));
const buildDate = '2026-12-01';
const fileEnv = loadEnv('production', projectDir, '');
const productionHost = process.env.SITE_URL || fileEnv.SITE_URL || 
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) || 
  'https://calendar-api-web.vercel.app';

const siteUrl = new URL(productionHost);
const escapeXml = (value) => 
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
const vite = await createServer({
  root: projectDir,
  server: { middlewareMode: true },
  appType: 'custom',
  mode: 'production',
});

try {
  const { AppContent } = await vite.ssrLoadModule('/src/App.jsx');
  const { CALENDAR_GUIDES } = await vite.ssrLoadModule('/src/content/guidesData.js');

  const mainPages = [
    {
      route: '/',
      file: path.join(distDir, 'index.html'),
      title: 'India Calendar API — Free Indian Holidays REST API',
      description: 'Free, open-source Indian Holiday Calendar REST API for Central and 36 State/UT gazetted holidays, date checks, and HRMS leave automation.'
    },
    {
      route: '/docs',
      file: path.join(distDir, 'docs', 'index.html'),
      title: 'API Documentation & Endpoints — India Calendar API',
      description: 'Comprehensive developer reference for all 5 Indian Calendar REST endpoints, state filters, range queries, and JSON response models.'
    },
    {
      route: '/playground',
      file: path.join(distDir, 'playground', 'index.html'),
      title: 'Interactive API Playground — India Calendar API',
      description: 'Test Indian holiday API queries live in your browser across Central and 36 State/UT calendars with instant cURL and code snippets.'
    },
    {
      route: '/guides',
      file: path.join(distDir, 'guides', 'index.html'),
      title: 'Technical Guides & Architecture — India Calendar API',
      description: 'Authoritative developer guides for Indian gazetted vs restricted holiday rules, HRMS payroll automation, and integration code recipes.'
    },
    {
      route: '/status',
      file: path.join(distDir, 'status', 'index.html'),
      title: 'Service Status & Latency Diagnostics — India Calendar API',
      description: 'Live service health, edge response times, uptime monitoring, and caching diagnostics for the India Calendar API.'
    },
    {
      route: '/about',
      file: path.join(distDir, 'about', 'index.html'),
      aboutGraph: true,
      title: `About ${identity.project.name} — why it exists and who built it`,
      description: about.summary,
    }
  ];

  const guideSeo = {
    'gazetted-vs-restricted-holidays': {
      title: 'GH and RH Holidays: Gazetted vs Restricted Holidays in India',
      description: 'GH means Gazetted Holiday (offices closed); RH means Restricted Holiday (optional). Rules, limits, and every 2026 Central and State list as data.'
    },
    'hrms-payroll-leave-automation': {
      title: 'HRMS Leave & Payroll Holiday Automation — Calendar API',
      description: 'Architect automated holiday syncing, shift scheduling, sandwich leave rule handling, and multi-state compliance using the Calendar API.'
    },
    'quickstart-integration-recipes': {
      title: 'Calendar API Recipes: Node.js, Python & Go — India API',
      description: 'Copy-pasteable code snippets for fetching Indian state holidays, querying date ranges, checking holiday status, and handling timeouts.'
    },
    'rbi-bank-holidays-and-saturday-rules': {
      title: 'RBI Bank Holidays & 2nd/4th Saturday Rules — Calendar API',
      description: 'How banking closures, Section 25 NI Act declarations, and 2nd/4th Saturday rules work in India, with settlement date calculation code.'
    },
    'google-calendar-ical-sync-state-holidays': {
      title: 'Sync State Holidays to Google Calendar & iCal — India API',
      description: 'Why default Google Calendar holiday feeds miss regional Indian state holidays, and how to generate dynamic RFC 5545 iCalendar feeds.'
    }
  };

  const guidePages = CALENDAR_GUIDES.map((g) => ({
    route: `/guides/${g.id}`,
    file: path.join(distDir, 'guides', g.id, 'index.html'),
    title: guideSeo[g.id]?.title || `${g.title} — India Calendar API`,
    description: guideSeo[g.id]?.description || g.summary,
    guide: g,
    breadcrumbLabel: g.title,
    article: buildTechArticleJsonLd({
      guide: g,
      siteName: manifest.name,
      siteUrl: siteUrl.origin,
      buildDate,
      identity,
    }),
  }));

  const breadcrumbLabels = {
    '/docs': 'API Documentation',
    '/playground': 'Playground',
    '/guides': 'Guides',
    '/status': 'Status',
    '/about': 'About',
  };

  const allPages = [...mainPages, ...guidePages];
  let docsBody = '';
  let aboutBody = '';
  const guideBodies = [];

  for (const page of allPages) {
    const body = renderToString(
      React.createElement(MemoryRouter, { initialEntries: [page.route] }, React.createElement(AppContent))
    );

    if (!body.includes('<h1') && !body.includes('<h2')) {
      throw new Error(`Prerender failed: No heading found for route ${page.route}`);
    }

    if (page.route === '/docs') docsBody = stripHtml(body);
    if (page.route === '/about') aboutBody = stripHtml(body);
    if (page.guide) guideBodies.push({ id: page.guide.id, title: page.guide.title, text: stripHtml(body) });

    const canonical = new URL(page.route === '/' ? '' : page.route, siteUrl).href;
    const includeWebApi = page.route === '/' || page.route === '/docs';
    const extraLd = [];
    if (page.aboutGraph) {
      extraLd.push(buildAboutPageGraph({ identity, about, title: page.title }));
    }
    if (page.article) extraLd.push(page.article);
    const crumbLabel = page.breadcrumbLabel || breadcrumbLabels[page.route];
    if (crumbLabel) {
      extraLd.push(buildBreadcrumbListJsonLd({ route: page.route, label: crumbLabel, siteUrl: siteUrl.origin }));
    }

    let html = template
      .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
      .replace(/<title>[^<]*<\/title>/, `<title>${escapeXml(page.title)}</title>`)
      .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeXml(page.description)}" />`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeXml(canonical)}" />`)
      .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeXml(canonical)}" />`)
      .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeXml(page.title)}" />`)
      .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeXml(page.description)}" />`)
      .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeXml(page.title)}" />`)
      .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeXml(page.description)}" />`);

    if (!includeWebApi) {
      html = html.replace(/[ \t]*<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->\n?/, '');
    } else {
      html = html.replace(
        /<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->/,
        `<!--WEBAPI-LD-START-->\n    ${jsonLdScript(buildWebApiGraph({ identity, manifest }))}\n    <!--WEBAPI-LD-END-->`
      );
    }

    if (extraLd.length) {
      const ldScripts = extraLd
        .map((obj) => `  ${jsonLdScript(obj)}`)
        .join('\n');
      html = html.replace('</head>', `${ldScripts}\n  </head>`);
    }

    await fs.mkdir(path.dirname(page.file), { recursive: true });
    await fs.writeFile(page.file, html, 'utf8');
  }

  // 404.html: Vercel serves it with status 404 for any path no file or rewrite matches.
  // noindex, no canonical, and kept out of allPages so it never reaches the sitemap.
  const notFoundBody = renderToString(
    React.createElement(MemoryRouter, { initialEntries: ['/__not-found__'] }, React.createElement(AppContent))
  );
  const notFoundHtml = template
    .replace('<div id="root"></div>', `<div id="root">${notFoundBody}</div>`)
    .replace(/[ \t]*<!--WEBAPI-LD-START-->[\s\S]*?<!--WEBAPI-LD-END-->\n?/, '')
    .replace(/<title>[^<]*<\/title>/, '<title>Page not found — India Public Holidays API</title>')
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, '<meta name="description" content="This page does not exist." />')
    .replace(/\s*<link rel="canonical" href="[^"]*"\s*\/?>/, '')
    .replace(/\s*<meta property="og:url" content="[^"]*"\s*\/?>/, '')
    .replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>');
  await fs.writeFile(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

  // Generate sitemap.xml
  const sitemapEntries = allPages.map((page) => {
    const loc = new URL(page.route === '/' ? '' : page.route, siteUrl).href;
    const priority = page.route === '/' ? '1.0' : page.route.startsWith('/guides/') ? '0.8' : '0.9';
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${buildDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  }).join('\n');

  await fs.writeFile(
    path.join(distDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`,
    'utf8'
  );

  // Generate robots.txt
  await fs.writeFile(
    path.join(distDir, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl.href}sitemap.xml\n`,
    'utf8'
  );

  // Generate GEO artifacts (llms.txt, llms-full.txt, openapi.json)
  await fs.writeFile(
    path.join(distDir, 'llms.txt'),
    buildLlmsTxt({ manifest, guides: CALENDAR_GUIDES, portalUrl: siteUrl.origin, identity }),
    'utf8'
  );
  await fs.writeFile(
    path.join(distDir, 'llms-full.txt'),
    buildLlmsFullTxt({
      manifest,
      guides: CALENDAR_GUIDES,
      portalUrl: siteUrl.origin,
      docsBody,
      guideBodies,
      identity,
      aboutBody,
    }),
    'utf8'
  );
  await fs.writeFile(
    path.join(distDir, 'openapi.json'),
    `${JSON.stringify(buildOpenApiSpec({ manifest, identity }), null, 2)}\n`,
    'utf8'
  );

  console.log(`[prerender] Successfully rendered ${allPages.length} pages; generated dist/sitemap.xml, robots.txt, llms.txt, llms-full.txt & openapi.json.`);
} finally {
  await vite.close();
}
