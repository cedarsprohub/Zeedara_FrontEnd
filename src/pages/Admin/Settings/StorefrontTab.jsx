import { SaveBar, SettingsCard, ToggleRow } from "./ui";
import { useSectionForm } from "./useStoreSettings";

const FEATURES = [
  { key: "product_reviews", title: "Product reviews", description: "Customers can rate and review products they bought." },
  { key: "custom_wig_requests", title: "Custom wig requests", description: "Show the bespoke wig request form on the storefront." },
  { key: "skincare_bookings", title: "Skincare clinic bookings", description: "Let customers book consultations online." },
  { key: "live_chat", title: "Live chat widget", description: "Show the WhatsApp live-chat bubble on every page." },
];

function StorefrontTab({ settings, onSaved, savedMessage }) {
  const form = useSectionForm("storefront", settings.storefront, onSaved);

  return (
    <SettingsCard
      title="Storefront features"
      description="Switch storefront modules on or off. Admin tabs stay available either way."
      footer={
        <SaveBar
          dirty={form.dirty}
          saving={form.saving}
          onDiscard={form.discard}
          onSave={() => form.save()}
          error={form.error}
          message={form.dirty ? "" : savedMessage}
        />
      }
    >
      <div className="flex flex-col px-4 py-2">
        {FEATURES.map((feature) => (
          <ToggleRow
            key={feature.key}
            title={feature.title}
            description={feature.description}
            checked={form.values[feature.key]}
            onChange={(value) => form.set(feature.key, value)}
          />
        ))}
      </div>
    </SettingsCard>
  );
}

export default StorefrontTab;
