export const CONNECTION_PANEL_ID = "connection-panel";
export const CONTENT_ID = "content";

const isWide = () => window.matchMedia("(min-width: 1024px)").matches;

/** Put the keyboard at the start of the page content and show it. */
export function focusContent(): void {
  const content = document.getElementById(CONTENT_ID);
  if (!content) return;
  content.focus({ preventScroll: true });
  // Side by side, the top of the page shows both columns. Stacked, the
  // content is below the connection panel.
  if (isWide()) window.scrollTo(0, 0);
  else content.scrollIntoView({ block: "start" });
}

/** Take the user to the next thing to fill in for connection or discovery. */
export function focusConnectionPanel(): void {
  const panel = document.getElementById(CONNECTION_PANEL_ID);
  if (!panel) return;
  const fields = Array.from(
    panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-step]:not(:disabled)"),
  );
  const next = fields.find((field) => !field.value) ?? fields[fields.length - 1];
  next?.scrollIntoView({ block: "center" });
  next?.focus({ preventScroll: true });
}
