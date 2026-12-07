import type { ReactNode } from "react";

interface MarkdownReportProps {
  content: string;
}

function renderInlineFormatting(text: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={index}
          className="font-mono text-xs bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="italic text-slate-700">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function MarkdownReport({ content }: MarkdownReportProps) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown table block
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`table-${blocks.length}`}
          className="overflow-x-auto border border-slate-200 rounded-lg"
        >
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
              <tr>
                {headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="px-3.5 py-2.5 font-semibold whitespace-nowrap"
                  >
                    {renderInlineFormatting(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-slate-50/70">
                  {headers.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className="px-3.5 py-2.5 text-slate-700 align-top leading-relaxed"
                    >
                      {renderInlineFormatting(row[colIdx] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(
        <hr key={`hr-${blocks.length}`} className="border-slate-200 my-2" />
      );
      i += 1;
      continue;
    }

    // Headings
    if (trimmed.startsWith("#### ") || trimmed.startsWith("### ")) {
      const text = trimmed.replace(/^#{3,4}\s+/, "");
      blocks.push(
        <h4
          key={`h4-${blocks.length}`}
          className="font-display text-sm font-bold text-slate-900 pt-1"
        >
          {renderInlineFormatting(text)}
        </h4>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      const text = trimmed.replace(/^#{1,2}\s+/, "");
      blocks.push(
        <h3
          key={`h3-${blocks.length}`}
          className="font-display text-base font-bold text-slate-900 pt-1"
        >
          {renderInlineFormatting(text)}
        </h3>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <div
          key={`quote-${blocks.length}`}
          className="border border-amber-200 bg-amber-50/60 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
        >
          {renderInlineFormatting(quoteLines.join(" "))}
        </div>
      );
      continue;
    }

    // Unordered bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }

      blocks.push(
        <ul
          key={`ul-${blocks.length}`}
          className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }

      blocks.push(
        <ol
          key={`ol-${blocks.length}`}
          className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Disclaimer paragraph highlight
    if (trimmed.startsWith("Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật")) {
      blocks.push(
        <p
          key={`disclaimer-${blocks.length}`}
          className="mt-3 pt-3 border-t border-slate-200 text-xs leading-relaxed text-amber-800 font-medium"
        >
          {trimmed}
        </p>
      );
      i += 1;
      continue;
    }

    // Standard paragraph
    blocks.push(
      <p
        key={`p-${blocks.length}`}
        className="text-sm text-slate-700 leading-relaxed"
      >
        {renderInlineFormatting(trimmed)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-3">{blocks}</div>;
}
