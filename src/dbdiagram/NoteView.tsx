/**
 * <NoteView /> - how one note of <DbDiagram /> ({ type, note }, spec: Note in ./schema.ts) is shown.
 *
 *   <NoteView note={note} />
 *
 * It is the content of the tooltip of the pencil of a table / column (popover-react-tooltip skill, see
 * NoteButton in ./DbDiagram.tsx): the tooltip is the box, this component is only what is inside of it.
 *
 * This is the one place to change how a note looks, for example to render `note` according to `type`
 * ("markdown", "text"). For now both are plain text: the type, a line, the note.
 * The tooltip keeps the line breaks of the text (white-space: pre-line of .dbd-tip).
 * The biggest size of that tooltip is set by the props noteMaxWidth / noteMaxHeight of <DbDiagram />.
 */

import type { Note } from "./schema.ts";
import "./NoteView.css";

export type NoteViewProps = {
  note: Note;
};

export default function NoteView({ note }: NoteViewProps) {
  return (
    <div className="dbd-note-view">
      {note.type}
      <hr />
      {note.note}
    </div>
  );
}
