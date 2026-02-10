import { useState, useCallback } from 'react';
import { TableData } from '../../engine/types';

interface TableViewerProps {
  data: TableData;
  title?: string;
  editable?: boolean;
  onDataChange?: (data: TableData) => void;
  maxHeight?: string;
}

export function TableViewer({
  data,
  title,
  editable = false,
  onDataChange,
  maxHeight = '400px',
}: TableViewerProps) {
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleCellDoubleClick = useCallback((row: number, col: number, value: any) => {
    if (!editable) return;
    setEditingCell({ row, col });
    setEditValue(String(value ?? ''));
  }, [editable]);

  const handleCellBlur = useCallback(() => {
    if (!editingCell || !onDataChange) {
      setEditingCell(null);
      return;
    }

    const newRows = [...data.rows];
    newRows[editingCell.row] = [...newRows[editingCell.row]];
    newRows[editingCell.row][editingCell.col] = editValue;

    onDataChange({ ...data, rows: newRows });
    setEditingCell(null);
  }, [editingCell, editValue, data, onDataChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCellBlur();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  }, [handleCellBlur]);

  const handleExportCSV = useCallback(() => {
    const csvContent = [
      data.headers.join(','),
      ...data.rows.map(row =>
        row.map(cell => {
          const str = String(cell ?? '');
          return str.includes(',') ? `"${str}"` : str;
        }).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title || 'table'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [data, title]);

  return (
    <div className="rounded-lg border border-[#3f3f5a] overflow-hidden bg-[#0f0f1a]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#1e1e2e] border-b border-[#3f3f5a]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#a1a1aa]">
            {data.rows.length} rows × {data.headers.length} columns
          </span>
          {title && (
            <>
              <span className="text-[#3f3f5a]">|</span>
              <span className="text-xs text-[#a1a1aa]">{title}</span>
            </>
          )}
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1 px-2 py-1 text-xs text-[#a1a1aa] hover:text-white
                     bg-[#2a2a3e] hover:bg-[#3f3f5a] rounded transition-colors"
        >
          <DownloadIcon />
          Export CSV
        </button>
      </div>

      {/* Table content */}
      <div className="overflow-auto" style={{ maxHeight }}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#1e1e2e]">
            <tr>
              {data.headers.map((header, index) => (
                <th
                  key={index}
                  className="px-3 py-2 text-left text-xs font-medium text-[#a1a1aa] uppercase tracking-wider border-b border-[#3f3f5a]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a2a3e]">
            {data.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-[#1e1e2e]">
                {row.map((cell, colIndex) => (
                  <td
                    key={colIndex}
                    className={`px-3 py-2 text-[#e4e4e7] ${editable ? 'cursor-pointer' : ''}`}
                    onDoubleClick={() => handleCellDoubleClick(rowIndex, colIndex, cell)}
                  >
                    {editingCell?.row === rowIndex && editingCell?.col === colIndex ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleCellBlur}
                        onKeyDown={handleKeyDown}
                        autoFocus
                        className="w-full px-1 py-0.5 bg-[#2a2a3e] border border-[#6366f1] rounded text-white focus:outline-none"
                      />
                    ) : (
                      <span className="block truncate max-w-[200px]" title={String(cell ?? '')}>
                        {cell ?? ''}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {data.rows.length === 0 && (
          <div className="flex items-center justify-center py-8 text-[#71717a]">
            No data
          </div>
        )}
      </div>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
      />
    </svg>
  );
}
