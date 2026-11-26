import { buildQuery, request } from "./client";

// Turns a cart into a pending_payment order. Notice what this does NOT send:
// no prices, no subtotal, no discount, no delivery fee. The server prices the
// order from the cart and the coupon code, and its response is the only source
// of the amount the customer is asked to pay.
export function checkout(
  {
    cartId,
    customerName,
    customerEmail,
    customerPhone,
    deliveryAddress,
    deliveryCity,
    deliveryState,
    deliveryMethod,
    shippingRateId,
    couponCode,
    customerNote,
    acceptedTerms = false,
  },
  accessToken,
) {
  return request("/api/v1/checkout", {
    method: "POST",
    body: {
      cart_id: cartId,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      delivery_address: deliveryAddress,
      delivery_city: deliveryCity || null,
      delivery_state: deliveryState || null,
      delivery_method: deliveryMethod || null,
      // Which delivery option was picked — the server checks it covers the
      // state and prices it itself.
      shipping_rate_id: shippingRateId || null,
      coupon_code: couponCode || null,
      customer_note: customerNote || null,
      accepted_terms: Boolean(acceptedTerms),
    },
    token: accessToken,
  });
}

// `{ items, total, limit, offset }`, newest first. Each order carries its line
// items, and each item its live product references (`product_slug`,
// `product_variant_id`, `image_url` — null once the product is gone or no longer
// on sale). `statuses` narrows to any of the given `OrderStatus` values.
export function listMyOrders({ limit, offset, statuses } = {}, accessToken) {
  return request(
    `/api/v1/orders${buildQuery({ limit, offset, status: statuses })}`,
    { token: accessToken },
  );
}

// The signed-in customer's own order (checkout and order lookup require an
// account; anyone else's order number is a 404).
export function getOrder(orderNumber, { accessToken } = {}) {
  return request(`/api/v1/orders/${encodeURIComponent(orderNumber)}`, {
    token: accessToken,
  });
}
