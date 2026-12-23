import { Fragment } from 'react';

// Renders the only markup the assistant may use: paragraphs, bullets, bold and
// [n] citations. Everything else stays plain text, so an answer can never
// add HTML or a link of its own.
function Inline({ text, citeId }: { text: string; citeId: string }) {
  return text.split(/(\*\*[^*]+\*\*|\[\d+\])/).map((part, index) => {
    const citation = /^\[(\d+)\]$/.exec(part);
    if (citation) {
      return (
        <a
          key={index}
          href={`#${citeId}-${citation[1]}`}
          className="ml-0.5 rounded-sm px-0.5 font-mono text-xs font-semibold text-[#0066EB] hover:underline"
        >
          [{citation[1]}]
        </a>
      );
    }
    return part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={index} className="font-semibold text-gray-950">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    );
  });
}

export default function AnswerText({
  text,
  citeId,
}: {
  text: string;
  citeId: string;
}) {
  const blocks: { bullets: boolean; lines: string[] }[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const bullets = /^\s*- /.test(line);
    const last = blocks.at(-1);
    if (bullets && last?.bullets) last.lines.push(line);
    else blocks.push({ bullets, lines: [line] });
  }
  return (
    <div className="space-y-3 text-base leading-7 text-gray-800 [overflow-wrap:anywhere]">
      {blocks.map((block, index) =>
        block.bullets ? (
          <ul key={index} className="list-disc space-y-1 pl-5">
            {block.lines.map((line, item) => (
              <li key={item}>
                <Inline text={line.replace(/^\s*- /, '')} citeId={citeId} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            <Inline text={block.lines[0]} citeId={citeId} />
          </p>
        )
      )}
    </div>
  );
}
