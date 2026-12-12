// Shift each post's headings so the outline starts at h2 (the page title is the h1):
// the first heading becomes h2, the rest keep their relative levels, never above h2.
// The text is not changed.
export default function remarkHeadingLevels() {
  return (tree) => {
    const headings = [];
    const walk = (node) => {
      if (node.type === 'heading') headings.push(node);
      if (node.children) node.children.forEach(walk);
    };
    walk(tree);
    if (!headings.length) return;
    const top = headings[0].depth;
    const shift = 2 - top;
    if (shift === 0) return;
    for (const h of headings) h.depth = Math.min(6, Math.max(2, h.depth + shift));
  };
}
