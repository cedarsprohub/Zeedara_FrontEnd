import { useEffect, useState } from "react";
import { getStoreSettings } from "../api/store";

// Public store settings (`GET /store/settings`), fetched once per page load and
// shared by every component that asks. Storefront switches, checkout rules and
// tax live here.
let cached = null;
let inflight = null;

function load() {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = getStoreSettings()
      .then((data) => {
        cached = data;
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

// `{ settings, isLoading, error }`. `settings` is null until it arrives (or if
// it can't); callers treat null as "use the defaults".
export function usePublicStoreSettings() {
  const [state, setState] = useState(() => ({
    settings: cached,
    isLoading: !cached,
    error: null,
  }));

  useEffect(() => {
    if (cached) return undefined;
    let active = true;
    load()
      .then((data) => active && setState({ settings: data, isLoading: false, error: null }))
      .catch(
        (err) =>
          active && setState({ settings: null, isLoading: false, error: err.message }),
      );
    return () => {
      active = false;
    };
  }, []);

  return state;
}

// Storefront feature switches. Until settings load (or if they fail) every
// feature counts as on — the API still refuses a disabled feature with
// `403 feature_disabled`, so this only decides what's offered.
export function useStoreFeatures() {
  const { settings, isLoading } = usePublicStoreSettings();
  const features = settings?.features ?? {};
  return {
    isLoading,
    productReviews: features.product_reviews !== false,
    customWigRequests: features.custom_wig_requests !== false,
    skincareBookings: features.skincare_bookings !== false,
    liveChat: features.live_chat !== false,
  };
}
