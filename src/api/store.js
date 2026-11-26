import { buildQuery, request } from "./client";

// Public store settings: store info, storefront feature switches, checkout
// rules, tax and the flat delivery fee (`delivery_fee_ngn`, decimal string).
export function getStoreSettings() {
  return request("/api/v1/store/settings");
}

// Delivery options for a state, priced server-side for this basket subtotal:
// `{ state, zone_name, fallback, options: [{ id, name, fee_ngn, base_fee_ngn,
// free_over_ngn, is_free, estimated_delivery }] }`. With no shipping zone
// covering the state there's one flat-fee option whose `id` is null.
export function getShippingOptions({ state, subtotal }) {
  return request(
    `/api/v1/shipping/options${buildQuery({ state, subtotal: String(subtotal ?? 0) })}`,
  );
}

// A store-authored legal document, `document` being "terms", "privacy" or "cookies":
// `{ document, title, markdown, updated_at }`. `markdown` is "" until the
// store writes one (the page then shows its default wording).
export function getLegalDocument(document) {
  return request(`/api/v1/store/legal/${encodeURIComponent(document)}`);
}
