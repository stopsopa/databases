const diagram = document.querySelector("db-diagram");

diagram.variant = "comfortable"; // the same as the attribute: <db-diagram variant="comfortable">
diagram.variant = "compact"; // back to the default look, the attribute is removed

console.log(diagram.variant); // "compact" | "comfortable"
