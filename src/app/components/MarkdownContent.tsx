"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
// import rehypeHighlight from "rehype-highlight";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import hljs from "highlight.js";
// import rehypeHighlight from "rehype-highlight";
type MarkdownContentProps = {
  content: string;
  className?: string;
};

const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code || []), ["className"]],
    span: [...(defaultSchema.attributes?.span || []), ["className"]],
    div: [...(defaultSchema.attributes?.div || []), ["className"]],
    p: [...(defaultSchema.attributes?.p || []), ["className"]],
  },
};
// Auto-detect + wrap
function autoWrap(content: string): string {
  if (!content) return "";
  if (content.trim().startsWith("```")) return content;

  const detected = hljs.highlightAuto(content);
  const lang = detected.language || "plaintext";
  return `\`\`\`${lang}\n${content}\n\`\`\``;
}



export default function MarkdownContent({ content, className = "" }: MarkdownContentProps) {
  return (
    <div
       className={`markdown-content whitespace-pre-wrap break-words
        [&_pre]:overflow-x-auto [&_pre]:rounded-md 
        [&_pre]:p-3  [&_code]:text-sm [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 
       
        ${className}`}

    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw,[rehypeSanitize, sanitizeSchema]]}
      >
         {autoWrap(content)}

      </ReactMarkdown>
    </div>
  );
}
