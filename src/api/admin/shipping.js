import { adminRequest } from "./client";
import { buildQuery } from "../client";

// The Shipping page in one call: {
//   summary: { shipping_collected, fulfilled_orders, free_shipping_orders,
//              free_shipping_pct, active_zones, disabled_zones, rates, active_rates },
//   methods: [{ name, orders }] (top 5 delivery methods on paid orders),
//   zones:   [{ id, name, regions, is_active, rates: [{ id, name, fee_ngn,
//              free_over_ngn, estimated_delivery, is_active }] }] }
//   rateSort orders the rates inside each zone: name | fee | free_over | eta ("-" = desc)
export function getAdminShipping({ rateSort } = {}, token) {
  return adminRequest(`/api/v1/admin/shipping${buildQuery({ rate_sort: rateSort })}`, { token });
}

// Every zone and rate as CSV text.
export function exportAdminShipping(token) {
  return adminRequest("/api/v1/admin/shipping/export", { token });
}

// { name, regions: string[], is_active } → the zone.
export function createShippingZone(body, token) {
  return adminRequest("/api/v1/admin/shipping/zones", { method: "POST", body, token });
}

export function updateShippingZone(id, patch, token) {
  return adminRequest(`/api/v1/admin/shipping/zones/${encodeURIComponent(id)}`, { method: "PATCH", body: patch, token });
}

// The copy (rates included) starts disabled.
export function duplicateShippingZone(id, token) {
  return adminRequest(`/api/v1/admin/shipping/zones/${encodeURIComponent(id)}/duplicate`, { method: "POST", token });
}

export function deleteShippingZone(id, token) {
  return adminRequest(`/api/v1/admin/shipping/zones/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

// { name, fee_ngn, free_over_ngn (0 = never free), estimated_delivery, is_active }
// → the zone with its rates.
export function createShippingRate(zoneId, body, token) {
  return adminRequest(`/api/v1/admin/shipping/zones/${encodeURIComponent(zoneId)}/rates`, { method: "POST", body, token });
}

export function updateShippingRate(id, patch, token) {
  return adminRequest(`/api/v1/admin/shipping/rates/${encodeURIComponent(id)}`, { method: "PATCH", body: patch, token });
}

export function duplicateShippingRate(id, token) {
  return adminRequest(`/api/v1/admin/shipping/rates/${encodeURIComponent(id)}/duplicate`, { method: "POST", token });
}

export function deleteShippingRate(id, token) {
  return adminRequest(`/api/v1/admin/shipping/rates/${encodeURIComponent(id)}`, { method: "DELETE", token });
}
