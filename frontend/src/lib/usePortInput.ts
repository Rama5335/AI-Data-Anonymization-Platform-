import { useEffect, useRef } from "react";

/**
 * Keep stray letters out of a port field before they enter it. Refusing the
 * key (instead of repairing the text afterwards) leaves the value alone and
 * keeps the browser's own undo (Ctrl+Z) working. "." and "," stay: silently
 * turning 1434.5 into 14345 would be worse than reporting it.
 */
export function usePortInput() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    const refuse = (e: InputEvent) => {
      if (e.inputType === "insertText" && e.data && /[^\d.,]/.test(e.data)) e.preventDefault();
    };
    input.addEventListener("beforeinput", refuse);
    return () => input.removeEventListener("beforeinput", refuse);
  }, []);
  return ref;
}
