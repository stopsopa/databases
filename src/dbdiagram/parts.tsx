/**
 * Small pieces the table and the row of <DbDiagram /> are built of. They are here, apart from ./TableView.tsx and
 * ./RowView.tsx, so a custom renderTable / renderRow can be built of the same pieces:
 *
 *   <Tip id="...">text</Tip>          one tooltip (popover-react-tooltip skill), see ./tips.ts for how to point to it
 *   <Tips prefix={tid} />             all shared tooltips of one diagram, rendered once by DbDiagram.tsx
 *   <Editable value onCommit tip />   text which turns into an input on double click
 *   <NoteButton note id tid onClick />  the pencil of a note, its tooltip shows the note (<NoteView />)
 */

import { useRef, useState } from "react";
import type { ReactNode } from "react";
import Icon from "./icons.tsx";
import NoteView from "./NoteView.tsx";
import type { Note } from "./schema.ts";
import { hint, TIPS } from "./tips.ts";
import type { TipKey } from "./tips.ts";

type TipProps = { id: string; where?: string; className?: string; children: ReactNode };

export function Tip({ id, where = "top", className, children }: TipProps) {
  return (
    <span id={id} popover="hint" data-popover="" className={`${where} dbd-tip${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}

export function Tips({ prefix }: { prefix: string }) {
  return (
    <>
      {(Object.keys(TIPS) as TipKey[]).map((key) => (
        <Tip key={key} id={prefix + key}>
          {TIPS[key]}
        </Tip>
      ))}
    </>
  );
}

/**
 * The pencil of a table or of a column: opens the dialog of its note (<NoteDialog />). Always visible when there
 * is a note (its tooltip is the note then, rendered by <NoteView />), otherwise only when the row is hovered.
 * id: of the tooltip with the note, unique on the page.
 */
export function NoteButton(props: { note: Note | undefined; id: string; tid: string; onClick: () => void }) {
  const { note, id, tid, onClick } = props;
  return (
    <>
      <button
        type="button"
        className={`dbd-icon dbd-note-button${note ? " dbd-on" : ""}`}
        aria-label={TIPS.note}
        interestfor={note ? id : `${tid}note`}
        onClick={onClick}
      >
        <Icon name="pencil" />
      </button>
      {note && (
        <Tip id={id} className="dbd-tip-note">
          <NoteView note={note} />
        </Tip>
      )}
    </>
  );
}

type EditableProps = {
  value: string;
  className: string;
  onCommit: (value: string) => void;
  // shown before the value, not a part of what is edited
  prefix?: string;
  // default: false = an empty text is not committed
  allowEmpty?: boolean;
  // id of the tooltip
  tip: string;
};

/**
 * Text which turns into an input on double click. Enter or leaving the input commits, Escape cancels.
 * Unchanged values are not committed, empty ones only with allowEmpty.
 */
export function Editable({ value, className, onCommit, prefix, allowEmpty, tip }: EditableProps) {
  const [draft, setDraft] = useState<string | null>(null);
  // closing by Enter or Escape unmounts the input, which in some browsers fires blur: only the first call counts
  const closed = useRef(false);

  if (draft === null) {
    const open = () => {
      closed.current = false;
      setDraft(value);
    };
    return (
      <span className={className} onDoubleClick={open} {...hint(tip)}>
        {prefix}
        {value}
      </span>
    );
  }

  const close = (commit: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const next = draft.trim();
    setDraft(null);
    if (commit && (next || allowEmpty) && next !== value) onCommit(next);
  };

  return (
    <input
      className={`${className} dbd-input`}
      autoFocus
      value={draft}
      size={Math.max(draft.length, 4)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => close(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter") close(true);
        if (e.key === "Escape") close(false);
      }}
    />
  );
}
