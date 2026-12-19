import { defineMdastPlugin } from "satteri";

const MARKER = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/;

// Renders GitHub-style `> [!NOTE]` blockquotes as alerts.
export const githubAlerts = defineMdastPlugin({
  name: "github-alerts",
  blockquote(node) {
    const [first, ...rest] = node.children;
    if (first?.type !== "paragraph") return;
    const [text, ...inline] = first.children;
    const match = text?.type === "text" && MARKER.exec(text.value);
    if (!match) return;

    const kind = match[1].toLowerCase();
    const body = text.value.slice(match[0].length);
    if (body) inline.unshift({ ...text, value: body });

    return {
      type: "alert",
      data: { hName: "div", hProperties: { className: ["alert", `alert-${kind}`] } },
      children: [
        {
          type: "paragraph",
          data: { hProperties: { className: ["alert-title"] } },
          children: [{ type: "text", value: kind[0].toUpperCase() + kind.slice(1) }],
        },
        ...(inline.length ? [{ ...first, children: inline }] : []),
        ...rest,
      ],
    };
  },
});
