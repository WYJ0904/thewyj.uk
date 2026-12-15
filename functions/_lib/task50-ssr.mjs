import { escapeHtml, renderSafeMarkdown } from "../../js/profile/markdown.js";
import { NOINDEX_DIRECTIVE, OG_IMAGE_PATH, PRODUCTION_ORIGIN } from "./seo-manifest.mjs";
import { buildAuthorRssXml, getPublicPostBundle, getPublicProfileBundle } from "./task50-profile-service.mjs";
import { Task50Error } from "./task50-profile-model.mjs";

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

function formatIsoDate(value) {
  const str = String(value || "").trim();
  if (!str) return "";
  return str.slice(0, 10);
}

function renderProfileHeaderHtml(profile, handle) {
  const base = `/u/${encodeURIComponent(handle)}`;
  const avatar = profile.avatar_url
    ? `<img class="pub-profile-avatar" src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(profile.display_name || handle)}" />`
    : `<span class="pub-profile-avatar-fallback" aria-hidden="true">${escapeHtml((profile.display_name || handle).slice(0, 1).toUpperCase())}</span>`;
  const cover = profile.cover_url
    ? `<div class="pub-profile-cover"><img src="${escapeHtml(profile.cover_url)}" alt="" /></div>`
    : "";
  const website = profile.website_url
    ? `<a class="pub-profile-link" href="${escapeHtml(profile.website_url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${escapeHtml(profile.website_url)}</a>`
    : "";
  const socials = Array.isArray(profile.social_links) && profile.social_links.length
    ? profile.social_links.map((s) => `<a class="pub-profile-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${escapeHtml(s.label)}</a>`).join("")
    : "";
  const rss = profile.show_rss
    ? `<a class="pub-profile-link" href="${escapeHtml(base)}/rss.xml">RSS</a>`
    : "";
  return `${cover}
  <header class="pub-profile-hero">
    <div class="pub-profile-identity">
      ${avatar}
      <div>
        <p class="pub-profile-handle">@${escapeHtml(handle)}</p>
        <h1>${escapeHtml(profile.display_name || handle)}</h1>
        ${profile.bio ? `<p class="pub-profile-bio">${escapeHtml(profile.bio)}</p>` : ""}
      </div>
    </div>
    <nav class="pub-profile-nav" aria-label="作者导航">
      <a href="${escapeHtml(base)}">主页</a>
      <a href="${escapeHtml(base)}/blog">文章列表</a>
      ${website}${socials}${rss}
    </nav>
  </header>`;
}

function renderPostCardHtml(post, handle) {
  const href = `/u/${encodeURIComponent(handle)}/blog/${encodeURIComponent(post.slug)}`;
  const tags = Array.isArray(post.tags) && post.tags.length
    ? `<span class="pub-post-tags">${post.tags.map((tag) => `<span>#${escapeHtml(tag)}</span>`).join(" ")}</span>`
    : "";
  return `<article class="pub-post-item${post.is_pinned ? " is-pinned" : ""}">
    <div class="pub-post-meta">
      ${post.is_pinned ? `<span class="pub-pin-badge">置顶</span>` : ""}
      ${post.category ? `<span>${escapeHtml(post.category)}</span>` : ""}
      <time datetime="${escapeHtml(post.published_at)}">${escapeHtml(formatIsoDate(post.published_at))}</time>
      <span>${escapeHtml(post.reading_minutes)} 分钟阅读</span>
    </div>
    <h2><a href="${escapeHtml(href)}">${escapeHtml(post.title)}</a></h2>
    ${post.summary ? `<p class="pub-post-summary">${escapeHtml(post.summary)}</p>` : ""}
    ${tags}
  </article>`;
}

function renderSsrProfilePageHtml(bundle, viewMode) {
  const { profile, posts = [] } = bundle;
  const handle = profile.handle;
  const pinned = posts.filter((p) => p.is_pinned || p.id === profile.pinned_post_id);
  const regular = posts.filter((p) => !pinned.includes(p));
  const ordered = viewMode === "blog" ? posts : [...pinned, ...regular].slice(0, 12);
  const heading = viewMode === "blog" ? "全部文章" : "公开文章";
  const listHtml = ordered.length
    ? `<div class="pub-post-list">${ordered.map((p) => renderPostCardHtml(p, handle)).join("")}</div>`
    : `<p class="pub-empty">暂未公开发布文章。</p>`;
  return `<div class="pub-reader-shell" data-ssr-hydrated="true">
    ${renderProfileHeaderHtml(profile, handle)}
    <section class="pub-posts-section" aria-label="${escapeHtml(heading)}">
      <div class="pub-section-head">
        <h2>${escapeHtml(heading)}</h2>
        ${viewMode === "profile" && posts.length > ordered.length ? `<a href="/u/${encodeURIComponent(handle)}/blog">查看全部 ${posts.length} 篇</a>` : ""}
      </div>
      ${listHtml}
    </section>
  </div>`;
}

function renderSsrArticleHtml(bundle) {
  const { profile, post } = bundle;
  const handle = profile.handle;
  const rendered = renderSafeMarkdown(post.content_md || "");
  const coverHtml = post.cover_url
    ? `<figure class="pub-article-cover"><img src="${escapeHtml(post.cover_url)}" alt="${escapeHtml(post.title)}" /></figure>`
    : "";
  const tagsHtml = Array.isArray(post.tags) && post.tags.length
    ? `<div class="pub-article-tags">${post.tags.map((tag) => `<span>#${escapeHtml(tag)}</span>`).join(" ")}</div>`
    : "";
  return `<div class="pub-reader-shell" data-ssr-hydrated="true">
    <nav class="pub-article-crumb" aria-label="文章导航">
      <a href="/u/${encodeURIComponent(handle)}">@${escapeHtml(handle)}</a>
      <span aria-hidden="true">/</span>
      <a href="/u/${encodeURIComponent(handle)}/blog">Blog</a>
    </nav>
    <article class="pub-article">
      <header class="pub-article-header">
        <div class="pub-post-meta">
          ${post.visibility === "unlisted" ? `<span class="pub-unlisted-badge">仅链接可见</span>` : ""}
          ${post.category ? `<span>${escapeHtml(post.category)}</span>` : ""}
          <time datetime="${escapeHtml(post.published_at)}">发布于 ${escapeHtml(formatIsoDate(post.published_at))}</time>
          ${post.updated_at && formatIsoDate(post.updated_at) !== formatIsoDate(post.published_at) ? `<time datetime="${escapeHtml(post.updated_at)}">更新于 ${escapeHtml(formatIsoDate(post.updated_at))}</time>` : ""}
          <span>${escapeHtml(post.word_count)} 字 · ${escapeHtml(post.reading_minutes)} 分钟阅读</span>
        </div>
        <h1>${escapeHtml(post.title)}</h1>
        ${post.summary ? `<p class="pub-article-lead">${escapeHtml(post.summary)}</p>` : ""}
      </header>
      ${coverHtml}
      <div class="pub-article-body">${rendered.html}</div>
      ${tagsHtml}
    </article>
  </div>`;
}

export async function handlePublicProfileSsr(context, shellResponse, route, url, prod) {
  const { handle, mode, slug } = route;
  const method = context.request.method.toUpperCase();

  // RSS feed (/u/:handle/rss.xml)
  if (mode === "rss") {
    const rss = await buildAuthorRssXml(context.env, handle, url.origin);
    if (rss.status === "redirect") {
      return new Response(null, {
        status: 302,
        headers: {
          Location: `/u/${encodeURIComponent(rss.targetHandle)}/rss.xml`,
          "Cache-Control": "no-store",
          ...(prod ? {} : { "X-Robots-Tag": NOINDEX_DIRECTIVE }),
        },
      });
    }
    if (rss.status !== "ok") {
      return new Response("RSS feed not found", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": NOINDEX_DIRECTIVE },
      });
    }
    const headers = new Headers({
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate, no-transform",
    });
    if (!prod || !rss.indexable) headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
    return new Response(method === "HEAD" ? null : rss.xml, { status: 200, headers });
  }

  let bundle;
  try {
    bundle = mode === "post"
      ? await getPublicPostBundle(context.env, handle, slug)
      : await getPublicProfileBundle(context.env, handle, {
          q: url.searchParams.get("q") || "",
          category: url.searchParams.get("category") || "",
          tag: url.searchParams.get("tag") || "",
        });
  } catch (error) {
    if (error instanceof Task50Error && error.status === 404) {
      return renderPublicNotFoundResponse(shellResponse, method, url, error.message);
    }
    throw error;
  }

  if (bundle.redirected) {
    const suffix = mode === "post"
      ? `/blog/${encodeURIComponent(bundle.slug || slug)}`
      : mode === "blog"
        ? "/blog"
        : "";
    return new Response(null, {
      status: 302,
      headers: {
        Location: `/u/${encodeURIComponent(bundle.target_handle)}${suffix}${url.search || ""}`,
        "Cache-Control": "no-store",
        ...(prod ? {} : { "X-Robots-Tag": NOINDEX_DIRECTIVE }),
      },
    });
  }

  const profile = bundle.profile;
  const post = bundle.post || null;
  const allowIndex = Boolean(
    prod
    && profile.allow_search_index
    && (!post || (post.visibility === "public" && post.allow_search_index)),
  );
  const canonicalPath = mode === "post"
    ? `/u/${encodeURIComponent(profile.handle)}/blog/${encodeURIComponent(post.slug)}`
    : mode === "blog"
      ? `/u/${encodeURIComponent(profile.handle)}/blog`
      : `/u/${encodeURIComponent(profile.handle)}`;
  const canonicalUrl = `${PRODUCTION_ORIGIN}${canonicalPath}`;

  const pageTitle = mode === "post"
    ? `${post.title} — ${profile.display_name || profile.handle} · Aeris`
    : mode === "blog"
      ? `${profile.display_name || profile.handle} 的博客 · Aeris`
      : `${profile.display_name || profile.handle} (@${profile.handle}) · Aeris`;
  const description = mode === "post"
    ? (post.summary || post.title)
    : (profile.bio || `${profile.display_name || profile.handle} 在 Aeris 的公开个人主页`);
  const ogImage = (post?.cover_url || profile.cover_url || profile.avatar_url)
    ? `${PRODUCTION_ORIGIN}${post?.cover_url || profile.cover_url || profile.avatar_url}`
    : `${PRODUCTION_ORIGIN}${OG_IMAGE_PATH}`;

  const jsonLd = mode === "post"
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description,
        url: canonicalUrl,
        datePublished: post.published_at,
        dateModified: post.updated_at || post.published_at,
        author: {
          "@type": "Person",
          name: profile.display_name || profile.handle,
          url: `${PRODUCTION_ORIGIN}/u/${encodeURIComponent(profile.handle)}`,
        },
      }
    : {
        "@context": "https://schema.org",
        "@type": mode === "blog" ? "Blog" : "ProfilePage",
        name: pageTitle,
        description,
        url: canonicalUrl,
        mainEntity: {
          "@type": "Person",
          name: profile.display_name || profile.handle,
          alternateName: `@${profile.handle}`,
          description: profile.bio || undefined,
          url: `${PRODUCTION_ORIGIN}/u/${encodeURIComponent(profile.handle)}`,
        },
      };

  const ssrHtml = mode === "post"
    ? renderSsrArticleHtml(bundle)
    : renderSsrProfilePageHtml(bundle, mode);

  const headExtra = [
    ...(!allowIndex ? [`<meta name="robots" content="${NOINDEX_DIRECTIVE}" />`] : []),
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    ...(profile.show_rss ? [`<link rel="alternate" type="application/rss+xml" title="${escapeHtml(profile.display_name || profile.handle)} RSS" href="${escapeHtml(PRODUCTION_ORIGIN)}/u/${encodeURIComponent(profile.handle)}/rss.xml" />`] : []),
    `<script type="application/ld+json">${escapeJsonLd(jsonLd)}</script>`,
  ].join("");

  const transformed = new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("data-ssr-route", mode === "post" ? "public-post" : "public-profile");
        el.setAttribute("data-ssr-handle", profile.handle);
        if (post?.slug) el.setAttribute("data-ssr-slug", post.slug);
      },
    })
    .on("title", { element(el) { el.setInnerContent(pageTitle); } })
    .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', {
      element(el) { el.setAttribute("content", description); },
    })
    .on('meta[property="og:title"], meta[name="twitter:title"]', {
      element(el) { el.setAttribute("content", pageTitle); },
    })
    .on('meta[property="og:type"]', {
      element(el) { el.setAttribute("content", mode === "post" ? "article" : "profile"); },
    })
    .on('meta[property="og:url"]', {
      element(el) { el.setAttribute("content", canonicalUrl); },
    })
    .on('meta[property="og:image"], meta[name="twitter:image"]', {
      element(el) { el.setAttribute("content", ogImage); },
    })
    .on('link[rel="canonical"], link[rel="alternate"][hreflang], meta[property="og:locale:alternate"], meta[name="robots"], script[type="application/ld+json"]', {
      element(el) { el.remove(); },
    })
    .on("head", {
      element(el) { el.append(headExtra, { html: true }); },
    })
    .on("#publicProfilePage", {
      element(el) {
        removeHiddenClass(el);
        el.setInnerContent(ssrHtml, { html: true });
      },
    })
    .transform(shellResponse);

  const headers = new Headers(transformed.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Cache-Control",
    allowIndex
      ? "no-cache, no-store, must-revalidate, no-transform"
      : "private, no-store, no-transform",
  );
  if (!allowIndex) {
    headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
  }
  return new Response(method === "HEAD" ? null : transformed.body, { status: 200, headers });
}

function renderPublicNotFoundResponse(shellResponse, method, _url, message = "未找到该公开页面") {
  if (!shellResponse || !shellResponse.ok) {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store, no-transform",
        "X-Robots-Tag": NOINDEX_DIRECTIVE,
      },
    });
  }
  const transformed = new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("data-ssr-route", "public-not-found");
      },
    })
    .on("title", { element(el) { el.setInnerContent("Aeris · 内容不可访问"); } })
    .on('link[rel="canonical"], link[rel="alternate"][hreflang], meta[name="robots"], script[type="application/ld+json"]', {
      element(el) { el.remove(); },
    })
    .on("head", {
      element(el) { el.append(`<meta name="robots" content="${NOINDEX_DIRECTIVE}" />`, { html: true }); },
    })
    .on("#publicProfilePage", {
      element(el) {
        removeHiddenClass(el);
        el.setInnerContent(
          `<div class="pub-reader-shell pub-empty-state"><h1>内容不可访问</h1><p>${escapeHtml(message)}</p><p><a href="/">返回 Aeris 首页</a></p></div>`,
          { html: true },
        );
      },
    })
    .transform(shellResponse);

  const headers = new Headers(transformed.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "private, no-store, no-transform");
  headers.set("X-Robots-Tag", NOINDEX_DIRECTIVE);
  return new Response(method === "HEAD" ? null : transformed.body, { status: 404, headers });
}
