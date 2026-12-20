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
import {
  HeroFloatCard,
  OpeningSplashCurtain,
  RevealLine,
  ScrollProgressBar,
  ScrollReveal,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
} from "@/components/MotionPrimitives";
import { ProductCard } from "@/components/ProductCard";
import { formatExpiryCountdown, formatPkr, formatRelativeTime } from "@/lib/format";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

const CATEGORY_IMAGES: Record<string, string> = {
  women: "/images/rust-khaddar.jpg",
  men: "/images/charcoal-shalwar.jpg",
  footwear: "/images/chalk-sneakers.jpg",
  "bags-accessories": "/images/maroon-handbag.jpg",
  "beauty-personal-care": "/images/gold-heels.jpg",
  kids: "/images/sage-dress.jpg",
  "home-lifestyle": "/images/satin-bedding.jpg",
};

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
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end border-b border-[#E5E1D8] pb-4">
      <div>
        <span className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade-700">
          <span className="h-[1px] w-5 bg-[#C79A3E]" />
          {eyebrow}
        </span>
        <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[36px] leading-[1.1]">
          {title}
        </h2>
      </div>
      <Link
        href={href}
        className="group inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CB] bg-white px-4 py-1.5 text-xs font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white"
      >
        {linkLabel}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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
      image: "/images/wool-shawl.jpg",
    },
    {
      name: "Velvet & Shawl '26",
      brand: "Sana Safinaz",
      desc: "Newly unveiled festive silk-velvet pret & embroidered shawls.",
      href: "/brands/sana-safinaz",
      image: "/images/velvet-pret.jpg",
    },
    {
      name: "Street Winter '26",
      brand: "Outfitters",
      desc: "400GSM fleece hoodies, selvedge denim & retro runners.",
      href: "/brands/outfitters",
      image: "/images/forest-hoodie.jpg",
    },
    {
      name: "Ideas Home & Linen",
      brand: "Ideas by Gul Ahmed",
      desc: "Up to 50% off suiting, cambric & 300TC satin bedding.",
      href: "/brands/ideas-gul-ahmed",
      image: "/images/satin-bedding.jpg",
    },
  ];

  const marqueeBrands = [
    ...store.brands.map((b) => b.name),
    ...store.brands.map((b) => b.name),
  ];

  return (
    <div className="space-y-20 pb-12">
      <OpeningSplashCurtain />
      <ScrollProgressBar />

      {/* 1. Flagship Editorial Hero with Animated Lookbook Collage */}
      <section className="hero-grain-bg relative overflow-hidden border-b border-[#E5E1D8]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          {/* Left Copy & Smart Search */}
          <div className="lg:col-span-6 relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D0E8DF] bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold text-jade-800 shadow-sm backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-jade-600 animate-pulse" />
              {store.brands.length} Pakistani Brands · {activeOffers.length} Verified Active Offers
            </div>

            <h1 className="mt-5 font-serif text-[44px] font-semibold tracking-[-0.03em] text-ink sm:text-[58px] lg:text-[64px] leading-[1.03]">
              <RevealLine delay={0.05}>Everything worth</RevealLine>
              <RevealLine delay={0.16}>
                <span className="italic font-normal text-luxe-gradient">shopping.</span> All in
              </RevealLine>
              <RevealLine delay={0.26}>one place.</RevealLine>
            </h1>

            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slateMuted">
              Discover more. Spend smarter. Every Pakistani brand, verified sale, seasonal
              collection, and genuine price drop — ranked transparently by AI Deal Scores.
            </p>

            <HeroSmartSearch />

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] font-medium text-slateMuted">
              <span className="inline-flex items-center gap-1.5 text-ink">
                <ShieldCheck className="h-4 w-4 text-jade-600" />
                Synced {formatRelativeTime(store.lastGlobalSyncAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-[#C79A3E]" />
                24 offer types unified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-[#C79A3E]" />
                Auto-retired expired sales
              </span>
            </div>
          </div>

          {/* Right Animated 3-Card Editorial Lookbook Collage */}
          <div className="lg:col-span-6 relative">
            <div className="grid grid-cols-12 gap-3.5 sm:gap-4 items-center">
              {/* Primary Feature Portrait */}
              <HeroFloatCard delay={0.18} className="col-span-7">
                <Link
                  href="/products/prod-ss-velvet-pret-05"
                  className="group relative block overflow-hidden rounded-[26px] border border-white/80 bg-[#ECE8DF] shadow-[0_24px_60px_-20px_rgba(17,18,20,0.28)]"
                >
                  <div className="aspect-[3/4] overflow-hidden">
                    <img
                      src="/images/velvet-pret.jpg"
                      alt="Sana Safinaz Velvet Luxury Pret"
                      className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                  <div className="absolute top-3.5 left-3.5 rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ink backdrop-blur-md">
                    Sana Safinaz
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D4A2]">
                      Velvet &apos;26 Launch
                    </p>
                    <p className="mt-0.5 font-serif text-lg font-medium leading-tight">
                      Zari Velvet Luxury Pret
                    </p>
                  </div>
                </Link>
              </HeroFloatCard>

              {/* Stacked Secondary Portraits */}
              <div className="col-span-5 flex flex-col gap-3.5 sm:gap-4">
                <HeroFloatCard delay={0.32}>
                  <Link
                    href="/products/prod-kh-stitched-khaddar-01"
                    className="group relative block overflow-hidden rounded-[22px] border border-white/80 bg-[#ECE8DF] shadow-[0_18px_40px_-16px_rgba(17,18,20,0.24)]"
                  >
                    <div className="aspect-[4/5] overflow-hidden">
                      <img
                        src="/images/rust-khaddar.jpg"
                        alt="Khaadi 2-Piece Khaddar Stitched"
                        className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-terracotta-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm">
                      -36%
                    </span>
                    <p className="absolute bottom-2.5 left-3 right-3 text-[11px] font-semibold text-white truncate">
                      Khaadi Khaddar · Rs. 3,490
                    </p>
                  </Link>
                </HeroFloatCard>

                <HeroFloatCard delay={0.44}>
                  <Link
                    href="/products/prod-nd-sneakers-15"
                    className="group relative block overflow-hidden rounded-[22px] border border-white/80 bg-[#ECE8DF] shadow-[0_18px_40px_-16px_rgba(17,18,20,0.24)]"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <img
                        src="/images/chalk-sneakers.jpg"
                        alt="Minimalist Chalk White Sneakers"
                        className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white">
                      <span className="truncate">Court Sneakers</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 font-mono text-[9.5px] backdrop-blur-sm">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#D4AE5E]" /> 91
                      </span>
                    </div>
                  </Link>
                </HeroFloatCard>
              </div>
            </div>
          </div>
        </div>

        {/* Smooth Infinite Brand Marquee Strip */}
        <div className="border-t border-[#E5E1D8] bg-[#0C0D10] py-3 text-white overflow-hidden">
          <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap hover:[animation-play-state:paused]">
            {marqueeBrands.map((name, i) => (
              <span
                key={`${name}-${i}`}
                className="inline-flex items-center gap-10 font-serif text-sm tracking-[0.14em] uppercase text-stone-300/90"
              >
                {name}
                <span className="h-1 w-1 rounded-full bg-[#C79A3E]" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Editorial Photo Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Complete Taxonomy"
            title="Shop by universe"
            href="/categories"
            linkLabel="All 7 categories"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORY_TREE.map((cat) => (
            <StaggerItem key={cat.slug}>
              <Link
                href={`/categories/${cat.slug}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-[#E5E1D8] bg-[#ECE8DF] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <img
                  src={CATEGORY_IMAGES[cat.slug] ?? "/images/sage-dress.jpg"}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/85 via-[#0C0D10]/20 to-transparent" />
                <div className="absolute inset-x-3 bottom-3 text-white">
                  <h3 className="font-serif text-[15px] font-medium leading-tight">{cat.name}</h3>
                  <p className="mt-0.5 text-[10px] font-medium text-stone-300">
                    {cat.subcategories.length} edits
                  </p>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 3. Today's Hottest Offers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Deal Score Leaders"
            title="Today's hottest offers"
            href="/deals"
            linkLabel="All deals"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {hottestDeals.map((prod) => (
            <StaggerItem key={prod.id} className="h-full">
              <ProductCard product={prod} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 4. Full-Bleed Editorial Seasonal Collections */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Curated Campaigns"
            title="Seasonal shopping edits"
            href="/sales"
            linkLabel="All campaigns"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {seasonalCollections.map((col) => (
            <StaggerItem key={col.name}>
              <Link
                href={col.href}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-[#E5E1D8] bg-[#111214] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
              >
                <img
                  src={col.image}
                  alt={col.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/90 via-[#0C0D10]/30 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E8D4A2]">
                    {col.brand}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-medium leading-tight">{col.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-200/90">{col.desc}</p>
                  <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white group-hover:text-[#E8D4A2] transition">
                    Explore edit <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 5. Active Brand Sales with Spotlight Glow */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Campaign Intelligence"
            title="Active brand sales"
            href="/sales"
            linkLabel="All active sales"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {featuredSales.map((offer) => {
            const countdown = formatExpiryCountdown(offer.expiresAt);
            const meta = OFFER_TYPE_CATALOG[offer.offerType];
            return (
              <StaggerItem key={offer.id}>
                <SpotlightCard className="editorial-card editorial-card-hover flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-bold tracking-wide text-white">
                          {offer.sourceBrand}
                        </span>
                        <span className="rounded-full border border-[#D0E8DF] bg-jade-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-jade-700">
                          {meta.label}
                        </span>
                      </div>
                      {countdown && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-terracotta-700">
                          <Clock className="h-3 w-3" /> {countdown}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-ink">
                      {offer.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slateMuted">{offer.summary}</p>
                    <p className="mt-3 rounded-xl bg-ivory px-3 py-2 text-[11px] text-slateMuted">
                      <strong className="font-semibold text-ink">Terms:</strong> {offer.conditions}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#F0EDE6] pt-3.5 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-jade-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified {formatRelativeTime(offer.lastVerifiedAt)}
                    </span>
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/brands/${offer.brandSlug}`}
                        className="font-bold text-ink hover:text-jade-600 transition"
                      >
                        Brand page →
                      </Link>
                      <a
                        href={offer.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slateMuted hover:text-ink transition"
                      >
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* 6. Biggest Price Drops */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Price History Verified"
            title="Biggest genuine price drops"
            href="/price-drops"
            linkLabel="All price drops"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {biggestDrops.map((prod) => (
            <StaggerItem key={prod.id} className="h-full">
              <ProductCard product={prod} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 7. New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Freshly Indexed"
            title="New arrivals"
            href="/new-arrivals"
            linkLabel="All new arrivals"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((prod) => (
            <StaggerItem key={prod.id} className="h-full">
              <ProductCard product={prod} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 8. Shop by Budget + Ending Soon CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <SectionHeader
            eyebrow="Smart PKR Filtering"
            title="Shop by budget"
            href="/budget"
            linkLabel="Custom budget"
          />
        </ScrollReveal>
        <StaggerGrid className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { cap: 2500, label: "Everyday Essentials", note: "Tees, flats, kurtas & towels" },
            { cap: 4000, label: "Sweet-Spot Picks", note: "Stitched dresses, hoodies & heels" },
            { cap: 6000, label: "Statement Pieces", note: "Puffers, sneakers & bedding" },
            { cap: 10000, label: "Complete Looks", note: "Full outfits & luxury leather" },
          ].map((b) => (
            <StaggerItem key={b.cap}>
              <Link
                href={`/budget?maxPrice=${b.cap}`}
                className="group editorial-card editorial-card-hover block p-6"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-jade-50 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-jade-700">
                  <Tag className="h-3 w-3" /> Under {formatPkr(b.cap)}
                </span>
                <h3 className="mt-4 font-serif text-xl font-medium text-ink group-hover:text-jade-700 transition">
                  {b.label}
                </h3>
                <p className="mt-1 text-xs text-slateMuted">{b.note}</p>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>

        {endingSoon.length > 0 && (
          <div className="mt-14">
            <ScrollReveal>
              <SectionHeader
                eyebrow="Verified Expiration Windows"
                title="Ending soon"
                href="/ending-soon"
                linkLabel="All expiring"
              />
            </ScrollReveal>
            <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {endingSoon.map((prod) => (
                <StaggerItem key={prod.id} className="h-full">
                  <ProductCard product={prod} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        )}
      </section>

      {/* 9. AI Shopping Assistant + Live Intelligence Pulse */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D4A2] bg-[#FBF8F1] px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9E7622]">
                  <Sparkles className="h-3.5 w-3.5" /> AI Shopping Intelligence
                </span>
                <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl leading-[1.1]">
                  Plan outfits, compare brands &amp; verify terms in seconds.
                </h2>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slateMuted">
                  Ask DEALORA to build a complete winter look under Rs. 10,000, compare Khaadi vs
                  Sapphire, or verify stacked bank offers — strictly grounded in live catalog data.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E1D8] px-3.5 py-1.5 font-medium">
                    <TrendingDown className="h-3.5 w-3.5 text-jade-600" /> Price-history grounded
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E1D8] px-3.5 py-1.5 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 text-jade-600" /> Transparent Deal Scores
                  </span>
                </div>
              </div>
              <AssistantPanel embedded />
            </div>

            <div className="lg:col-span-5">
              <div className="editorial-card p-6">
                <div className="flex items-center justify-between border-b border-[#F0EDE6] pb-3.5">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-jade-600" />
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                      Live Market Pulse
                    </h3>
                  </div>
                  <Link
                    href="/admin"
                    className="text-[11px] font-semibold text-jade-700 hover:underline"
                  >
                    Source health →
                  </Link>
                </div>
                <div className="mt-4 space-y-2.5 max-h-[500px] overflow-y-auto pr-1 no-scrollbar">
                  {store.liveEvents.slice(0, 6).map((evt) => (
                    <Link
                      key={evt.id}
                      href={evt.targetHref}
                      className="block rounded-xl border border-[#F0EDE6] bg-ivory/75 p-3.5 hover:border-[#CFC9BC] hover:bg-white transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            evt.label === "Price Dropped"
                              ? "bg-jade-50 text-jade-700"
                              : evt.label === "Ending Soon"
                                ? "bg-terracotta-50 text-terracotta-700"
                                : "bg-amberWarm-50 text-amberWarm-600"
                          }`}
                        >
                          {evt.label}
                        </span>
                        <span className="font-mono text-[10px] text-slateMuted">
                          {formatRelativeTime(evt.timestamp)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-ink">{evt.title}</p>
                      <p className="mt-0.5 text-[11px] text-slateMuted">{evt.detail}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 10. Luxury Dark Newsletter CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-3xl bg-[#0C0D10] px-7 py-12 text-ivory sm:px-14 sm:py-16">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#0B5D47]/35 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-[#C79A3E]/20 blur-3xl" />
            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#D4AE5E]">
                <span className="h-[1px] w-6 bg-[#D4AE5E]" />
                Never Miss a Real Drop
              </span>
              <h2 className="mt-3 font-serif text-3xl font-medium text-white sm:text-4xl leading-tight">
                Weekly Pakistani Shopping Intelligence &amp; Verified Flash Alerts
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-stone-300">
                Get notified when End-of-Season sales launch, bank-card promos stack, or
                top-scored winter drops arrive. Zero spam, verified sources only.
              </p>
              <NewsletterForm />
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
