// registers <db-diagram>
import "./wc/index.ts";
// and it is typed: DbDiagramElement, DbSchema, DbPositions, DbNotes...
import type { DbDiagramElement } from "./wc/index.ts";

const diagram = document.querySelector<DbDiagramElement>("db-diagram")!;

// from here everything is the same as in the <script type="module"> of the page above
