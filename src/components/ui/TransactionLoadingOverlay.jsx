export default function TransactionLoadingOverlay() {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh] pointer-events-auto bg-black/25 dark:bg-black/40 backdrop-blur-[1px]"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-gray-900/95 text-gray-900 dark:text-white px-5 py-3 shadow-xl border border-gray-200 dark:border-gray-700">
        <span
          className="inline-block size-5 rounded-full border-2 border-primary-500 border-t-transparent animate-spin shrink-0"
          aria-hidden
        />
        <span className="text-sm font-medium">Saving…</span>
      </div>
    </div>
  )
}
