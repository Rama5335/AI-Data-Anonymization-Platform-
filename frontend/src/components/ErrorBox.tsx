/** Inline error, announced by screen readers; long text wraps in the box. */
export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="hairline p-3 text-xs leading-relaxed text-flag bg-card whitespace-pre-wrap break-words"
    >
      {message}
    </div>
  );
}
