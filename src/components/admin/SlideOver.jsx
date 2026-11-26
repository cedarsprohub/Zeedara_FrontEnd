// Scrim + right-edge sheet. Full width on a phone, capped on larger screens.
// The scrim sits above the sidebar (z-40), so a click anywhere outside closes.
export function SlideOver({ isShown, onClose, labelledBy, maxWidth = 992, children }) {
  return (
    <div
      className={`fixed inset-0 z-50 bg-black/30 transition-opacity duration-300 motion-reduce:transition-none ${
        isShown ? "opacity-100" : "opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(event) => event.stopPropagation()}
        style={{ maxWidth }}
        className={`absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-white shadow-[-12px_0px_24px_rgba(16,24,40,0.18)] transition-[translate] duration-300 ease-out motion-reduce:transition-none ${
          isShown ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
