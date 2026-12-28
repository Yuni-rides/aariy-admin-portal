import Markdown from "react-markdown";

/** Shows page text the way the storefront does. HTML in the text is shown as text, never run. */
export function PageMarkdown({ children }: { children: string }) {
  return (
    <div className="[&_a]:text-primary [&_a]:underline [&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mb-1 [&_h3]:mt-3 [&_h3]:font-semibold [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown>{children}</Markdown>
    </div>
  );
}
