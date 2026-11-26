import { request } from "./client";

// Skincare consultations. All customer routes are token-scoped: there is no way
// to read someone else's consultation by id.

// The clinic's bookable services, in display order — public, no token:
// `{ items: [{ id, name, description, duration_minutes, price_ngn, colour }] }`.
export function listSkincareServices() {
  return request("/api/v1/skincare-services");
}

// `{ items: [...] }`, newest first. Each carries service_name and
// duration_minutes from the booked service.
export function listMyConsultations(accessToken) {
  return request("/api/v1/skincare-consultations", { token: accessToken });
}

// Saves the full form at `pending_payment` — nothing is lost if checkout is
// abandoned, and the list offers to resume payment.
export function createConsultation(
  { fullName, phoneNumber, skinType, concerns, availability, description, serviceId },
  accessToken,
) {
  return request("/api/v1/skincare-consultations", {
    method: "POST",
    body: {
      full_name: fullName,
      phone_number: phoneNumber,
      skin_type: skinType,
      concerns,
      availability,
      concern_description: description || null,
      // The fee is the service's price, set by the server.
      service_id: serviceId || undefined,
    },
    token: accessToken,
  });
}

export function uploadConsultationPhoto(id, file, accessToken) {
  const body = new FormData();
  body.append("file", file);
  return request(
    `/api/v1/skincare-consultations/${encodeURIComponent(id)}/photo`,
    { method: "POST", body, token: accessToken },
  );
}

// Opens a Paystack transaction for the booked service's fee (the server sets the amount,
// never the client) and returns `{ authorization_url, reference, amount_ngn }`.
// Paystack sends the customer back to /payment/callback, which verifies.
export function checkoutConsultation(id, accessToken) {
  return request(
    `/api/v1/skincare-consultations/${encodeURIComponent(id)}/checkout`,
    { method: "POST", token: accessToken },
  );
}
