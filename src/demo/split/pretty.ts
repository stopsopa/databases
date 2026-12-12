/**
 * A JSON document as the text the demos show: indented, nothing for a document which doesn't exist.
 * In a file of its own, because a file with React components exports only components (fast refresh).
 */
export const pretty = (value: unknown) => (value === undefined ? "" : JSON.stringify(value, null, 2));
