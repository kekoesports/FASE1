import type { ReactNode } from "react";

function emphasis(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

export function ArticleBody({ body }: { body: string }) {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let items: string[] = [];
  function flush() {
    if (paragraph.length) blocks.push(<p key={blocks.length}>{emphasis(paragraph.join(" "))}</p>);
    if (items.length) blocks.push(<ul key={blocks.length}>{items.map((item, i) => <li key={i}>{emphasis(item)}</li>)}</ul>);
    paragraph = [];
    items = [];
  }
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      blocks.push(<h2 key={blocks.length}>{emphasis(line.slice(3))}</h2>);
    } else if (line.startsWith("- ")) {
      if (paragraph.length) flush();
      items.push(line.slice(2));
    } else {
      if (items.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return <div className="story-prose">{blocks}</div>;
}
