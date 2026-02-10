import { useState } from 'react';

interface CodeViewerProps {
  code: string;
  language?: string;
  title?: string;
  showLineNumbers?: boolean;
  maxHeight?: string;
}

export function CodeViewer({
  code,
  language = 'text',
  title,
  showLineNumbers = true,
  maxHeight = '400px',
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);

  const lines = code.split('\n');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-lg border border-[#3f3f5a] overflow-hidden bg-[#0f0f1a]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#1e1e2e] border-b border-[#3f3f5a]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[#a1a1aa] uppercase">{language}</span>
          {title && (
            <>
              <span className="text-[#3f3f5a]">|</span>
              <span className="text-xs text-[#a1a1aa]">{title}</span>
            </>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 text-xs text-[#a1a1aa] hover:text-white
                     bg-[#2a2a3e] hover:bg-[#3f3f5a] rounded transition-colors"
        >
          {copied ? (
            <>
              <CheckIcon />
              Copied
            </>
          ) : (
            <>
              <CopyIcon />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Code content */}
      <div
        className="overflow-auto font-mono text-sm"
        style={{ maxHeight }}
      >
        <table className="w-full">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className="hover:bg-[#1e1e2e]">
                {showLineNumbers && (
                  <td className="px-3 py-0.5 text-right text-[#71717a] select-none border-r border-[#3f3f5a] w-12">
                    {index + 1}
                  </td>
                )}
                <td className="px-3 py-0.5 text-[#e4e4e7] whitespace-pre">
                  {line || ' '}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CopyIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}
