const diagram = document.querySelector("db-diagram");

diagram.variant = "compact"; // the same as the attribute: <db-diagram variant="compact">
diagram.variant = "default"; // back to the default look, the attribute is removed

console.log(diagram.variant); // "default" | "compact"
