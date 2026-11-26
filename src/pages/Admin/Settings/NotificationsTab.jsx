import { Link } from "react-router-dom";
import { GroupLabel, SaveBar, SettingsCard, ToggleRow } from "./ui";
import { useSectionForm } from "./useStoreSettings";

// Only emails the store actually sends are listed; switching one off stops
// it being sent at all.
const CUSTOMER_EMAILS = [
  { key: "order_confirmation", title: "Order confirmation", description: "Receipt sent as soon as an order is paid." },
  { key: "shipping_updates", title: "Shipping updates", description: "Sent when an order ships." },
  { key: "delivery_confirmation", title: "Delivery confirmation", description: "Sent when an order is marked delivered." },
  { key: "order_cancelled", title: "Order cancelled", description: "Sent when an order is cancelled." },
  { key: "return_updates", title: "Return updates", description: "Confirms a return request and the decision on it." },
  { key: "refund_updates", title: "Refund updates", description: "Sent as a refund is processed and completed." },
];

function NotificationsTab({ settings, onSaved, savedMessage }) {
  const form = useSectionForm("notifications", settings.notifications, onSaved);

  return (
    <SettingsCard
      title="Notifications"
      description="Which emails customers receive from the store."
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
      <div className="flex flex-col gap-2 p-4">
        <GroupLabel>Customer emails</GroupLabel>
        <div className="flex flex-col">
          {CUSTOMER_EMAILS.map((item) => (
            <ToggleRow
              key={item.key}
              title={item.title}
              description={item.description}
              checked={form.values[item.key]}
              onChange={(value) => form.set(item.key, value)}
            />
          ))}
        </div>
        <p className="pt-2 text-[12px] font-medium leading-[1.5] text-[#262626]">
          Customer emails are sent from{" "}
          <span className="text-(--primary-color)">{settings.store.store_email || "the store email"}</span>. Team
          alerts such as new orders are chosen by each member under{" "}
          <Link to="/admin/account-settings" className="text-(--primary-color) underline-offset-2 hover:underline">
            Account settings
          </Link>
          .
        </p>
      </div>
    </SettingsCard>
  );
}

export default NotificationsTab;
