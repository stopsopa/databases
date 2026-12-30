/**
 * <CopyButton />: a small button with the copy icon, copying a text to the clipboard.
 * Made for the header above a code editor (./Code.tsx), so a snippet can be taken without selecting it in
 * the editor.
 *
 *   <CopyButton value="npm install" className="howto-copy" testid="code-copy-install" />
 *
 *   value       the text copied
 *   className   the look comes from the place using it, the button has no css of its own
 *   testid      data-testid of the button
 *
 * No `title` (CONTEXT.md): the hint is the tooltip of the popover-react-tooltip skill (interestfor +
 * popover="hint" data-popover, see ../popover/popover-react.d.ts) with the look of gcp-tooltip. It says
 * "Copied" for a moment after the click. The same behaviour as the copy button of ../install/Install.tsx.
 */
import { useId, useRef, useState } from "react";

// how long the tooltip of the button says "Copied"
const COPIED_MS = 1500;

export function CopyButton(props: { value: string; className?: string; testid: string }) {
  const { value, className, testid } = props;
  const id = useId();
  const tip = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>(undefined);
  const [copied, setCopied] = useState(false);

  const copy = async (button: HTMLButtonElement) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // no clipboard (not https / not allowed): nothing was copied, the tooltip keeps saying "Copy"
      return;
    }
    setCopied(true);
    // a press on a touch screen doesn't hover: show the tooltip next to the button anyway
    if (!tip.current?.matches(":popover-open")) tip.current?.showPopover({ source: button });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <>
      <button
        type="button"
        className={className}
        interestfor={`${id}-tip`}
        aria-label="Copy to the clipboard"
        data-testid={testid}
        onClick={(e) => copy(e.currentTarget)}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
          {/* svg/boxicons-copy.svg (boxicons:copy, see ai.md) */}
          <path d="M20 2H10c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2m0 12H10V4h10z" />
          <path d="M14 20H4V10h2V8H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2v-2h-2z" />
        </svg>
      </button>
      <span ref={tip} id={`${id}-tip`} popover="hint" data-popover="" className="top gcp-tooltip" role="status">
        {copied ? "Copied" : "Copy to the clipboard"}
      </span>
    </>
  );
}
