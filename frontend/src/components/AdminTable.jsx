import React from "../vendor/react.js";

const structuralTags = new Set(["thead", "tbody", "tfoot"]);

function decorateStructure(children, labels) {
  return React.Children.map(children, child => {
    if (!React.isValidElement(child)) return child;
    if (child.type === React.Fragment || structuralTags.has(child.type)) {
      return React.cloneElement(child, {}, decorateStructure(child.props.children, labels));
    }
    if (child.type !== "tr") return child;
    let column = 0;
    const decorateCells = cells => React.Children.map(cells, cell => {
      if (!React.isValidElement(cell)) return cell;
      if (cell.type === React.Fragment) return React.cloneElement(cell, {}, decorateCells(cell.props.children));
      if (cell.type !== "td" && cell.type !== "th") return cell;
      const span = Math.max(1, Number(cell.props.colSpan) || 1);
      const label = labels[column];
      column += span;
      if (cell.type === "th") return React.cloneElement(cell, { scope: cell.props.scope || "col" });
      return React.cloneElement(cell, {
        "data-label": span === 1 ? cell.props["data-label"] || label : undefined,
        className: [cell.props.className, span > 1 && "admin-data-cell-full"].filter(Boolean).join(" ") || undefined,
      });
    });
    return React.cloneElement(child, {}, decorateCells(child.props.children));
  });
}

export default function AdminTable({ label, labels = [], children, className = "", ...tableProps }) {
  const columns = labels.filter(value => value !== false && value !== null && value !== undefined);
  return <div className="admin-data-table-frame">
    <table {...tableProps} className={`admin-data-table${className ? ` ${className}` : ""}`} aria-label={label || tableProps["aria-label"]}>
      {decorateStructure(children, columns)}
    </table>
  </div>;
}
