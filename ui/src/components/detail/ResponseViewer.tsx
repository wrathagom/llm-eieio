"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { RunMentionRow } from "@/lib/types";

interface Props {
  content: string;
  mentions?: RunMentionRow[];
}

export function ResponseViewer({ content, mentions = [] }: Props) {
  const entityNames = new Set(mentions.map((m) => m.entityName));

  const pattern =
    entityNames.size > 0
      ? new RegExp(
          `(${[...entityNames]
            .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
            .join("|")})`,
          "gi"
        )
      : null;

  function highlightText(text: string): React.ReactNode[] {
    if (!pattern) return [text];
    const parts = text.split(pattern);
    return parts.map((part, i) => {
      const match = [...entityNames].find(
        (n) => n.toLowerCase() === part.toLowerCase()
      );
      if (match) {
        const mention = mentions.find(
          (m) => m.entityName.toLowerCase() === part.toLowerCase()
        );
        return (
          <mark
            key={i}
            className={`px-0.5 rounded font-medium ${
              mention?.recommended
                ? "bg-green-200 dark:bg-green-800"
                : "bg-yellow-200 dark:bg-yellow-800"
            }`}
            title={
              mention
                ? `${mention.sentiment} | pos: ${mention.position}`
                : undefined
            }
          >
            {part}
          </mark>
        );
      }
      return part;
    });
  }

  // Recursively walk React children and highlight text nodes
  function processChildren(children: React.ReactNode): React.ReactNode {
    return React.Children.map(children, (child) => {
      if (typeof child === "string") {
        return <>{highlightText(child)}</>;
      }
      if (React.isValidElement(child) && child.props.children) {
        return React.cloneElement(
          child as React.ReactElement<{ children?: React.ReactNode }>,
          {},
          processChildren(child.props.children)
        );
      }
      return child;
    });
  }

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p>{processChildren(children)}</p>,
          li: ({ children }) => <li>{processChildren(children)}</li>,
          td: ({ children }) => <td>{processChildren(children)}</td>,
          th: ({ children }) => <th>{processChildren(children)}</th>,
          h1: ({ children }) => <h1>{processChildren(children)}</h1>,
          h2: ({ children }) => <h2>{processChildren(children)}</h2>,
          h3: ({ children }) => <h3>{processChildren(children)}</h3>,
          h4: ({ children }) => <h4>{processChildren(children)}</h4>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
