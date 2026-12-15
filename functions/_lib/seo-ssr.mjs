import "../../changelog.js";
import {
  buildJsonLd,
  INDEXABLE_BY_PATH,
  isProductionSeo,
  localizedMessage,
  NOINDEX_DIRECTIVE,
  pageMetadata,
  resolveSeoRoute,
} from "./seo-manifest.mjs";
import { handlePublicProfileSsr } from "./task50-ssr.mjs";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeJsonLd(data) {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

function removeHiddenClass(el) {
  const cls = String(el.getAttribute("class") || "");
  const next = cls
    .split(/\s+/)
    .filter((token) => token && token !== "hidden")
    .join(" ");
  if (next) el.setAttribute("class", next);
  else el.removeAttribute("class");
  el.setAttribute("aria-hidden", "false");
}

function formatBytes(value, lang) {
  const bytes = Number(value) || 0;
  if (bytes <= 0) return localizedMessage("download.unknown", lang) || "未知大小";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(unit === 0 ? 0 : 2)} ${units[unit]}`;
}

function formatReleaseDate(value, lang) {
  const text = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return localizedMessage("download.pending", lang) || "待发布";
  }
  if (lang === "zh-CN") return text;
  try {
    return new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" }).format(
      new Date(`${text}T00:00:00Z`),
    );
  } catch (_) {
    return text;
  }
}

function formatChangelogItemMarkup(text) {
  const source = String(text || "");
  let result = "";
  let cursor = 0;
  const codePattern = /`([^`]+)`/g;
  let match;
  while ((match = codePattern.exec(source))) {
    if (match.index > cursor) result += escapeHtml(source.slice(cursor, match.index));
    result += `<code>${escapeHtml(match[1])}</code>`;
    cursor = match.index + match[0].length;
  }
  if (cursor < source.length) result += escapeHtml(source.slice(cursor));
  return result;
}

function changelogSectionMarkup(label, items) {
  if (!Array.isArray(items) || !items.length) return "";
  return `<section><h3>${escapeHtml(label)}</h3><ul>${items
    .map((item) => `<li>${formatChangelogItemMarkup(item)}</li>`)
    .join("")}</ul></section>`;
}

function renderStaticChangelogHtml(entries) {
  const labels = {
    features: localizedMessage("release.features", "zh-CN") || "新功能",
    improvements: localizedMessage("release.improvements", "zh-CN") || "优化",
    fixes: localizedMessage("release.fixes", "zh-CN") || "修复",
    security: localizedMessage("release.security", "zh-CN") || "安全更新",
  };
  return entries
    .map((entry) => {
      const articleId = `changelog-${encodeURIComponent(entry.build)}`;
      const title = String(entry.title || "")
        .replace(/\bTask\s*\d+[a-z]?\s*/gi, "")
        .replace(/\s*—\s*—\s*/g, " — ")
        .trim() || entry.title;
      return `<article id="${escapeHtml(articleId)}">
    <header class="changelog-entry-header"><time datetime="${escapeHtml(entry.date)}">${escapeHtml(String(entry.date || "").replaceAll("-", "/"))}</time><a href="#${encodeURIComponent(articleId)}" data-changelog-select="${escapeHtml(entry.build)}">v${escapeHtml(entry.version)}</a>
      <button type="button" class="button-ghost" data-copy-version="${escapeHtml(entry.version)}">${escapeHtml(localizedMessage("entitlement.version", "zh-CN") || "复制版本号")}</button></header>
    <div class="changelog-entry-content"><h2>${escapeHtml(title)}</h2><div class="changelog-sections">
      ${changelogSectionMarkup(labels.features, entry.features)}
      ${changelogSectionMarkup(labels.improvements, entry.improvements)}
      ${changelogSectionMarkup(labels.fixes, entry.fixes)}
      ${changelogSectionMarkup(labels.security, entry.security)}
    </div></div>
  </article>`;
    })
    .join("");
}

function renderAndroidArchiveHtml(releases, env = {}) {
  const latestName = String(env?.ANDROID_LATEST_VERSION_NAME || "").trim();
  const latestCode = Number(env?.ANDROID_LATEST_VERSION_CODE || 0);
  const latestSha = String(env?.ANDROID_APK_SHA256 || "").trim().toLowerCase();
  return releases
    .map((entry) => {
      const current =
        latestName === entry.versionName &&
        latestCode === entry.versionCode &&
        latestSha === String(entry.apkSha256 || "").toLowerCase();
      return `<article class="plan-row"><small>Android · ${current ? "当前正式版" : "历史版本"} · ${escapeHtml(entry.releaseDate)}</small>
        <h2>${escapeHtml(entry.versionName)} (${escapeHtml(entry.versionCode)})</h2>
        <p>${escapeHtml(entry.releaseNotes)}</p>${current ? `<a href="/download">前往下载页</a>` : ""}</article>`;
    })
    .join("");
}

function downloadSnapshot(env = {}, lang = "zh-CN") {
  const version = String(env?.ANDROID_LATEST_VERSION_NAME || "").trim();
  const code = Number.parseInt(String(env?.ANDROID_LATEST_VERSION_CODE || "0"), 10);
  const url = String(env?.ANDROID_DOWNLOAD_URL || "/api/app/download").trim() || "/api/app/download";
  const digest = String(env?.ANDROID_APK_SHA256 || "").trim();
  const sha = /^[a-f0-9]{64}$/i.test(digest) ? digest.toLowerCase() : "";
  const fileName = String(env?.ANDROID_APK_FILE_NAME || localizedMessage("download.unavailable", lang) || "").trim();
  const sizeBytes = Number(env?.ANDROID_APK_SIZE_BYTES || 0);
  const knownVersion = Boolean(version && Number.isSafeInteger(code) && code > 0);
  const ready = Boolean(knownVersion && sha && sizeBytes > 0);
  return {
    versionText: knownVersion ? `v${version} (${code})` : (localizedMessage("download.unverified", lang) || "待确认版本"),
    releaseDateText: formatReleaseDate(env?.ANDROID_RELEASE_DATE, lang),
    sizeText: formatBytes(sizeBytes, lang),
    fileNameText: fileName || (localizedMessage("download.unavailable", lang) || "暂无文件名"),
    shaText: sha || (localizedMessage("download.hash", lang) || "待校验值"),
    badgeTone: ready ? "success" : "warning",
    badgeText: ready
      ? (localizedMessage("download.ready", lang) || "可下载")
      : (localizedMessage("download.incomplete", lang) || "暂未就绪"),
    noticeText: sha
      ? (localizedMessage("download.verify", lang) || "下载后可用 SHA-256 校验安装包完整性。")
      : (localizedMessage("download.future", lang) || "当前暂未发布安装包校验值。"),
    url,
  };
}

function buildHeadAdditions(entry, env, prod) {
  const meta = pageMetadata(entry);
  const tags = [];
  if (!prod) {
    tags.push(`<meta name="robots" content="${NOINDEX_DIRECTIVE}" />`);
  }
  tags.push(`<link rel="canonical" href="${escapeHtml(entry.canonical)}" />`);
  for (const alt of entry.alternates) {
    tags.push(`<link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" />`);
  }
  for (const altLocale of meta.ogAlternateLocales) {
    tags.push(`<meta property="og:locale:alternate" content="${escapeHtml(altLocale)}" />`);
  }
  tags.push(`<script type="application/ld+json">${escapeJsonLd(buildJsonLd(entry, env))}</script>`);
  return tags.join("");
}

function rewriteIndexableHtml(response, entry, env, prod) {
  const meta = pageMetadata(entry);
  const lang = entry.lang;
  const routePrefix = lang === "en" || lang === "ja" ? `/${lang}` : "";
  const sectionSelectorByGroup = {
    home: "#publicHome",
    trial: "#trialPage",
    download: "#downloadPage",
    changelog: "#changelogPage",
  };
  const activeSectionSelector = sectionSelectorByGroup[entry.group];
  const entries = Array.isArray(globalThis.WYJ_CHANGELOG) ? globalThis.WYJ_CHANGELOG : [];
  const dl = entry.group === "download" ? downloadSnapshot(env, lang) : null;
  const prefixMap = routePrefix
    ? new Map([
        ["/", routePrefix],
        ["/trial", `${routePrefix}/trial`],
        ["/download", `${routePrefix}/download`],
      ])
    : null;
  const variantByLang = new Map(entry.localeVariants.map((variant) => [variant.lang, variant.path]));

  let rewriter = new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", lang);
        el.setAttribute("data-ssr-route", entry.group);
        el.setAttribute("data-ssr-lang", lang);
      },
    })
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:title"], meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", meta.ogTitle);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", meta.ogDescription);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", meta.twitterDescription);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", meta.ogUrl);
      },
    })
    .on('meta[property="og:locale"]', {
      element(el) {
        el.setAttribute("content", meta.ogLocale);
      },
    })
    .on(
      'link[rel="canonical"], link[rel="alternate"][hreflang], meta[property="og:locale:alternate"], meta[name="robots"], script[type="application/ld+json"]',
      {
        element(el) {
          el.remove();
        },
      },
    )
    .on("head", {
      element(el) {
        el.append(buildHeadAdditions(entry, env, prod), { html: true });
      },
    });

  if (lang !== "zh-CN") {
    rewriter = rewriter.on("[data-msg]", {
      element(el) {
        if (el.tagName === "title" || el.tagName === "meta") return;
        const spec = String(el.getAttribute("data-msg") || "").trim();
        if (!spec) return;
        for (const part of spec.split(/\s+/)) {
          const eq = part.indexOf("=");
          if (eq > 0) {
            const attr = part.slice(0, eq);
            const key = part.slice(eq + 1);
            const value = localizedMessage(key, lang);
            if (value) el.setAttribute(attr, value);
          } else {
            const value = localizedMessage(part, lang);
            if (value) el.setInnerContent(value);
          }
        }
      },
    });
  }

  if (prefixMap) {
    rewriter = rewriter.on('a[href]:not([data-seo-lang])', {
      element(el) {
        const href = el.getAttribute("href");
        if (href && prefixMap.has(href)) {
          el.setAttribute("href", prefixMap.get(href));
        }
      },
    });
  }

  if (entry.localeVariants.length > 1) {
    rewriter = rewriter.on("[data-seo-locale-nav] a[data-seo-lang]", {
      element(el) {
        const targetLang = el.getAttribute("data-seo-lang");
        const targetHref = variantByLang.get(targetLang);
        if (targetHref) el.setAttribute("href", targetHref);
        if (targetLang === lang) el.setAttribute("aria-current", "page");
        else el.removeAttribute("aria-current");
      },
    });
  } else {
    rewriter = rewriter.on("[data-seo-locale-nav]", {
      element(el) {
        el.remove();
      },
    });
  }

  if (activeSectionSelector) {
    rewriter = rewriter.on(activeSectionSelector, {
      element(el) {
        removeHiddenClass(el);
      },
    });
  }

  if (entry.group === "download" && dl) {
    rewriter = rewriter
      .on("#downloadVersion", { element(el) { el.setInnerContent(dl.versionText); } })
      .on("#downloadReleaseDate", { element(el) { el.setInnerContent(dl.releaseDateText); } })
      .on("#downloadApkSize", { element(el) { el.setInnerContent(dl.sizeText); } })
      .on("#downloadApkName", { element(el) { el.setInnerContent(dl.fileNameText); } })
      .on("#downloadSha", { element(el) { el.setInnerContent(dl.shaText); } })
      .on("#downloadStatusBadge", {
        element(el) {
          el.setAttribute("data-tone", dl.badgeTone);
          el.setInnerContent(dl.badgeText);
        },
      })
      .on("#downloadNotice", { element(el) { el.setInnerContent(dl.noticeText); } })
      .on("#downloadMainBtn, #downloadSecondaryBtn", {
        element(el) {
          el.setAttribute("href", dl.url);
        },
      });
  }

  if (entry.group === "changelog" && entries.length) {
    rewriter = rewriter
      .on("#changelogCurrentVersion", {
        element(el) {
          el.setInnerContent(`v${entries[0].version}`);
        },
      })
      .on("#changelogList", {
        element(el) {
          el.setInnerContent(renderStaticChangelogHtml(entries), { html: true });
        },
      });
  }

  return rewriter.transform(response);
}

function rewriteNoindexHtml(response, route, url, env) {
  let rewriter = new HTMLRewriter()
    .on('link[rel="canonical"], link[rel="alternate"][hreflang], meta[name="robots"], script[type="application/ld+json"]', {
      element(el) {
        el.remove();
      },
    })
    .on("head", {
      element(el) {
        el.append(`<meta name="robots" content="${NOINDEX_DIRECTIVE}" />`, { html: true });
      },
    });

  if (route.ssrRoute === "not-found") {
    rewriter = rewriter.on("title", {
      element(el) {
        el.setInnerContent("Aeris · 404");
      },
    });
  } else if (route.ssrRoute === "status") {
    rewriter = rewriter
      .on("html", {
        element(el) {
          el.setAttribute("data-ssr-route", "status");
        },
      })
      .on("title", {
        element(el) {
          el.setInnerContent(localizedMessage("seo.statusTitle", "zh-CN") || "Aeris · 系统运行状态");
        },
      })
      .on("#statusPage", {
        element(el) {
          removeHiddenClass(el);
        },
      });
  } else if (route.ssrRoute === "changelog") {
    const view = url.searchParams.get("view");
    const releases = Array.isArray(globalThis.WYJ_ANDROID_RELEASES) ? globalThis.WYJ_ANDROID_RELEASES : [];
    rewriter = rewriter
      .on("html", {
        element(el) {
          el.setAttribute("data-ssr-route", "changelog");
        },
      })
      .on("#changelogPage", {
        element(el) {
          removeHiddenClass(el);
        },
      })
      .on("[data-seo-locale-nav]", {
        element(el) {
          el.remove();
        },
      });
    if (view === "android" && releases.length) {
      rewriter = rewriter
        .on("#changelogList", {
          element(el) {
            el.setAttribute("class", "changelog-list hidden");
          },
        })
        .on("#productUpdates", {
          element(el) {
            removeHiddenClass(el);
            el.setInnerContent(renderAndroidArchiveHtml(releases, env), { html: true });
          },
        });
    }
  }

  return rewriter.transform(response);
}

function notFoundHtmlResponse(method) {
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="${NOINDEX_DIRECTIVE}" />
  <title>Aeris · 404</title>
  <link rel="icon" href="/favicon.ico" />
  <link rel="stylesheet" href="/styles.css" />
  <link rel="stylesheet" href="/design-system.css" />
  <link rel="stylesheet" href="/public-experience.css" />
</head>
<body class="policy-document">
  <header class="policy-nav">
    <a href="/">Aeris</a>
    <nav aria-label="公开导航">
      <a href="/">首页</a>
      <a href="/trial">免费试用</a>
      <a href="/download">下载 Android</a>
      <a href="/changelog">更新日志</a>
    </nav>
  </header>
  <main class="policy-article">
    <h1>页面不存在 (404)</h1>
    <p>你访问的地址没有对应的公开页面。请返回 Aeris 首页继续浏览。</p>
    <p><a href="/">返回 Aeris 首页</a></p>
  </main>
</body>
</html>`;
  return new Response(method === "HEAD" ? null : html, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Robots-Tag": NOINDEX_DIRECTIVE,
    },
  });
}

async function loadIndexShellFallback(request, env) {
  if (typeof env?.ASSETS?.fetch !== "function") return null;
  try {
    const assetUrl = new URL("/index.html", request.url);
    return await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET" }));
  } catch (_) {
    return null;
  }
}

export async function handleSeoRequest(context) {
  const request = context.request;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return null;

  const url = new URL(request.url);
  const route = resolveSeoRoute(url.pathname, url.searchParams, url.search);
  const prod = isProductionSeo(request, context.env);

  if (route.kind === "redirect") {
    const headers = new Headers({
      Location: route.location,
      "Cache-Control": prod ? "public, max-age=300" : "no-store",
    });
    if (!prod) headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    return new Response(null, { status: 301, headers });
  }
  return null;
}

function withNoindexHeaderIfNeeded(response, prod) {
  if (prod || response.headers.has("X-Robots-Tag")) return response;
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
  const nullBodyStatus = response.status === 204 || response.status === 205 || response.status === 304;
  return new Response(nullBodyStatus ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function applySeoResponse(context, response) {
  const request = context.request;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const prod = isProductionSeo(request, context.env);
  const isApi = url.pathname.startsWith("/api/");

  if (isApi) {
    const headers = new Headers(response.headers);
    if (!headers.has("X-Robots-Tag")) headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (method !== "GET" && method !== "HEAD") return response;

  const route = resolveSeoRoute(url.pathname, url.searchParams, url.search);
  const contentType = String(response.headers.get("Content-Type") || "").toLowerCase();

  if (route.kind === "system") {
    return withNoindexHeaderIfNeeded(response, prod);
  }

  if (route.kind === "not-found") {
    const isStaticAssetPath = /\.(?:css|m?js|png|jpe?g|gif|webp|svg|ico|woff2?|json|webmanifest|txt|xml|map|apk)$/i.test(
      url.pathname,
    );
    if ((response.ok && !contentType.includes("text/html")) || ((response.status === 304 || response.status === 206) && isStaticAssetPath)) {
      // Static asset (CSS/JS/PNG/ICO/TXT/webmanifest, including 304/206 cache validations) served directly by Pages.
      return withNoindexHeaderIfNeeded(response, prod);
    }
    let notFoundShell = response;
    if (!notFoundShell.ok || !contentType.includes("text/html")) {
      const fallback = await loadIndexShellFallback(request, context.env);
      if (fallback && fallback.ok) notFoundShell = fallback;
    }
    const shellType = String(notFoundShell.headers.get("Content-Type") || "").toLowerCase();
    if (notFoundShell.ok && shellType.includes("text/html")) {
      const transformed = rewriteNoindexHtml(notFoundShell, { ssrRoute: "not-found" }, url, context.env);
      const headers = new Headers(transformed.headers);
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.set("Cache-Control", "no-store, no-transform");
      headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
      return new Response(method === "HEAD" ? null : transformed.body, {
        status: 404,
        headers,
      });
    }
    return notFoundHtmlResponse(method);
  }

  // Root / and /index.html must keep exact static bytes to preserve sw.js Task26 publication integrity.
  if (url.pathname === "/" || route.kind === "root-alias") {
    return withNoindexHeaderIfNeeded(response, prod);
  }

  if (["/terms", "/privacy", "/security-privacy"].includes(url.pathname)) {
    const headers = new Headers(response.headers);
    if (!headers.has("X-Robots-Tag")) headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (route.kind === "public-profile" && route.mode === "rss") {
    return handlePublicProfileSsr(context, response, route, url, prod);
  }

  let htmlResponse = response;
  if ((!htmlResponse.ok || !contentType.includes("text/html")) && (route.kind === "indexable" || route.kind === "public-noindex" || route.kind === "private-noindex" || route.kind === "share-noindex" || route.kind === "public-profile")) {
    const fallback = await loadIndexShellFallback(request, context.env);
    if (fallback && fallback.ok) htmlResponse = fallback;
  }

  const htmlContentType = String(htmlResponse.headers.get("Content-Type") || "").toLowerCase();
  if (!htmlResponse.ok || !htmlContentType.includes("text/html")) {
    return withNoindexHeaderIfNeeded(htmlResponse, prod);
  }

  if (route.kind === "public-profile") {
    return handlePublicProfileSsr(context, htmlResponse, route, url, prod);
  }

  if (route.kind === "indexable") {
    const transformed = rewriteIndexableHtml(htmlResponse, route.entry, context.env, prod);
    const headers = new Headers(transformed.headers);
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Cache-Control", "no-cache, no-store, must-revalidate, no-transform");
    if (!prod) headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    const body = method === "HEAD" ? null : transformed.body;
    return new Response(body, { status: 200, headers });
  }

  if (route.kind === "share-noindex") {
    const transformed = rewriteNoindexHtml(htmlResponse, route, url, context.env);
    const headers = new Headers(transformed.headers);
    headers.set("Cache-Control", "private, no-store, no-transform");
    headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    return new Response(method === "HEAD" ? null : transformed.body, {
      status: transformed.status,
      headers,
    });
  }

  if (route.kind === "private-noindex" || route.kind === "public-noindex") {
    const transformed = rewriteNoindexHtml(htmlResponse, route, url, context.env);
    const headers = new Headers(transformed.headers);
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set(
      "Cache-Control",
      route.kind === "private-noindex"
        ? "private, no-store, no-transform"
        : "no-cache, no-store, must-revalidate, no-transform",
    );
    headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    return new Response(method === "HEAD" ? null : transformed.body, {
      status: 200,
      headers,
    });
  }

  return htmlResponse;
}
