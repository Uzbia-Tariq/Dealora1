import assert from "node:assert/strict";
import test from "node:test";
import { BRANDS } from "@/data/brands";
import { CATEGORY_TREE, OFFER_TYPE_CATALOG } from "@/data/categories";
import { OFFERS } from "@/data/offers";
import { PRODUCTS } from "@/data/products";
import { runShoppingAssistant } from "@/lib/assistant/shoppingAssistant";
import {
  hashPassword,
  SESSION_EPOCH,
  signSessionToken,
  toPublicUser,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import { computeDealScore } from "@/lib/dealScore";
import { computeStaleStatus, dataOriginMeta, deriveLiveLabels } from "@/lib/format";
import { queryProducts } from "@/lib/search/catalogQuery";
import { parseNaturalLanguageQuery } from "@/lib/search/nlQueryParser";
import { checkRateLimit, isStrongPassword } from "@/lib/security";
import {
  deduplicateProducts,
  extractKhaadiProducts,
  extractSapphireProducts,
  normalizeRawOffer,
} from "@/lib/sync/connectors";
import { applyOfferLifecycle } from "@/lib/sync/lifecycle";
import { getBrandScheduleSnapshots } from "@/lib/sync/scheduler";
import { getPersistenceStatus } from "@/lib/store";

test("Taxonomy covers all 24 offer categories and 7 shopping verticals", () => {
  assert.equal(Object.keys(OFFER_TYPE_CATALOG).length, 24);
  assert.equal(CATEGORY_TREE.length, 7);
  const men = CATEGORY_TREE.find((c) => c.slug === "men");
  const women = CATEGORY_TREE.find((c) => c.slug === "women");
  assert.ok(men && men.subcategories.length >= 16);
  assert.ok(women && women.subcategories.length >= 17);
});

test("Natural-language search parses budgets, brands, categories, and offer types", () => {
  const q1 = parseNaturalLanguageQuery("Find women's stitched dresses under Rs. 4,000.");
  assert.equal(q1.interpretedFilters.gender, "women");
  assert.equal(q1.interpretedFilters.maxPrice, 4000);
  assert.ok(
    q1.interpretedFilters.subcategory === "stitched" ||
      q1.interpretedFilters.subcategory === "dresses"
  );

  const q2 = parseNaturalLanguageQuery("Show me sneakers under Rs. 6,000.");
  assert.equal(q2.interpretedFilters.subcategory, "sneakers");
  assert.equal(q2.interpretedFilters.maxPrice, 6000);

  const q3 = parseNaturalLanguageQuery("Find brands offering buy one get one deals.");
  assert.equal(q3.interpretedFilters.offerType, "bogo_free");

  const q4 = parseNaturalLanguageQuery("Show the latest offers from Khaadi and Sapphire.");
  assert.equal(q4.interpretedFilters.brand, "khaadi,sapphire");
});

test("Catalog query executes NL search and excludes expired items by default", () => {
  const res = queryProducts(PRODUCTS, OFFERS, { q: "sneakers under Rs. 6,000" });
  assert.ok(res.items.length >= 2);
  for (const item of res.items) {
    assert.ok(item.currentPricePkr <= 6000);
    assert.equal(item.subcategorySlug, "sneakers");
    assert.notEqual(item.verificationStatus, "expired");
  }
});

test("Deal Score produces transparent 0-100 breakdown", () => {
  const sample = PRODUCTS[0];
  const score = computeDealScore(sample);
  assert.ok(score.total >= 0 && score.total <= 100);
  assert.equal(
    score.total,
    Math.min(
      100,
      score.discountDepthScore +
        score.historicalValueScore +
        score.verificationTrustScore +
        score.demandAndStockScore
    )
  );
});

test("Truth-backed labels reflect underlying price history and expiry", () => {
  const sample = PRODUCTS[0];
  const labels = deriveLiveLabels(sample, new Date("2026-12-17T17:30:00.000Z").getTime());
  assert.ok(labels.includes("Verified Offer"));
  assert.ok(labels.includes("Price Dropped"));
});

test("Offer lifecycle auto-retires expired offers and normalizes raw payloads", () => {
  const activeTimedOffer = {
    ...OFFERS[0],
    id: "timed-test-offer",
    verificationStatus: "verified" as const,
    expiresAt: "2026-12-19T00:00:00.000Z",
  };
  const futureCheck = applyOfferLifecycle(
    [activeTimedOffer, ...OFFERS],
    PRODUCTS,
    new Date("2026-12-20T00:00:00.000Z").getTime()
  );
  assert.equal(futureCheck.expiredCount, 1);
  assert.equal(futureCheck.offers[0].verificationStatus, "expired");

  const normalized = normalizeRawOffer(
    {
      externalId: "raw-1",
      brandSlug: "khaadi",
      sourceBrand: "Khaadi",
      rawTitle: "Flash Sale 30% Off",
      rawDetail: "Winter pret flash markdown",
      rawPromoType: "flash",
      percentOff: 30,
      url: "https://pk.khaadi.com/sale",
      validUntilIso: "2026-12-25T18:59:59.000Z",
      categories: ["women"],
      confirmedBySource: true,
      sourceReachable: true,
    },
    "2026-12-17T17:00:00.000Z"
  );

  assert.equal(normalized.offerType, "flash_sale");
  assert.equal(normalized.verificationStatus, "verified");
  assert.equal(normalized.dataOrigin, "live_source");

  const dupTest = deduplicateProducts([PRODUCTS[0], PRODUCTS[0], PRODUCTS[1]]);
  assert.equal(dupTest.deduped.length, 2);
  assert.equal(dupTest.duplicatesSkipped, 1);
});

test("AI Shopping Assistant builds a winter outfit within Rs. 10,000 and handles unknown queries honestly", () => {
  const outfitReply = runShoppingAssistant(
    "I need a complete winter outfit under Rs. 10,000.",
    PRODUCTS,
    OFFERS,
    BRANDS
  );
  assert.equal(outfitReply.mode, "outfit_builder");
  assert.equal(outfitReply.picks.length, 3);
  assert.ok((outfitReply.totalBreakdownPkr ?? 0) <= 10000);

  const unknownReply = runShoppingAssistant(
    "Find OLED 4K gaming monitors under Rs. 50,000",
    PRODUCTS,
    OFFERS,
    BRANDS
  );
  assert.equal(unknownReply.mode, "unavailable_notice");
  assert.equal(unknownReply.picks.length, 0);
});

test("Hardened auth: scrypt2, epoch-bound session tokens, public user sanitization, and rate limit", () => {
  const hash = hashPassword("StrongPass2026!");
  assert.ok(hash.startsWith("scrypt2:"));
  assert.ok(verifyPassword("StrongPass2026!", hash));
  assert.equal(verifyPassword("WrongPass", hash), false);

  const token = signSessionToken({
    sid: "sess-1",
    userId: "usr-1",
    role: "admin",
    tokenVersion: 1,
  });
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified?.sid, "sess-1");
  assert.equal(verified?.epoch, SESSION_EPOCH);
  assert.equal(verifySessionToken(`${token}tampered`), null);

  const pub = toPublicUser({
    id: "usr-1",
    name: "Test",
    email: "t@dealora.pk",
    passwordHash: hash,
    role: "admin",
    tokenVersion: 1,
    createdAt: "2026-12-17T00:00:00.000Z",
  });
  assert.equal("passwordHash" in pub, false);
  assert.equal("tokenVersion" in pub, false);

  assert.equal(isStrongPassword("weak").valid, false);
  assert.equal(isStrongPassword("StrongPass2026").valid, true);

  const k = `test-rl-${Date.now()}`;
  assert.equal(checkRateLimit(k, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(k, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(k, 2, 10_000).allowed, false);
});

test("Data provenance and stale-data scheduler accurately flag live vs stale vs dev_seed", () => {
  assert.equal(dataOriginMeta("dev_seed").label, "Dev Sample");
  assert.equal(dataOriginMeta("live_source").label, "Live Source");
  assert.equal(
    computeStaleStatus("2026-12-17T12:00:00.000Z", 30, "dev_seed").status,
    "dev_seed"
  );
  assert.equal(
    computeStaleStatus(
      "2026-12-17T10:00:00.000Z",
      30,
      "live_source",
      new Date("2026-12-17T12:00:00.000Z").getTime()
    ).status,
    "stale"
  );
  assert.equal(
    computeStaleStatus(
      "2026-12-17T11:45:00.000Z",
      30,
      "live_source",
      new Date("2026-12-17T12:00:00.000Z").getTime()
    ).status,
    "fresh"
  );

  const snaps = getBrandScheduleSnapshots(BRANDS);
  assert.equal(snaps.length, BRANDS.length);
  assert.ok(snaps.every((s) => s.isDue));
});

test("Khaadi and Sapphire SFCC HTML extractors parse real tiles accurately without fabricating data", () => {
  const khaadiBrand = BRANDS.find((b) => b.slug === "khaadi")!;
  const khaadiHtml = `
    <div class="product" data-pid="1-26-333-A-A1-VG_MULTI">
      <div class="image-container" data-large-0="https://pk.khaadi.com/dw/image/v2/BJTG_PRD/test.jpg?sw=800&amp;sh=1200">
        <a href="/short-mustard-kurta/1-26-333-A-A1-VG_MULTI.html?source=plp">
          <img alt="Printed | Raw Silk | Short Mustard Kurta | PKR 2,750" />
        </a>
      </div>
      <button data-gtmga4data="{&quot;item_id&quot;:&quot;1-26-333-A-A1-VG_MULTI&quot;,&quot;item_name&quot;:&quot;Short Mustard Kurta&quot;,&quot;item_category&quot;:&quot;Sale preview page&quot;,&quot;price&quot;:2750,&quot;discount&quot;:0}"></button>
    </div>
  `;
  const kItems = extractKhaadiProducts(khaadiHtml, khaadiBrand, "2026-12-18T06:00:00.000Z");
  assert.equal(kItems.length, 1);
  assert.equal(kItems[0].sku, "1-26-333-A-A1-VG_MULTI");
  assert.equal(kItems[0].title, "Short Mustard Kurta");
  assert.equal(kItems[0].currentPricePkr, 2750);
  assert.equal(kItems[0].discountPercent, 0);
  assert.equal(kItems[0].dataOrigin, "live_source");
  assert.ok(kItems[0].imageUrl?.startsWith("https://pk.khaadi.com/dw/image/"));

  const sapphireBrand = BRANDS.find((b) => b.slug === "sapphire")!;
  const sapphireHtml = `
    <div class="product" data-pid="3PCCRCSV959S_999">
      <img data-src="https://pk.sapphireonline.pk/dw/image/v2/BKSB_PRD/test.JPG?sw=1000&amp;sh=1200" />
      <div class="pdp-link"><a class="link" href="/products/3PCCRCSV959S_999.html">Embroidered Bedford Shirt</a></div>
      <div class="subtitle"> Ready To Wear </div>
      <div class="price">
        <span class="strike-through list"><span class="value cc-price" content="7590.00">Rs.7,590</span></span>
        <span class="sales reduced-price"><span class="value cc-price" content="5313.00">Rs.5,313</span></span>
      </div>
    </div>
  `;
  const sItems = extractSapphireProducts(sapphireHtml, sapphireBrand, "2026-12-18T06:00:00.000Z");
  assert.equal(sItems.length, 1);
  assert.equal(sItems[0].sku, "3PCCRCSV959S_999");
  assert.equal(sItems[0].title, "Embroidered Bedford Shirt");
  assert.equal(sItems[0].originalPricePkr, 7590);
  assert.equal(sItems[0].currentPricePkr, 5313);
  assert.equal(sItems[0].discountPercent, 30);
  assert.equal(sItems[0].dataOrigin, "live_source");
});

test("Persistence status accurately reflects dev_file vs production unconfigured", () => {
  const status = getPersistenceStatus();
  assert.equal(status.backend, "dev_file");
  assert.equal(status.durableMultiInstance, false);
});
