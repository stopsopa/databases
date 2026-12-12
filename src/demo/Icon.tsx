/**
 * The icon saying what something is written with: "js" is the web component used with plain JavaScript (no
 * framework), "react" the React component. Before every link of the list of demos (./Demos.tsx), in the filter
 * over it, and before the name of a skill (./install/Install.tsx). Size and margins: .demos-icon in Demos.css.
 */

export type IconName = "js" | "react";

// which of the two kinds are shown: the filter on the top of the home page
export type Shown = Record<IconName, boolean>;

// The icon before a link. No `title` (CONTEXT.md): the label is for screen readers, the text of the link says
// the same
export function Icon(props: { icon: IconName }) {
  if (props.icon === "react") {
    return (
      <svg className="demos-icon" viewBox="-11.5 -10.3 23 20.6" role="img" aria-label="React">
        <circle r="2.05" fill="#149eca" />
        <g fill="none" stroke="#149eca" strokeWidth="1">
          <ellipse rx="11" ry="4.2" />
          <ellipse rx="11" ry="4.2" transform="rotate(60)" />
          <ellipse rx="11" ry="4.2" transform="rotate(120)" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="demos-icon" viewBox="0 0 24 24" role="img" aria-label="JavaScript, no framework">
      <rect width="24" height="24" rx="2" fill="#f7df1e" />
      <text x="21.5" y="20.5" textAnchor="end" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">
        JS
      </text>
    </svg>
  );
}
