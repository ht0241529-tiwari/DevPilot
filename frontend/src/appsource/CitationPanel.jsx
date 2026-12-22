import { useState } from "react";
import "./landing-fixes.css";

const sources = [
  { file: "checkout.ts", start: 42, end: 68, lines: [
    "const result = validateCheckout(cart);",
    "if (!result.ok) throw result.error;",
  ] },
  { file: "order-service.ts", start: 17, end: 31, lines: [
    "export async function createOrder(cart) {",
    "  return orders.insert(cart);",
  ] },
];

export default function CitationPanel() {
  const [active, setActive] = useState(0);
  const source = sources[active];

  return (
    <div className="citation-panel">
      <div className="citation-tabs" role="tablist" aria-label="Source citations">
        {sources.map((item, index) => (
          <button
            key={item.file}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-pressed={index === active}
            onClick={() => setActive(index)}
          >
            {item.file}:{item.start}-{item.end}
          </button>
        ))}
      </div>
      <pre aria-live="polite">
        {source.lines.map((line, index) => (
          <div key={index} className={active === 0 && index === 1 ? "citation-highlight" : ""}>
            <span>{source.start + index}</span>{line}
          </div>
        ))}
      </pre>
    </div>
  );
}