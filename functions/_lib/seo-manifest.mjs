import { messages } from "../../js/core/messages.js";
import { LANGUAGES } from "../../js/core/locale.js";

export const PRODUCTION_ORIGIN = "https://thewyj.uk";
export const OG_IMAGE_PATH = "/assets/brand/aeris-og.png";
export const NOINDEX_DIRECTIVE = "noindex, nofollow, noarchive, nosnippet";

const OG_LOCALES = Object.freeze({
  "zh-CN": "zh_CN",
  en: "en_US",
  ja: "ja_JP",
});

const INDEXABLE_GROUPS = Object.freeze([
  {
    group: "home",
    basePath: "/",
    titleKey: "shell.title",
    descriptionKey: "shell.description",
    ogDescriptionKey: "shell.preview",
    twitterDescriptionKey: "shell.social",
    xDefaultPath: "/",
    variants: [
      { lang: "zh-CN", path: "/" },
      { lang: "en", path: "/en" },
      { lang: "ja", path: "/ja" },
    ],
  },
  {
    group: "trial",
    basePath: "/trial",
    titleKey: "seo.trialTitle",
    descriptionKey: "seo.trialDescription",
    ogDescriptionKey: "seo.trialDescription",
    twitterDescriptionKey: "seo.trialDescription",
    xDefaultPath: "/trial",
    variants: [
      { lang: "zh-CN", path: "/trial" },
      { lang: "en", path: "/en/trial" },
      { lang: "ja", path: "/ja/trial" },
    ],
  },
  {
    group: "download",
    basePath: "/download",
    titleKey: "seo.downloadTitle",
    descriptionKey: "seo.downloadDescription",
    ogDescriptionKey: "seo.downloadDescription",
    twitterDescriptionKey: "seo.downloadDescription",
    xDefaultPath: "/download",
    variants: [
      { lang: "zh-CN", path: "/download" },
      { lang: "en", path: "/en/download" },
      { lang: "ja", path: "/ja/download" },
    ],
  },
  {
    group: "changelog",
    basePath: "/changelog",
    titleKey: "seo.changelogTitle",
    descriptionKey: "seo.changelogDescription",
    ogDescriptionKey: "seo.changelogDescription",
    twitterDescriptionKey: "seo.changelogDescription",
    xDefaultPath: null,
    variants: [
      { lang: "zh-CN", path: "/changelog" },
    ],
  },
]);

export const INDEXABLE_ENTRIES = Object.freeze(
  INDEXABLE_GROUPS.flatMap((group) => {
    const alternates = group.variants.length > 1
      ? [
          ...group.variants.map((variant) => ({
            hreflang: variant.lang,
            href: `${PRODUCTION_ORIGIN}${variant.path}`,
          })),
          ...(group.xDefaultPath
            ? [{ hreflang: "x-default", href: `${PRODUCTION_ORIGIN}${group.xDefaultPath}` }]
            : []),
        ]
      : [];
    return group.variants.map((variant) => Object.freeze({
      group: group.group,
      basePath: group.basePath,
      path: variant.path,
      lang: variant.lang,
      canonical: `${PRODUCTION_ORIGIN}${variant.path}`,
      titleKey: group.titleKey,
      descriptionKey: group.descriptionKey,
      ogDescriptionKey: group.ogDescriptionKey,
      twitterDescriptionKey: group.twitterDescriptionKey,
      alternates: Object.freeze(alternates),
      localeVariants: Object.freeze(group.variants),
    }));
  }),
);

export const INDEXABLE_BY_PATH = new Map(
  INDEXABLE_ENTRIES.map((entry) => [entry.path, entry]),
);

export const NON_INDEXABLE_PUBLIC_PATHS = Object.freeze(new Set([
  "/status",
  "/terms",
  "/privacy",
  "/extension-privacy",
  "/security-privacy",
  "/login",
  "/register",
  "/forgot-password",
  "/transfer",
]));

export const AUTH_REQUIRED_PATHS = Object.freeze(new Set([
  "/select",
  "/language",
  "/language/english",
  "/language/japanese",
  "/curriculum",
  "/tools",
  "/tools/workflows",
  "/finance",
  "/account",
  "/developer",
  "/knowledge",
  "/profile",
  "/recharge",
  "/admin",
  "/clipboard",
]));

const SHARE_ROUTE_RE = /^\/share\/(?:text|file|clipboard|qr|room|workflow|pk)\/[A-Za-z0-9_-]+$/;
const TOOL_ROUTE_RE = /^\/tools\/[a-z0-9-]+$/;
const PUBLIC_PROFILE_RE = /^\/u\/([A-Za-z0-9-]{3,32})$/;
const PUBLIC_BLOG_LIST_RE = /^\/u\/([A-Za-z0-9-]{3,32})\/blog$/;
const PUBLIC_BLOG_POST_RE = /^\/u\/([A-Za-z0-9-]{3,32})\/blog\/([A-Za-z0-9-]{2,80})$/;
const PUBLIC_RSS_RE = /^\/u\/([A-Za-z0-9-]{3,32})\/rss\.xml$/;

export const ROUTE_WHITELIST_SUMMARY = Object.freeze({
  indexable: INDEXABLE_ENTRIES.map((entry) => ({
    path: entry.path,
    group: entry.group,
    lang: entry.lang,
    canonical: entry.canonical,
  })),
  publicNoindex: [
    "/status",
    "/terms",
    "/privacy",
    "/extension-privacy",
    "/security-privacy",
    "/login",
    "/register",
    "/forgot-password",
    "/transfer",
    "/changelog?view=android",
    "/changelog?view=roadmap",
    "/share/text/:id",
    "/share/file/:id",
    "/share/clipboard/:code",
    "/share/qr/:id",
    "/share/room/:id",
    "/share/workflow/:id",
    "/share/pk/:id",
  ],
  authRequiredNoindex: [
    ...AUTH_REQUIRED_PATHS,
    "/tools/:tool_id",
    "/api/*",
  ],
});

export function isProductionSeo(request, env = {}) {
  const envName = String(env?.WYJ_ENVIRONMENT || "").trim().toLowerCase();
  if (envName !== "production") return false;
  try {
    return new URL(request.url).hostname.toLowerCase() === "thewyj.uk";
  } catch (_) {
    return false;
  }
}

export function localizedMessage(key, lang) {
  const entry = Object.hasOwn(messages, key) ? messages[key] : null;
  if (!entry) return "";
  const index = LANGUAGES.indexOf(lang);
  return entry[index >= 0 ? index : 0] || entry[0] || "";
}

export function pageMetadata(entry) {
  const title = localizedMessage(entry.titleKey, entry.lang);
  const description = localizedMessage(entry.descriptionKey, entry.lang);
  const ogDescription = localizedMessage(entry.ogDescriptionKey, entry.lang);
  const twitterDescription = localizedMessage(entry.twitterDescriptionKey, entry.lang);
  const ogLocale = OG_LOCALES[entry.lang] || "zh_CN";
  const ogAlternateLocales = entry.localeVariants
    .filter((variant) => variant.lang !== entry.lang)
    .map((variant) => OG_LOCALES[variant.lang])
    .filter(Boolean);
  return {
    title,
    description,
    ogTitle: title,
    ogDescription,
    twitterTitle: title,
    twitterDescription,
    ogUrl: entry.canonical,
    ogLocale,
    ogAlternateLocales,
  };
}

export function buildJsonLd(entry, env = {}) {
  const meta = pageMetadata(entry);
  if (entry.group === "home") {
    return {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Aeris",
      url: entry.canonical,
      inLanguage: entry.lang,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Web, Android 11+",
      description: meta.description,
    };
  }
  if (entry.group === "download") {
    const versionName = String(env?.ANDROID_LATEST_VERSION_NAME || "").trim();
    const versionCode = Number.parseInt(String(env?.ANDROID_LATEST_VERSION_CODE || "0"), 10);
    const releaseDate = String(env?.ANDROID_RELEASE_DATE || "").trim();
    const downloadUrl = String(env?.ANDROID_DOWNLOAD_URL || "").trim();
    const schema = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Aeris",
      url: entry.canonical,
      inLanguage: entry.lang,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Android 11 / API 30+",
      description: meta.description,
      downloadUrl: downloadUrl.startsWith("https://")
        ? downloadUrl
        : `${PRODUCTION_ORIGIN}/api/app/download`,
    };
    if (versionName && Number.isSafeInteger(versionCode) && versionCode > 0) {
      schema.softwareVersion = versionName;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
      schema.datePublished = releaseDate;
    }
    return schema;
  }
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: meta.title,
    url: entry.canonical,
    inLanguage: entry.lang,
    description: meta.description,
    isPartOf: {
      "@type": "WebSite",
      name: "Aeris",
      url: `${PRODUCTION_ORIGIN}/`,
    },
  };
}

function classifyNormalizedRoute(pathname, searchParams) {
  if (pathname === "/index.html") {
    return {
      kind: "root-alias",
      entry: INDEXABLE_BY_PATH.get("/"),
    };
  }
  if (pathname === "/changelog" && searchParams?.has("view")) {
    return { kind: "public-noindex", ssrRoute: "changelog", path: pathname };
  }
  const indexable = INDEXABLE_BY_PATH.get(pathname);
  if (indexable) {
    return { kind: "indexable", entry: indexable };
  }
  if (NON_INDEXABLE_PUBLIC_PATHS.has(pathname)) {
    const ssrRoute = pathname === "/status" ? "status" : "";
    return { kind: "public-noindex", ssrRoute, path: pathname };
  }
  if (SHARE_ROUTE_RE.test(pathname)) {
    return { kind: "share-noindex", path: pathname };
  }
  if (AUTH_REQUIRED_PATHS.has(pathname) || TOOL_ROUTE_RE.test(pathname)) {
    return { kind: "private-noindex", path: pathname };
  }
  const rssMatch = PUBLIC_RSS_RE.exec(pathname);
  if (rssMatch) {
    return { kind: "public-profile", mode: "rss", handle: rssMatch[1], path: pathname };
  }
  const postMatch = PUBLIC_BLOG_POST_RE.exec(pathname);
  if (postMatch) {
    return { kind: "public-profile", mode: "post", handle: postMatch[1], slug: postMatch[2], path: pathname };
  }
  const blogMatch = PUBLIC_BLOG_LIST_RE.exec(pathname);
  if (blogMatch) {
    return { kind: "public-profile", mode: "blog", handle: blogMatch[1], path: pathname };
  }
  const profileMatch = PUBLIC_PROFILE_RE.exec(pathname);
  if (profileMatch) {
    return { kind: "public-profile", mode: "profile", handle: profileMatch[1], path: pathname };
  }
  return null;
}

export function resolveSeoRoute(pathname, searchParams, search = "") {
  if (pathname === "/robots.txt" || pathname === "/sitemap.xml" || pathname.startsWith("/api/")) {
    return { kind: "system", path: pathname };
  }
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const stripped = pathname.replace(/\/+$/, "") || "/";
    if (classifyNormalizedRoute(stripped, searchParams)) {
      return {
        kind: "redirect",
        location: `${stripped}${search || ""}`,
      };
    }
  }
  const matched = classifyNormalizedRoute(pathname, searchParams);
  if (matched) return matched;
  return { kind: "not-found", path: pathname };
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function buildSitemapXml(dynamicEntries = []) {
  const urls = INDEXABLE_ENTRIES.map((entry) => {
    const links = entry.alternates
      .map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}" />`,
      )
      .join("\n");
    return [
      "  <url>",
      `    <loc>${escapeXml(entry.canonical)}</loc>`,
      ...(links ? [links] : []),
      "  </url>",
    ].join("\n");
  });

  for (const item of Array.isArray(dynamicEntries) ? dynamicEntries : []) {
    if (!item?.path) continue;
    urls.push([
      "  <url>",
      `    <loc>${escapeXml(`${PRODUCTION_ORIGIN}${item.path}`)}</loc>`,
      ...(item.lastmod ? [`    <lastmod>${escapeXml(item.lastmod)}</lastmod>`] : []),
      "  </url>",
    ].join("\n"));
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

export function buildRobotsTxt(isProduction) {
  const lines = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
  ];
  if (isProduction) {
    lines.push("", `Sitemap: ${PRODUCTION_ORIGIN}/sitemap.xml`);
  }
  return `${lines.join("\n")}\n`;
}
