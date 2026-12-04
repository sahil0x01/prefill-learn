import katex from 'katex';

function math(src: string, display: boolean) {
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: false, output: 'html' });
  } catch {
    return null;
  }
}

function inline(text: string, key: string) {
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+`)/g);
  return parts.map((part, i) => {
    const k = `${key}-${i}`;
    if (part.startsWith('$$') && part.endsWith('$$')) {
      const html = math(part.slice(2, -2), true);
      return html ? (
        <span class="rt-math rt-math--display" key={k} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <span key={k}>{part}</span>
      );
    }
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const html = math(part.slice(1, -1), false);
      return html ? (
        <span class="rt-math" key={k} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <span key={k}>{part}</span>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={k}>{part.slice(1, -1)}</code>;
    }
    return <span key={k}>{part}</span>;
  });
}

export default function RichText({ text }: { text: string }) {
  const blocks = text.split(/```(\w*)\n?([\s\S]*?)```/g);
  const out: preact.JSX.Element[] = [];
  for (let i = 0; i < blocks.length; i += 3) {
    const prose = blocks[i];
    if (prose?.trim()) {
      const paragraphs = prose.split(/\n{2,}/);
      paragraphs.forEach((paragraph, p) => {
        if (!paragraph.trim()) return;
        out.push(
          <p class="rt-p" key={`p-${i}-${p}`}>
            {inline(paragraph, `p-${i}-${p}`)}
          </p>,
        );
      });
    }
    const lang = blocks[i + 1];
    const code = blocks[i + 2];
    if (code !== undefined) {
      out.push(
        <pre class="rt-pre" key={`c-${i}`}>
          <code data-lang={lang || undefined}>{code.replace(/\n$/, '')}</code>
        </pre>,
      );
    }
  }
  return <div class="rt">{out}</div>;
}
