# Published content

One JSON file per page: `content/<group>/<slug>.json`. Groups: `glossary`, `compare`, `answers`.
Only files with `"status": "published"` are built, linked, and listed in the sitemap and `/llms.txt`.

```jsonc
{
  "status": "published",            // or "draft"
  "title": "What is a hook in a video ad?",   // H1, <= 70 chars
  "description": "Meta description, 140-160 chars.",
  "answer": "2-3 sentence direct answer shown first (AEO). Must stand alone.",
  "updated": "2026-11-30",          // date the facts were last checked
  "cover": { "src": "/content/glossary/hook-cover.webp", "alt": "...", "width": 1600, "height": 900 },  // optional, also the OG image
  "sections": [
    { "heading": "H2 text", "paragraphs": ["..."], "bullets": ["optional"],
      "image": { "src": "/content/...webp", "alt": "...", "width": 1600, "height": 1000, "caption": "optional", "credit": "Photo: Name / Pexels", "creditUrl": "https://..." } }
  ],
  "table": { "columns": ["", "A", "B"], "rows": [["Row", "x", "y"]] },   // optional (compare pages)
  "faq": [{ "q": "...", "a": "..." }],
  "sources": [{ "label": "Meta Ad Library", "url": "https://..." }],
  "related": ["glossary/ugc", "answers/how-to-find-winning-facebook-ads"]  // group/slug
}
```

Images live in `public/content/<group>/` as WebP, max 1600px wide. Stock photos (Pexels, Pixabay) need `credit` and `creditUrl`; screenshots and AI illustrations need only `alt`.
