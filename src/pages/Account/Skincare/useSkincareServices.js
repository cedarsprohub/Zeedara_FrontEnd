import { useEffect, useState } from "react";
import { listSkincareServices } from "../../../api/skincare";

// The clinic's bookable services from the public endpoint, in display order.
// The first is the default the server books when none is chosen.
export function useSkincareServices() {
  const [state, setState] = useState({ items: [], isLoading: true, error: "" });
  useEffect(() => {
    let active = true;
    listSkincareServices()
      .then((data) => active && setState({ items: data.items ?? [], isLoading: false, error: "" }))
      .catch(
        (err) =>
          active && setState({ items: [], isLoading: false, error: err.message || "Couldn't load our services." }),
      );
    return () => {
      active = false;
    };
  }, []);
  return state;
}

// 45 → "45 min", 90 → "1 hr 30 min"
export function durationLabel(minutes) {
  if (!minutes) return "";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
}
