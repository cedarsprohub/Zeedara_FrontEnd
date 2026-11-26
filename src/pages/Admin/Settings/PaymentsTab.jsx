import { CreditCard } from "lucide-react";
import { Notice, SaveBar, SettingsCard, Switch } from "./ui";
import { useSectionForm } from "./useStoreSettings";
import CurrencyRatesCard from "./CurrencyRatesCard";

// Mode comes from the configured secret key (sk_live_ / sk_test_), so it's
// shown as a badge rather than a control — switching it means changing the
// server's keys, which never pass through the console.
const MODE_BADGE = {
  live: { label: "Live", cls: "border-[#b7e4c7] bg-[#ecfdf3] text-[#027a48]" },
  test: { label: "Test mode", cls: "border-[#efe0c8] bg-[#fff9f0] text-(--primary-color)" },
  unknown: { label: "Not configured", cls: "border-[#fecdca] bg-[#fef3f2] text-[#cf251f]" },
};

function PaymentsTab({ settings, onSaved, savedMessage, savedSection }) {
  const form = useSectionForm("payments", settings.payments, onSaved);
  const paystack = settings.paystack;
  const badge = MODE_BADGE[paystack.configured ? paystack.mode : "unknown"];

  return (
    <div className="flex min-w-0 flex-col gap-6">
    <SettingsCard
      title="Payment methods"
      description="Choose which payment options customers see at checkout."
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
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-3 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[6px] bg-[#ecfdf3] text-[#12b76a]">
            <CreditCard className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[12px] font-bold leading-[1.4] text-[#262626]">Paystack</p>
              <span className={`rounded-[6px] border px-1.5 text-[10px] font-semibold leading-[1.6] ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-[12px] font-medium leading-[1.4] text-[#828a9b]">
              Local cards, bank transfer and USSD in {settings.base_currency}.
            </p>
            {paystack.configured && (
              <p className="pt-1 font-mono text-[11px] leading-[1.4] text-[#9fa5b2]">
                Public key {paystack.public_key || "—"} · Secret key {paystack.secret_key}
              </p>
            )}
          </div>
          <Switch
            checked={form.values.paystack_enabled}
            onChange={(value) => form.set("paystack_enabled", value)}
            label="Accept payments with Paystack"
          />
        </div>

        {!form.values.paystack_enabled && (
          <Notice title="Online payment is off">
            Customers can still place orders, but they won't be able to pay for them until Paystack is switched back on.
          </Notice>
        )}
        {paystack.configured && paystack.mode === "test" && (
          <Notice title="Test mode">
            Paystack is using test keys, so it only accepts sandbox cards and real customers cannot pay. Switch the
            server to live keys once Paystack has approved your account.
          </Notice>
        )}
        {!paystack.configured && (
          <Notice title="Paystack isn't configured">
            No Paystack secret key is set on the server, so payments can't be taken.
          </Notice>
        )}
      </div>
    </SettingsCard>
    <CurrencyRatesCard settings={settings} onSaved={onSaved} savedSection={savedSection} />
    </div>
  );
}

export default PaymentsTab;
