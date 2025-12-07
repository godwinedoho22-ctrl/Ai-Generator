import React from 'react';
import { QueueItem, GenerationStatus } from '../types';
import { Download, AlertCircle, Loader2, RefreshCw, Pencil, X } from 'lucide-react';
import { sanitizeFilename } from '../services/gemini';

interface ImageGridProps {
  queue: QueueItem[];
  onEditRetry: (id: string) => void;
  onRetry: (id: string) => void;
  onCancel: (id: string) => void;
}

const ImageGrid: React.FC<ImageGridProps> = ({ queue, onEditRetry, onRetry, onCancel }) => {
  // We want to show items in reverse order of creation (newest first) or completion? 
  // Let's just show them in order, but maybe completed ones are more interesting.
  // Actually, usually users want to show items in order.
  
  // We only show items that are processing, completed, or failed. Pending items usually clutter the view until started.
  const visibleItems = queue.filter(item => item.status !== GenerationStatus.PENDING);

  if (visibleItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-textMuted border-2 border-dashed border-border rounded-xl bg-input">
        <div className="mb-4 p-4 bg-surface rounded-full">
            <Loader2 className="animate-spin-slow opacity-0" size={32} />
        </div>
        <p className="text-lg">No active generations.</p>
        <p className="text-sm">Upload a prompt file to start.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {visibleItems.map((item) => (
        <div 
          key={item.id} 
          className="group relative bg-surface rounded-xl border border-border overflow-hidden shadow-lg transition-all hover:border-textMuted"
        >
          {/* Image Area */}
          <div className="aspect-square bg-input relative flex items-center justify-center">
            {item.status === GenerationStatus.COMPLETED && item.imageUrl ? (
              <img 
                src={item.imageUrl} 
                alt={item.prompt} 
                className="w-full h-full object-cover"
              />
            ) : item.status === GenerationStatus.FAILED ? (
              <div className="text-rose-500 flex flex-col items-center p-4 text-center w-full px-4">
                <AlertCircle size={32} className="mb-2" />
                <span className="text-xs font-bold mb-1">Generation Failed</span>
                <p className="text-[10px] text-rose-400 line-clamp-2 mb-3 leading-tight h-8 overflow-hidden">{item.error || 'Unknown error'}</p>
                <div className="flex gap-2 w-full">
                    <button 
                      onClick={() => onRetry(item.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-rose-500 text-white hover:bg-rose-600 rounded-lg text-[11px] font-medium transition-colors shadow-sm"
                    >
                      <RefreshCw size={12} /> Retry
                    </button>
                    <button 
                      onClick={() => onEditRetry(item.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg text-[11px] font-medium transition-colors"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-primary w-full h-full p-4">
                <Loader2 size={32} className="animate-spin mb-2" />
                <span className="text-xs text-textMuted mb-3">Generating...</span>
                {item.status === GenerationStatus.PROCESSING && (
                    <button
                        onClick={() => onCancel(item.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-background border border-border hover:border-rose-400 hover:text-rose-500 rounded-lg text-[10px] text-textMuted transition-all shadow-sm"
                    >
                        <X size={12} /> Cancel
                    </button>
                )}
              </div>
            )}
            
            {/* Overlay for Completed items */}
            {item.status === GenerationStatus.COMPLETED && (
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <a 
                  href={item.imageUrl} 
                  download={`${sanitizeFilename(item.prompt)}.png`}
                  className="p-2 bg-white text-slate-900 rounded-full hover:bg-slate-200 transition-colors"
                  title="Download Image"
                >
                  <Download size={20} />
                </a>
              </div>
            )}
          </div>

          {/* Info Area */}
          <div className="p-3 border-t border-border">
            <p className="text-xs text-textMuted line-clamp-2 min-h-[2.5em]" title={item.prompt}>
              {item.prompt}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ImageGrid;