import { request } from "./client";

// Asks for a return on one of the signed-in customer's delivered orders.
// `items` is [{ order_item_id, quantity }]; the server checks ownership, the
// return window and that quantities don't exceed what was ordered.
export function requestReturn({ orderNumber, reason, details, items }, accessToken) {
  return request("/api/v1/returns", {
    method: "POST",
    body: { order_number: orderNumber, reason, details: details || null, items },
    token: accessToken,
  });
}
