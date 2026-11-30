export type CaseStudy = {
  slug: string;
  product: string;
  category: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  query: string;
  scanned: string;
  metrics: { label: string; value: string }[];
  video: { platform: string; creator: string; views: string; posted: string; hook: string; url: string };
  ads: { page: string; days: number; url: string }[];
  findings: string[];
  play: string[];
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "light-up-christmas-pajamas",
    product: "Light-up Christmas pajamas",
    category: "Seasonal · Apparel",
    title: "A 2.9M-view Reel and 90 running ads behind light-up Christmas pajamas",
    summary: "One search showed a niche heating up two weeks before Black Friday: 24 new Meta ads in 7 days and 14.6M Reel views.",
    image: "/demo/glow-pajama.webp",
    imageAlt: "Short video frame of a light-up Christmas pajama set",
    query: "light up christmas pajamas",
    scanned: "Nov 29, 2026",
    metrics: [
      { label: "Active Meta ads", value: "90" },
      { label: "Stores advertising", value: "31" },
      { label: "New ads, last 7 days", value: "24" },
      { label: "Reel views, 14 days", value: "14.6M" },
    ],
    video: { platform: "Instagram Reels", creator: "Top of 19 Reels", views: "2.9M", posted: "Nov 2026", hook: "RUN to…", url: "/app?q=light%20up%20christmas%20pajamas" },
    ads: [
      { page: "Oldest ad in the niche", days: 123, url: "https://www.facebook.com/ads/library/?q=light%20up%20christmas%20pajamas" },
    ],
    findings: [
      "Ad launches jumped from 0–5 a day to 13 on Nov 27: competitors are scaling into the holiday.",
      "AI scored the top hook 85/100 (curiosity + urgency): a fan niche, the word RUN, and the product shown in the first second.",
      "The oldest ad has run 123 days, so the angle is proven, not a one-week test.",
    ],
    play: [
      "Open on normal pajamas, clap, lights off, glow reveal, then the CTA.",
      "Test three hooks on one body: curiosity reveal, gift reaction, dark-room dance.",
      "Ship before Dec 10 while new ads are still climbing.",
    ],
  },
  {
    slug: "led-dog-collar",
    product: "LED dog collar",
    category: "Pets",
    title: "An LED dog collar Reel hit 16.4M views while one advertiser ran the same ad for 181 days",
    summary: "The Trends scan flagged a selling Reel with 190K likes. Cross-checking Meta showed 15+ active ads from 5 stores.",
    image: "/case/led-dog-collar.jpg",
    imageAlt: "Instagram Reel frame of a dog wearing a glowing LED collar",
    query: "led dog collar",
    scanned: "Nov 30, 2026",
    metrics: [
      { label: "Reel views", value: "16.4M" },
      { label: "Active Meta ads", value: "15+" },
      { label: "Stores advertising", value: "5" },
      { label: "Longest-running ad", value: "181 days" },
    ],
    video: { platform: "Instagram Reels", creator: "@the_pawsandco", views: "16.4M", posted: "Nov 21, 2026", hook: "Comment “LED” if you want it!", url: "https://www.instagram.com/reel/Df_EstsIy3s/" },
    ads: [
      { page: "Shareable Life Tips", days: 181, url: "https://www.facebook.com/ads/library/?id=1974187667317367" },
      { page: "Shareable Life Tips", days: 180, url: "https://www.facebook.com/ads/library/?id=1533656325103544" },
      { page: "Shareable Life Tips", days: 180, url: "https://www.facebook.com/ads/library/?id=1398729308946139" },
    ],
    findings: [
      "A comment-to-get-link CTA drove 2,474 comments, which feeds the algorithm and builds a DM list.",
      "Three variants from one page have run 180+ days: a strong sign the offer is profitable enough to keep.",
      "A second creator (@pawglow.us) reached 3.3M views with a “dog mom, you NEED this” hook in the same week.",
    ],
    play: [
      "Film at dusk so the glow carries the first frame without text.",
      "Use the comment-keyword CTA on organic, then retarget commenters with the paid ad.",
      "Angle on safety at night walks, which the long-running ads lean on.",
    ],
  },
  {
    slug: "kitchen-gadget",
    product: "6-in-1 kitchen gadget",
    category: "Home & kitchen",
    title: "A 6-in-1 kitchen gadget Short passed 3.4M views and the top ad has run 326 days",
    summary: "Twelve stores are advertising the same gadget type. One Short shows the demo-first format that keeps working.",
    image: "/case/kitchen-gadget.jpg",
    imageAlt: "YouTube Short thumbnail of a 6-in-1 kitchen gadget",
    query: "kitchen gadget tool",
    scanned: "Nov 30, 2026",
    metrics: [
      { label: "Short views", value: "3.5M" },
      { label: "Active Meta ads", value: "15+" },
      { label: "Stores advertising", value: "12" },
      { label: "Longest-running ad", value: "326 days" },
    ],
    video: { platform: "YouTube Shorts", creator: "SparkNherd Labs", views: "3.5M", posted: "Nov 16, 2026", hook: "Best Kitchen 6 in 1 Gadget!", url: "https://www.youtube.com/shorts/PN7JJE69pS4" },
    ads: [
      { page: "Beooshop", days: 326, url: "https://www.facebook.com/ads/library/?id=890604223478198" },
      { page: "Bestusly shop", days: 106, url: "https://www.facebook.com/ads/library/?id=2139261523613747" },
    ],
    findings: [
      "A 326-day ad means a crowded but proven market: compete on creative, not on finding the product.",
      "The viral Short has no voiceover. Six quick uses in a row carry the whole video.",
      "47K likes on 3.5M views: broad reach, so pair it with a tighter offer in the paid version.",
    ],
    play: [
      "Open on the most surprising use, not the unboxing.",
      "One use per second for the first six seconds, then the price.",
      "Bundle a second tool to stand apart from the 12 stores already running it.",
    ],
  },
];
