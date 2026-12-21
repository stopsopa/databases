// For the editor only (see README.md, "Types in the editor"): the sources of the component in wc/ import
// their css as text.
declare module "*?inline" {
  const text: string;
  export default text;
}
