/**
 * <NoteDialog /> - the modal dialog in which one note of <DbDiagram /> is written: the note of a table or of
 * a column (spec of a note: Note in ./schema.ts, { type, note }).
 *
 *   <NoteDialog
 *     open={open}                        // shown or not
 *     subject="users.email"              // what the note is of, shown in the header
 *     note={note}                        // the current note, undefined: there is none yet
 *     onSave={(note) => ...}             // "Save" (also ctrl / cmd + Enter). null: the text is empty, no note
 *     onCancel={() => ...}               // "Cancel", the × and Esc
 *   />
 *
 * It only edits: the parent decides what the open prop is and what happens with the saved note. Keep it rendered
 * also when closed (open={false}), that is how the modal of the skill works. The fields are filled from `note`
 * each time it opens.
 *
 * Built with two skills, their files are imported here so the component needs nothing set up outside:
 *   - popover-react-modal-dialog: <Modal> of ../popover/PopoverModal.tsx
 *   - textarea-resize: ../textarea/textareaResize.ts, the textarea grows with its content
 */

import { useId, useState } from "react";
import { Modal } from "../popover/PopoverModal.tsx";
import "../textarea/textareaResize.ts";
import { NOTE_TYPES } from "./schema.ts";
import type { Note } from "./schema.ts";
import "./NoteDialog.css";

export type NoteDialogProps = {
  open: boolean;
  // what the note is of: name of a table, or table.column
  subject: string;
  note: Note | undefined;
  // null: no note (the text was left empty)
  onSave: (note: Note | null) => void;
  onCancel: () => void;
};

export default function NoteDialog({ open, subject, note, onSave, onCancel }: NoteDialogProps) {
  const [type, setType] = useState<string>(NOTE_TYPES[0]);
  const [text, setText] = useState("");
  // what the fields are filled for. Kept after closing, so the content doesn't change while the modal fades out
  const [shown, setShown] = useState<string | null>(null);
  const [label, setLabel] = useState(subject);

  // opened (or opened for something else): the fields start from the given note
  const key = open ? subject : null;
  if (key !== shown) {
    setShown(key);
    if (key !== null) {
      setLabel(subject);
      setType(note?.type ?? NOTE_TYPES[0]);
      setText(note?.note ?? "");
    }
  }

  // textarea-resize wants an id which is unique on the page and made of letters and digits
  const id = `dbdnote${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  // a type from outside of the list (a file written by hand) stays selectable, so saving doesn't change it silently
  const types = NOTE_TYPES.includes(type as (typeof NOTE_TYPES)[number]) ? NOTE_TYPES : [...NOTE_TYPES, type];

  const save = () => onSave(text.trim() ? { type, note: text.trim() } : null);

  return (
    <Modal
      className="dbd-note-dialog"
      open={open}
      onClose={onCancel}
      header={`Note of ${label}`}
      width="520px"
      animation="fade"
      footer={
        <>
          <button type="button" className="dbd-note-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="dbd-note-save" onClick={save}>
            Save
          </button>
        </>
      }
    >
      <div
        className="dbd-note-form"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
        }}
      >
        <label>
          <span>Type</span>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Note</span>
          <textarea
            // the modal moves the focus to [autofocus] when it opens. React's autoFocus doesn't render the attribute
            ref={(el) => el?.setAttribute("autofocus", "")}
            data-textareaautoresize={id}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
    </Modal>
  );
}
