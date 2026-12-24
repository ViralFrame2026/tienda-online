import Link from "next/link";
import Markdown from "react-markdown";

/** Contenido editable del panel. react-markdown no interpreta HTML crudo. */
export function StoreMarkdown({ children }: { children: string }) {
  return (
    <div className="prose-store max-w-[68ch]">
      <Markdown disallowedElements={["img"]} components={{
        h1: ({ children }) => <h2>{children}</h2>,
        a: ({ href = "", children }) => href.startsWith("/") && !href.startsWith("//") ? <Link href={href}>{children}</Link>
          : <a href={href} {...(/^https?:/.test(href) && { target: "_blank", rel: "noopener noreferrer" })}>{children}</a>,
      }}>{children}</Markdown>
    </div>
  );
}
