import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Demos from "./demo/Demos.tsx";

// the same script for every page of the build: the html says which demo it is (<div id="root" data-demo="disk">),
// the home page (index.html) says nothing and gets the list
const root = document.getElementById("root")!;

createRoot(root).render(
  <StrictMode>
    <Demos demo={root.dataset.demo} />
  </StrictMode>,
);
