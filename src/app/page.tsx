import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Clock,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingDown,
} from "lucide-react";
import { CATEGORY_TREE, OFFER_TYPE_CATALOG } from "@/data/categories";
import { AssistantPanel } from "@/components/AssistantPanel";
import { HeroSmartSearch, NewsletterForm } from "@/components/HomeInteractive";
import { ProductCard } from "@/components/ProductCard";
import { formatExpiryCountdown, formatPkr, formatRelativeTime } from "@/lib/format";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

function SectionHeader({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
}: {
  eyebrow: string;
  title: string;
  href: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
          {eyebrow}
        </span>
        <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
      </div>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-xs font-bold text-ink hover:text-jade-700 transition"
      >
        {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export default async function HomePage() {
  const store = await repoGetCatalogSnapshot();
  const activeOffers = store.offers.filter((o) => o.verificationStatus === "verified");
  const featuredSales = activeOffers.filter((o) => o.isFeaturedSale).slice(0, 4);

  const hottestDeals = queryProducts(
    store.products,
    store.offers,
    { onSaleOnly: true, sort: "best_value", pageSize: 4 },
    store.analytics
  ).items;

  const justAddedDeals = queryProducts(
    store.products,
    store.offers,
    { sort: "newest", pageSize: 4 },
    store.analytics
  ).items;

  const trendingProducts = queryProducts(
    store.products,
    store.offers,
    { sort: "trending", pageSize: 4 },
    store.analytics
  ).items;

  const biggestDrops = queryProducts(
    store.products,
    store.offers,
    { sort: "biggest_drop", pageSize: 4 },
    store.analytics
  ).items;

  const newArrivals = queryProducts(
    store.products,
    store.offers,
    { newArrivalsOnly: true, sort: "newest", pageSize: 4 },
    store.analytics
  ).items;

  const endingSoon = queryProducts(
    store.products,
    store.offers,
    { expiringWithinDays: 5, sort: "ending_soon", pageSize: 4 },
    store.analytics
  ).items;

  const seasonalCollections = [
    {
      name: "Winter '26 Edit",
      brand: "Khaadi",
      desc: "Warm slub khaddar & woven wool shawls up to 40% off.",
      href: "/brands/khaadi",
      bg: "#F4E7E1",
      accent: "#B5432A",
    },
    {
      name: "Velvet & Shawl '26",
      brand: "Sana Safinaz",
      desc: "Newly unveiled festive silk-velvet pret & embroidered shawls.",
      href: "/brands/sana-safinaz",
      bg: "#EFE8EE",
      accent: "#4A2C40",
    },
    {
      name: "Street Winter '26",
      brand: "Outfitters",
      desc: "400GSM fleece hoodies, selvedge denim & retro runners.",
      href: "/brands/outfitters",
      bg: "#E6ECE8",
      accent: "#0A5841",
    },
    {
      name: "Ideas Winter Clearance",
      brand: "Ideas by Gul Ahmed",
      desc: "Up to 50% off suiting waistcoats, cambric & 300TC bedding.",
      href: "/brands/ideas-gul-ahmed",
      bg: "#EEF1F3",
      accent: "#0D6E52",
    },
  ];

  return (
    <div className="space-y-16 pb-12">
      {/* 2. Hero Section with Intelligent Search */}
      <section className="border-b border-stone-200/80 bg-gradient-to-b from-white via-ivory to-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-jade-200 bg-jade-50 px-3 py-1 text-[11px] font-semibold text-jade-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              {store.brands.length} Pakistani Brands · {activeOffers.length} Verified Active Offers
            </div>

            <h1 className="mt-4 font-serif text-4xl font-bold tracking-tight text-ink sm:text-5xl lg:leading-[1.08]">
              Everything worth shopping.{" "}
              <span className="text-jade-700">All in one place.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slateMuted">
              Discover more. Spend smarter. Every Pakistani brand, verified sale, seasonal
              collection, new arrival, and genuine price drop — tracked transparently with live
              source verification.
            </p>

            <HeroSmartSearch />

            <div className="mt-6 flex flex-wrap gap-5 text-xs text-slateMuted">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <span className="h-2 w-2 rounded-full bg-jade-600" />
                Last synced {formatRelativeTime(store.lastGlobalSyncAt)}
              </span>
              <span>24 offer categories unified</span>
              <span>Expired offers auto-retired</span>
            </div>
          </div>

          {/* Live Shopping Intelligence Feed Card */}
          <div className="lg:col-span-5">
            <div className="editorial-card p-5">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-jade-600" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-ink">
                    Live Shopping Intelligence
                  </h2>
                </div>
                <Link
                  href="/admin"
                  className="text-[11px] font-semibold text-jade-700 hover:underline"
                >
                  Source health
                </Link>
              </div>
              <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {store.liveEvents.slice(0, 6).map((evt) => (
                  <Link
                    key={evt.id}
                    href={evt.targetHref}
                    className="block rounded-xl border border-stone-100 bg-ivory/70 p-3 hover:border-stone-300 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          evt.label === "Price Dropped"
                            ? "bg-jade-50 text-jade-700"
                            : evt.label === "Ending Soon"
                              ? "bg-terracotta-50 text-terracotta-700"
                              : "bg-amberWarm-50 text-amberWarm-600"
                        }`}
                      >
                        {evt.label}
                      </span>
                      <span className="text-[10px] text-slateMuted">
                        {formatRelativeTime(evt.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-ink">{evt.title}</p>
                    <p className="mt-0.5 text-[11px] text-slateMuted">{evt.detail}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Popular Shopping Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Complete Taxonomy"
          title="Explore shopping categories"
          href="/categories"
          linkLabel="All 7 categories"
        />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORY_TREE.map((cat) => (
            <Link
              key={cat.slug}
              href={`/categories/${cat.slug}`}
              className="editorial-card editorial-card-hover flex flex-col justify-between p-4"
            >
              <div>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: cat.accentColor }}
                />
                <h3 className="mt-2.5 text-sm font-bold text-ink">{cat.name}</h3>
              </div>
              <p className="mt-2 text-[11px] text-slateMuted">
                {cat.subcategories.length} subcategories
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Today's Hottest Offers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Verified Deal Score Leaders"
          title="Today's hottest offers"
          href="/deals"
          linkLabel="All today's deals"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {hottestDeals.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 5. Active Brand Sales */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Campaign Intelligence"
          title="Active brand sales"
          href="/sales"
          linkLabel="All active sales"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {featuredSales.map((offer) => {
            const countdown = formatExpiryCountdown(offer.expiresAt);
            const meta = OFFER_TYPE_CATALOG[offer.offerType];
            return (
              <div
                key={offer.id}
                className="editorial-card editorial-card-hover flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-ink px-2.5 py-1 text-xs font-bold text-white">
                        {offer.sourceBrand}
                      </span>
                      <span className="rounded-md bg-jade-50 px-2 py-0.5 text-[11px] font-semibold text-jade-700">
                        {meta.label}
                      </span>
                    </div>
                    {countdown && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-terracotta-700">
                        <Clock className="h-3.5 w-3.5" /> {countdown}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-ink">{offer.title}</h3>
                  <p className="mt-1 text-xs text-slateMuted">{offer.summary}</p>
                  <p className="mt-2 text-[11px] text-stone-500">
                    <strong className="text-ink">Conditions:</strong> {offer.conditions}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-jade-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified{" "}
                    {formatRelativeTime(offer.lastVerifiedAt)}
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/brands/${offer.brandSlug}`}
                      className="font-bold text-ink hover:text-jade-700"
                    >
                      Brand Intelligence →
                    </Link>
                    <a
                      href={offer.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slateMuted hover:text-ink"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Just-Added Deals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Freshly Indexed"
          title="Just-added deals & listings"
          href="/explore?sort=newest"
          linkLabel="Explore newest"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {justAddedDeals.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 7. Trending Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Real Platform Interest"
          title="Trending across Pakistan"
          href="/trending"
          linkLabel="See trending now"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trendingProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 8. Biggest Genuine Price Drops */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Verified Against Price History"
          title="Biggest genuine price drops"
          href="/price-drops"
          linkLabel="All price drops"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {biggestDrops.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 9. New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Latest Launches"
          title="New arrivals"
          href="/new-arrivals"
          linkLabel="Browse new arrivals"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 10. Ending Soon */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Verified Expiration Windows"
          title="Ending soon"
          href="/ending-soon"
          linkLabel="All expiring offers"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {endingSoon.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 11. Popular Pakistani Brands */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Retailer Intelligence"
          title="Popular Pakistani brands"
          href="/brands"
          linkLabel="Full brand directory"
        />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {store.brands.slice(0, 7).map((b) => (
            <Link
              key={b.slug}
              href={`/brands/${b.slug}`}
              className="editorial-card editorial-card-hover flex flex-col items-center p-4 text-center"
            >
              <span
                className="flex h-12 w-12 items-center justify-center rounded-2xl font-serif text-base font-bold text-white shadow-xs"
                style={{ backgroundColor: b.accentHex }}
              >
                {b.monogram}
              </span>
              <h3 className="mt-2.5 text-xs font-bold text-ink">{b.name}</h3>
              <p className="mt-0.5 text-[10px] text-slateMuted">
                Synced {formatRelativeTime(b.lastSyncedAt)}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 12. Shop by Budget */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Smart PKR Filtering"
          title="Shop by budget"
          href="/budget"
          linkLabel="Custom budget finder"
        />
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { cap: 2500, label: "Everyday Essentials", note: "Tees, flats, kurtas & towels" },
            { cap: 4000, label: "Sweet-Spot Picks", note: "Stitched dresses, hoodies, heels" },
            { cap: 6000, label: "Statement & Outerwear", note: "Puffers, sneakers, bedding, formal" },
            { cap: 10000, label: "Complete Outfits & Leather", note: "Full winter looks & luxury gifts" },
          ].map((b) => (
            <Link
              key={b.cap}
              href={`/budget?maxPrice=${b.cap}`}
              className="editorial-card editorial-card-hover p-5"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-jade-50 px-2.5 py-0.5 text-[11px] font-bold text-jade-700">
                <Tag className="h-3 w-3" /> Under {formatPkr(b.cap)}
              </span>
              <h3 className="mt-3 text-base font-bold text-ink">{b.label}</h3>
              <p className="mt-1 text-xs text-slateMuted">{b.note}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 13. Seasonal Shopping Collections */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Curated Edits"
          title="Seasonal shopping collections"
          href="/sales"
          linkLabel="Explore collections"
        />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {seasonalCollections.map((col) => (
            <Link
              key={col.name}
              href={col.href}
              className="rounded-2xl border border-stone-200/80 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ backgroundColor: col.bg }}
            >
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: col.accent }}
              >
                {col.brand}
              </span>
              <h3 className="mt-2 font-serif text-xl font-bold text-ink">{col.name}</h3>
              <p className="mt-1.5 text-xs text-ink/75">{col.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-ink">
                Explore edit <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 14. AI Shopping Assistant */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-jade-50 px-3 py-1 text-[11px] font-bold text-jade-700 border border-jade-100">
              <Sparkles className="h-3.5 w-3.5" /> AI Shopping Intelligence
            </span>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-ink">
              Plan outfits, compare brands, and verify offer terms in seconds.
            </h2>
            <p className="text-sm leading-relaxed text-slateMuted">
              Ask DEALORA to assemble a complete winter outfit under Rs. 10,000, compare Khaadi
              vs Sapphire, or check which bank cards stack with current sales. Every pick comes
              directly from verified catalog data — never fabricated.
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-stone-200 px-3 py-1.5 font-medium">
                <TrendingDown className="h-3.5 w-3.5 text-jade-600" /> Price history grounded
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-stone-200 px-3 py-1.5 font-medium">
                <ShieldCheck className="h-3.5 w-3.5 text-jade-600" /> Transparent Deal Scores
              </span>
            </div>
          </div>
          <div className="lg:col-span-7">
            <AssistantPanel embedded />
          </div>
        </div>
      </section>

      {/* 15. Newsletter and Deal Notifications */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-3xl bg-ink px-6 py-10 text-ivory sm:px-12 sm:py-12">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
              Never Miss a Real Price Drop
            </span>
            <h2 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
              Weekly Pakistani Shopping Intelligence &amp; Verified Flash Alerts
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-300">
              Get notified when major End-of-Season sales go live, bank-card promos stack, or
              top-scored winter drops arrive. Zero spam, verified sources only.
            </p>
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
