import { OfferRecord, ProductRecord } from "@/types/dealora";

export function applyOfferLifecycle(
  offers: OfferRecord[],
  products: ProductRecord[],
  nowMs = Date.now()
): {
  offers: OfferRecord[];
  products: ProductRecord[];
  expiredCount: number;
} {
  let expiredCount = 0;

  const updatedOffers = offers.map((offer) => {
    if (offer.expiresAt && new Date(offer.expiresAt).getTime() <= nowMs) {
      if (offer.verificationStatus !== "expired") {
        expiredCount += 1;
      }
      return {
        ...offer,
        verificationStatus: "expired" as const,
        isFeaturedSale: false,
      };
    }
    return offer;
  });

  const offerMap = new Map(updatedOffers.map((o) => [o.id, o]));

  const updatedProducts = products.map((prod) => {
    const linked = prod.offerId ? offerMap.get(prod.offerId) : undefined;
    const isProdExpired =
      (prod.expiresAt && new Date(prod.expiresAt).getTime() <= nowMs) ||
      linked?.verificationStatus === "expired";

    if (isProdExpired && prod.verificationStatus !== "expired") {
      return {
        ...prod,
        verificationStatus: "expired" as const,
      };
    }
    return prod;
  });

  return {
    offers: updatedOffers,
    products: updatedProducts,
    expiredCount,
  };
}
