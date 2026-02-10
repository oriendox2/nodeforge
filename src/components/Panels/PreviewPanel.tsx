import { useGraphStore } from '../../store';
import { nodeRegistry } from '../../engine/nodeRegistry';
import { CodeViewer } from '../shared/CodeViewer';
import { TableViewer } from '../shared/TableViewer';
import { TableData } from '../../engine/types';

export function PreviewPanel() {
  const selectedNodeId = useGraphStore((state) => state.selectedNodeId);
  const nodes = useGraphStore((state) => state.nodes);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const definition = selectedNode ? nodeRegistry.get(selectedNode.data.type) : null;
  const result = selectedNode?.data.result;

  if (!selectedNode || !definition) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-3 border-b border-[#3f3f5a]">
          <h2 className="text-sm font-semibold text-white">Preview</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-sm text-[#71717a] text-center">
            Select a node to view its output
          </p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-3 border-b border-[#3f3f5a]">
          <h2 className="text-sm font-semibold text-white">Preview</h2>
          <p className="text-xs text-[#71717a] mt-1">{definition.label}</p>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <p className="text-sm text-[#71717a]">No output yet</p>
            <p className="text-xs text-[#71717a] mt-1">Run the workflow to see results</p>
          </div>
        </div>
      </div>
    );
  }

  // Render result based on output port data types
  const outputs = definition.outputs;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#3f3f5a]">
        <h2 className="text-sm font-semibold text-white">Preview</h2>
        <p className="text-xs text-[#71717a] mt-1">{definition.label}</p>
        {result.tokenUsage && (
          <p className="text-xs text-[#71717a] mt-1">
            Tokens: {result.tokenUsage.input} in / {result.tokenUsage.output} out
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {result.error ? (
          <div className="p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
            <p className="text-sm text-red-400">{result.error}</p>
          </div>
        ) : (
          outputs.map((output) => {
            const data = result.data[output.id];
            if (data === undefined) return null;

            return (
              <div key={output.id}>
                <ResultViewer
                  data={data}
                  dataType={output.dataType}
                  label={output.label}
                />
              </div>
            );
          })
        )}

        {/* Show raw data if no specific outputs */}
        {outputs.length === 0 && Object.keys(result.data).length > 0 && (
          <CodeViewer
            code={JSON.stringify(result.data, null, 2)}
            language="json"
            title="Raw Output"
          />
        )}
      </div>
    </div>
  );
}

interface ResultViewerProps {
  data: any;
  dataType: string;
  label: string;
}

function ResultViewer({ data, dataType, label }: ResultViewerProps) {
  switch (dataType) {
    case 'code':
      if (typeof data === 'object' && data.content) {
        return (
          <CodeViewer
            code={data.content}
            language={data.language || 'text'}
            title={label}
          />
        );
      }
      return (
        <CodeViewer
          code={String(data)}
          language="text"
          title={label}
        />
      );

    case 'table':
      if (isTableData(data)) {
        return <TableViewer data={data} title={label} />;
      }
      // Try to convert array to table
      if (Array.isArray(data) && data.length > 0) {
        const headers = Object.keys(data[0]);
        const rows = data.map((item) => headers.map((h) => item[h]));
        return <TableViewer data={{ headers, rows }} title={label} />;
      }
      return (
        <CodeViewer
          code={JSON.stringify(data, null, 2)}
          language="json"
          title={label}
        />
      );

    case 'json':
      return (
        <CodeViewer
          code={JSON.stringify(data, null, 2)}
          language="json"
          title={label}
        />
      );

    case 'text':
      return (
        <div className="rounded-lg border border-[#3f3f5a] overflow-hidden bg-[#0f0f1a]">
          <div className="px-3 py-2 bg-[#1e1e2e] border-b border-[#3f3f5a]">
            <span className="text-xs text-[#a1a1aa]">{label}</span>
          </div>
          <div className="p-4 text-sm text-[#e4e4e7] whitespace-pre-wrap max-h-[400px] overflow-auto">
            {String(data)}
          </div>
        </div>
      );

    case 'file':
      return (
        <div className="rounded-lg border border-[#3f3f5a] overflow-hidden bg-[#0f0f1a]">
          <div className="px-3 py-2 bg-[#1e1e2e] border-b border-[#3f3f5a]">
            <span className="text-xs text-[#a1a1aa]">{label}</span>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2">
              <FileIcon />
              <span className="text-sm text-[#e4e4e7]">{data.name || data.path}</span>
            </div>
            {data.size && (
              <span className="text-xs text-[#71717a] ml-6">
                {formatFileSize(data.size)}
              </span>
            )}
          </div>
        </div>
      );

    default:
      return (
        <CodeViewer
          code={JSON.stringify(data, null, 2)}
          language="json"
          title={label}
        />
      );
  }
}

function isTableData(data: any): data is TableData {
  return (
    data &&
    typeof data === 'object' &&
    Array.isArray(data.headers) &&
    Array.isArray(data.rows)
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon() {
  return (
    <svg className="w-5 h-5 text-[#94a3b8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  );
}
