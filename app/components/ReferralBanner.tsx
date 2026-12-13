import { REFERRAL_EN, REFERRAL_OR } from "@/lib/danger";

/** Red "Refer now / call 108" banner. Shown from the deterministic keyword check, whatever the model says. */
export default function ReferralBanner({ signs = [] }: { signs?: { key: string; en: string; or: string }[] }) {
  return (
    <div role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 p-4 space-y-1">
      <p className="font-semibold text-red-800">
        Refer now · call 108 <span className="odia">· ଏବେ ରେଫର କରନ୍ତୁ</span>
      </p>
      <p className="odia text-red-900">{REFERRAL_OR}</p>
      <p className="text-sm text-red-900">{REFERRAL_EN}</p>
      {signs.length > 0 && (
        <p className="text-sm text-red-900">
          Danger sign found: {signs.map((s) => `${s.en} (${s.or})`).join("; ")}
        </p>
      )}
    </div>
  );
}
