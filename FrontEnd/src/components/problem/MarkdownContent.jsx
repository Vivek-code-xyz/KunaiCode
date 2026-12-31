import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { mdComponents } from "../markdownStyles";

export const MarkdownContent = ({ children }) => (
  <div className="space-y-3">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
      {children || ""}
    </ReactMarkdown>
  </div>
);