import { Link } from "react-router-dom";

// Shown in place of a storefront flow the store has switched off under
// Settings -> Storefront features.
function FeatureUnavailable({ title, message, backTo, backLabel = "Go back" }) {
  return (
    <div className="flex flex-col items-start gap-3 border border-gray-200 bg-[#f7f8fa] p-6">
      <h2 className="text-lg font-semibold text-black">{title}</h2>
      <p className="max-w-[520px] text-sm text-gray-500">{message}</p>
      {backTo && (
        <Link
          to={backTo}
          className="text-sm font-semibold text-(--primary-color) underline"
        >
          {backLabel}
        </Link>
      )}
    </div>
  );
}

export default FeatureUnavailable;
