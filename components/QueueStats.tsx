import React from 'react';
import { QueueItem, GenerationStatus } from '../types';
import { Activity, CheckCircle, AlertCircle, Clock } from 'lucide-react';

interface QueueStatsProps {
  queue: QueueItem[];
}

const QueueStats: React.FC<QueueStatsProps> = ({ queue }) => {
  const total = queue.length;
  const pending = queue.filter(i => i.status === GenerationStatus.PENDING).length;
  const processing = queue.filter(i => i.status === GenerationStatus.PROCESSING).length;
  const completed = queue.filter(i => i.status === GenerationStatus.COMPLETED).length;
  const failed = queue.filter(i => i.status === GenerationStatus.FAILED).length;

  const progress = total === 0 ? 0 : Math.round(((completed + failed) / total) * 100);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-surface p-4 rounded-xl border border-border flex items-center gap-3">
        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-500">
          <Activity size={20} />
        </div>
        <div>
          <p className="text-xs text-textMuted font-medium uppercase">Processing</p>
          <p className="text-xl font-bold text-textMain">{processing}</p>
        </div>
      </div>

      <div className="bg-surface p-4 rounded-xl border border-border flex items-center gap-3">
        <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-500">
          <CheckCircle size={20} />
        </div>
        <div>
          <p className="text-xs text-textMuted font-medium uppercase">Completed</p>
          <p className="text-xl font-bold text-textMain">{completed}</p>
        </div>
      </div>

      <div className="bg-surface p-4 rounded-xl border border-border flex items-center gap-3">
        <div className="p-2 bg-amber-500/20 rounded-lg text-amber-500">
          <Clock size={20} />
        </div>
        <div>
          <p className="text-xs text-textMuted font-medium uppercase">Pending</p>
          <p className="text-xl font-bold text-textMain">{pending}</p>
        </div>
      </div>

      <div className="bg-surface p-4 rounded-xl border border-border flex items-center gap-3">
        <div className="p-2 bg-rose-500/20 rounded-lg text-rose-500">
          <AlertCircle size={20} />
        </div>
        <div>
          <p className="text-xs text-textMuted font-medium uppercase">Failed</p>
          <p className="text-xl font-bold text-textMain">{failed}</p>
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="col-span-2 md:col-span-4 mt-2">
        <div className="h-2 w-full bg-input rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-textMuted mt-1">
          <span>Overall Progress</span>
          <span>{progress}%</span>
        </div>
      </div>
    </div>
  );
};

export default QueueStats;