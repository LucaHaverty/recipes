import Markdown_ from "react-markdown";

/** Formatted notes and steps: paragraphs, lists, bold, italics and links. HTML is not allowed in. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-2 wrap-anywhere">
      <Markdown_
        components={{
          a: ({ href, children: text }) => (
            <a href={href} target="_blank" rel="noreferrer" className="text-accent underline">
              {text}
            </a>
          ),
          ul: ({ children: items }) => <ul className="list-disc pl-6">{items}</ul>,
          ol: ({ children: items }) => <ol className="list-decimal pl-6">{items}</ol>,
          h1: ({ children: text }) => <p className="font-semibold">{text}</p>,
          h2: ({ children: text }) => <p className="font-semibold">{text}</p>,
          h3: ({ children: text }) => <p className="font-semibold">{text}</p>,
          img: () => null,
        }}
      >
        {children}
      </Markdown_>
    </div>
  );
}
