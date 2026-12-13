import { Fragment, type ReactNode } from "react";

/**
 * Tiny, safe markdown renderer for LLM answers.
 * Supports paragraphs, #-headings, numbered and bulleted lists, **bold**,
 * *italic* / _italic_ and `code`. It never emits raw HTML: every piece of text
 * becomes a React text node, so React escapes it. No dangerouslySetInnerHTML.
 */

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "h"; text: string }
  | { kind: "ol"; items: string[]; start: number }
  | { kind: "ul"; items: string[] };

const OL = /^\s*([0-9୦-୯]{1,3})[.)]\s+(.*)$/;
const UL = /^\s*[-*•]\s+(.*)$/;
const H = /^\s*#{1,6}\s+(.*)$/;

/** Parse ASCII or Odia (୦-୯) digits; Odia lists keep their numbering. */
function odiaNum(d: string): number {
  const n = Number(d.replace(/[୦-୯]/g, (c) => String(c.charCodeAt(0) - 0x0b66)));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  let cur: Block | null = null;
  const flush = () => {
    if (cur) blocks.push(cur);
    cur = null;
  };
  for (const line of lines) {
    if (!line.trim()) {
      // A blank line ends a paragraph; lists may continue across one blank line.
      if (cur && (cur as Block).kind === "p") flush();
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = line.match(H))) {
      flush();
      blocks.push({ kind: "h", text: m[1] });
    } else if ((m = line.match(OL))) {
      if (!cur || (cur as Block).kind !== "ol") {
        flush();
        cur = { kind: "ol", items: [], start: odiaNum(m[1]) };
      }
      (cur as Extract<Block, { kind: "ol" }>).items.push(m[2]);
    } else if ((m = line.match(UL))) {
      if (!cur || (cur as Block).kind !== "ul") {
        flush();
        cur = { kind: "ul", items: [] };
      }
      (cur as Extract<Block, { kind: "ul" }>).items.push(m[1]);
    } else if (cur && (cur.kind === "ol" || cur.kind === "ul") && /^\s{2,}\S/.test(line) && cur.items.length) {
      // Indented continuation of the previous list item.
      cur.items[cur.items.length - 1] += " " + line.trim();
    } else {
      if (!cur || cur.kind !== "p") {
        flush();
        cur = { kind: "p", lines: [] };
      }
      cur.lines.push(line.trim());
    }
  }
  flush();
  return blocks;
}

const INLINE = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\s][^*\n]*\*|_[^_\s][^_\n]*_)/g;

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const tok = m[0];
    const k = `${keyPrefix}-${i++}`;
    if (tok.startsWith("**") || tok.startsWith("__")) {
      out.push(<strong key={k} className="font-semibold text-ink">{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("`")) {
      out.push(<code key={k} className="rounded bg-black/5 px-1 font-mono text-[0.9em]">{tok.slice(1, -1)}</code>);
    } else {
      out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks = parseBlocks(text ?? "");
  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((b, bi) => {
        const k = `b${bi}`;
        if (b.kind === "h") {
          return <p key={k} className="font-semibold text-ink">{inline(b.text, k)}</p>;
        }
        if (b.kind === "ol") {
          return (
            <ol key={k} start={b.start} className="list-decimal space-y-1.5 pl-6 marker:font-semibold marker:text-brand">
              {b.items.map((it, ii) => (
                <li key={ii}>{inline(it, `${k}-${ii}`)}</li>
              ))}
            </ol>
          );
        }
        if (b.kind === "ul") {
          return (
            <ul key={k} className="list-disc space-y-1.5 pl-6 marker:text-brand">
              {b.items.map((it, ii) => (
                <li key={ii}>{inline(it, `${k}-${ii}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={k}>
            {b.lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, `${k}-${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
