// Shared styles for rendered Markdown (no typography plugin in this build).
export const LEGAL_PROSE_CLS =
  "text-[15px] leading-[1.7] text-[#48505e] [&_a]:font-medium [&_a]:text-(--primary-color) [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-[#eaecf0] [&_blockquote]:pl-4 [&_blockquote]:italic [&_code]:rounded-[4px] [&_code]:bg-[#f2f4f7] [&_code]:px-1 [&_code]:text-[13px] [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-[20px] [&_h2]:font-semibold [&_h2]:text-black [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:text-black [&_h4]:mt-4 [&_h4]:mb-2 [&_h4]:font-semibold [&_h4]:text-black [&_hr]:my-8 [&_hr]:border-[#eaecf0] [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_strong]:font-semibold [&_strong]:text-black [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6";

export function formatLegalDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
}
