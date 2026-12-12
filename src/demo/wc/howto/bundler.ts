// registers <db-diagram>, typed: DbDiagramElement, DbSchema, RowRenderer...
import { defaultRenderRow, h, rowExtra } from "./wc/index.ts";
import type { DbDiagramElement } from "./wc/index.ts";

const diagram = document.querySelector<DbDiagramElement>("db-diagram")!;

// from here everything is the same as in the <script type="module"> of the page above
