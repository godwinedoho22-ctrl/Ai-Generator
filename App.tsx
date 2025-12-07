import React, { useState, useEffect, useCallback, useRef } from 'react';
import JSZip from 'jszip';
import { Upload, Play, Ban, Download, FileText, LayoutGrid, Mic, Image as ImageIcon, Plus, Volume2, Loader2, Video, AlertCircle, RefreshCcw } from 'lucide-react';

// Components
import SettingsPanel from './components/SettingsPanel';
import QueueStats from './components/QueueStats';
import ImageGrid from './components/ImageGrid';
import LandingPage from './components/LandingPage';
import ThemeToggle from './components/ThemeToggle';

// Services & Types
import { generateImage, generateSpeech, generateVideoTutorial, sanitizeFilename } from './services/gemini';
import { QueueItem, GenerationStatus, AppConfig, MODELS, TTS_VOICES, Subscription, PlanType } from './types';

// Simple ID Generator
const generateId = () => Math.random().toString(36).substr(2, 9);
const generateKey = () => `sk_${Math.random().toString(36).substr(2, 8)}_${Date.now().toString(36)}`;

// Helper function to handle file downloads without external dependencies
const saveAs = (blob: Blob, fileName: string) => {
  const link = document.createElement('a');
  if (link.download !== undefined) { 
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

// Internal Modal Component
interface EditModalProps {
  isOpen: boolean;
  initialPrompt: string;
  onClose: () => void;
  onConfirm: (newPrompt: string) => void;
}

const EditModal: React.FC<EditModalProps> = ({ isOpen, initialPrompt, onClose, onConfirm }) => {
  const [prompt, setPrompt] = useState(initialPrompt);

  useEffect(() => {
    setPrompt(initialPrompt);
  }, [initialPrompt]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-lg shadow-2xl transform scale-100 transition-all">
        <h3 className="text-xl font-bold mb-4 text-textMain">Edit Prompt & Retry</h3>
        <div className="space-y-4">
            <div>
                <label className="text-xs font-medium text-textMuted mb-1.5 block">Prompt</label>
                <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full h-32 bg-input border border-border rounded-xl p-4 text-textMain focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none leading-relaxed"
                placeholder="Enter prompt..."
                />
            </div>
            <div className="flex justify-end gap-3 pt-2">
            <button 
                onClick={onClose} 
                className="px-4 py-2 rounded-lg text-textMuted hover:bg-input font-medium text-sm transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={() => onConfirm(prompt)} 
                disabled={!prompt.trim()}
                className="px-4 py-2 bg-primary hover:bg-primary/90 rounded-lg text-white font-medium text-sm transition-colors disabled:opacity-50"
            >
                Save & Add to Queue
            </button>
            </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'images' | 'tts' | 'video'>('images');

  // --- Image Gen State ---
  const [config, setConfig] = useState<AppConfig>({
    model: MODELS.FAST,
    concurrency: 2,
    aspectRatio: '16:9',
    isHighQuality: false,
    stylePrompt: '',
    referenceImage: null,
    videoDuration: 5,
    videoResolution: '1080p',
    videoAspectRatio: '16:9',
    ttsVoice: TTS_VOICES[0].value,
    imageSize: '1K',
    seed: undefined,
  });
  
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [editingItem, setEditingItem] = useState<{id: string, prompt: string} | null>(null);
  
  // Daily Usage & Subscription State
  const [dailyUsage, setDailyUsage] = useState(0);
  const [videoDailyUsage, setVideoDailyUsage] = useState(0);
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- TTS State ---
  const [ttsText, setTtsText] = useState('');
  const [ttsStatus, setTtsStatus] = useState<'idle' | 'generating' | 'playing' | 'error'>('idle');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Video State ---
  const [videoTopic, setVideoTopic] = useState('');
  const [videoStatus, setVideoStatus] = useState<'idle' | 'generating' | 'completed' | 'error'>('idle');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  // Derived Image stats
  const completedItems = queue.filter(i => i.status === GenerationStatus.COMPLETED);
  const hasItems = queue.length > 0;

  // Calculate Limits
  const dailyLimit = subscription?.plan === 'MONTHLY' ? Infinity : (subscription?.plan === 'WEEKLY' ? 1000 : 0);
  const videoDailyLimit = subscription?.plan === 'MONTHLY' ? 50 : (subscription?.plan === 'WEEKLY' ? 5 : 0);

  // Initialize Data from LocalStorage
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const storedDate = localStorage.getItem('batchGenius_date');
    
    // Image Count
    const storedCount = localStorage.getItem('batchGenius_count');
    // Video Count
    const storedVideoCount = localStorage.getItem('batchGenius_video_count');

    if (storedDate === today) {
        if (storedCount) setDailyUsage(parseInt(storedCount, 10));
        if (storedVideoCount) setVideoDailyUsage(parseInt(storedVideoCount, 10));
    } else {
        localStorage.setItem('batchGenius_date', today);
        localStorage.setItem('batchGenius_count', '0');
        localStorage.setItem('batchGenius_video_count', '0');
        setDailyUsage(0);
        setVideoDailyUsage(0);
    }

    // 2. Check Subscription
    const storedSub = localStorage.getItem('batchGenius_subscription');
    if (storedSub) {
      try {
        const sub: Subscription = JSON.parse(storedSub);
        if (Date.now() < sub.expiry) {
          setSubscription(sub);
        } else {
          localStorage.removeItem('batchGenius_subscription');
          localStorage.removeItem('batchGenius_access_key'); // Clear key on expiry
        }
      } catch (e) {
        localStorage.removeItem('batchGenius_subscription');
      }
    }
  }, []);

  const incrementDailyUsage = () => {
    setDailyUsage(prev => {
        const newCount = prev + 1;
        localStorage.setItem('batchGenius_count', newCount.toString());
        return newCount;
    });
  };

  const incrementVideoUsage = () => {
    setVideoDailyUsage(prev => {
        const newCount = prev + 1;
        localStorage.setItem('batchGenius_video_count', newCount.toString());
        return newCount;
    });
  };

  const handleSubscribe = async (plan: PlanType): Promise<string> => {
    const now = Date.now();
    let expiry = now;
    
    if (plan === 'WEEKLY') {
      expiry += 7 * 24 * 60 * 60 * 1000; 
    } else {
      expiry += 30 * 24 * 60 * 60 * 1000; 
    }

    const newSub: Subscription = { plan, expiry };
    const key = generateKey();
    
    // In a real app, we would store this Key in a DB.
    // Here we act as if the key encodes the plan (for simplicity in "Login" simulation)
    // We'll store the plan in local storage, and the key in local storage.
    
    localStorage.setItem('batchGenius_subscription', JSON.stringify(newSub));
    localStorage.setItem('batchGenius_access_key', key); // Store for auto-login logic if needed
    
    setSubscription(newSub);
    return key;
  };

  const handleLogin = (key: string): boolean => {
    // STRICT LOGIN CHECK: Only allow the specific mock token
    if (key === 'MOCKTOKEN7RTQ') {
        const mockSub: Subscription = {
            plan: 'MONTHLY', // Grant Monthly access for this token
            expiry: Date.now() + 30 * 24 * 60 * 60 * 1000
        };
        localStorage.setItem('batchGenius_subscription', JSON.stringify(mockSub));
        setSubscription(mockSub);
        return true;
    }
    return false;
  };

  // --- Image Logic ---

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const addPromptsToQueue = (text: string) => {
    if (!text) return;
    const prompts = text.split(/\r?\n/).filter(line => line.trim().length > 0);
    const newItems: QueueItem[] = prompts.map(prompt => ({
      id: generateId(),
      prompt: prompt.trim(),
      status: GenerationStatus.PENDING,
      timestamp: Date.now(),
    }));
    setQueue(prev => [...prev, ...newItems]);
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      addPromptsToQueue(text);
    };
    reader.readAsText(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleManualSubmit = () => {
    addPromptsToQueue(manualInput);
    // setManualInput(''); // Kept intentionally to allow reuse of prompts after queue clear
  };

  // Edit & Retry Logic
  const handleEditRetry = (id: string) => {
    const item = queue.find(i => i.id === id);
    if (item) {
      setEditingItem({ id: item.id, prompt: item.prompt });
    }
  };

  const handleConfirmRetry = (newPrompt: string) => {
    if (!editingItem) return;
    
    setQueue(prev => prev.map(item => 
      item.id === editingItem.id 
        ? { ...item, prompt: newPrompt, status: GenerationStatus.PENDING, error: undefined }
        : item
    ));
    setEditingItem(null);
  };

  const handleRetry = (id: string) => {
    setQueue(prev => prev.map(item => 
      item.id === id 
        ? { ...item, status: GenerationStatus.PENDING, error: undefined }
        : item
    ));
  };

  const handleCancel = (id: string) => {
    setQueue(prev => prev.map(item =>
      item.id === id
        ? { ...item, status: GenerationStatus.FAILED, error: 'Cancelled by user' }
        : item
    ));
  };

  // Queue Processing Logic
  useEffect(() => {
    if (!isProcessing) return;

    // Check limit
    if (dailyUsage >= dailyLimit) {
        setIsProcessing(false);
        alert(`Daily image limit of ${dailyLimit === Infinity ? 'Unlimited' : dailyLimit} reached!`);
        return;
    }

    const activeWorkers = queue.filter(item => item.status === GenerationStatus.PROCESSING).length;
    const pendingItems = queue.filter(item => item.status === GenerationStatus.PENDING);

    if (activeWorkers < config.concurrency && pendingItems.length > 0) {
      const slotsAvailable = config.concurrency - activeWorkers;
      const itemsToStart = pendingItems.slice(0, slotsAvailable);

      setQueue(prev => prev.map(item => 
        itemsToStart.some(startItem => startItem.id === item.id)
          ? { ...item, status: GenerationStatus.PROCESSING }
          : item
      ));

      itemsToStart.forEach(item => {
        generateImage(item.prompt, config)
          .then(imageUrl => {
            setQueue(prev => prev.map(i => 
              i.id === item.id && i.status === GenerationStatus.PROCESSING
                ? { ...i, status: GenerationStatus.COMPLETED, imageUrl } 
                : i
            ));
            incrementDailyUsage();
          })
          .catch(error => {
             setQueue(prev => prev.map(i => 
              i.id === item.id && i.status === GenerationStatus.PROCESSING
                ? { ...i, status: GenerationStatus.FAILED, error: error.message } 
                : i
            ));
          });
      });
    }

    const isDone = queue.every(item => 
      item.status === GenerationStatus.COMPLETED || 
      item.status === GenerationStatus.FAILED
    );
    
    if (isDone && queue.length > 0) {
      setIsProcessing(false);
    }

  }, [isProcessing, queue, config, dailyUsage, dailyLimit]);

  const handleRestart = () => {
    if (confirm("Are you sure you want to restart? All current progress will be lost.")) {
      // Reload the page to fully reset the application state while preserving the session
      window.location.reload();
    }
  };

  const handleDownloadZip = async () => {
    if (completedItems.length === 0) return;

    const zip = new JSZip();
    const folder = zip.folder("generated_images");
    
    completedItems.forEach(item => {
      if (item.imageUrl) {
        const base64Data = item.imageUrl.split(',')[1];
        const filename = `${sanitizeFilename(item.prompt)}.png`;
        folder?.file(filename, base64Data, { base64: true });
      }
    });

    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, "batch_genius_images.zip");
  };

  // --- TTS Logic ---

  const handleGenerateSpeech = async () => {
    if (!ttsText.trim()) return;
    setTtsStatus('generating');
    setTtsError(null);
    setTtsAudioUrl(null);

    try {
      const blob = await generateSpeech(ttsText, config.ttsVoice || 'Puck');
      const url = URL.createObjectURL(blob);
      setTtsAudioUrl(url);
      setTtsStatus('idle');
    } catch (e: any) {
      setTtsError(e.message);
      setTtsStatus('error');
    }
  };

  const handleDownloadSpeech = () => {
    if (ttsAudioUrl) {
      // Fetch blob from blob url to download (or just click link)
      const link = document.createElement('a');
      link.href = ttsAudioUrl;
      link.download = `speech-${sanitizeFilename(ttsText)}.wav`;
      link.click();
    }
  };

  // --- Video Logic ---
  const handleGenerateVideo = async () => {
    if (!videoTopic.trim()) return;
    
    if (videoDailyUsage >= videoDailyLimit) {
        alert("Daily video limit reached for your plan.");
        return;
    }

    setVideoStatus('generating');
    setVideoError(null);
    setVideoUrl(null);

    try {
      // Pass the configured params to the service
      const url = await generateVideoTutorial(videoTopic, config);
      setVideoUrl(url);
      setVideoStatus('completed');
      incrementVideoUsage();
    } catch (e: any) {
      setVideoError(e.message);
      setVideoStatus('error');
    }
  };

  const handleClearVideo = () => {
    setVideoUrl(null);
    setVideoTopic('');
    setVideoStatus('idle');
    setVideoError(null);
  };

  // --- Conditional Rendering based on Subscription ---
  if (!subscription) {
    return <LandingPage onSubscribe={handleSubscribe} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-background text-textMain flex flex-col font-sans transition-colors duration-300">
      
      {/* Edit Modal */}
      <EditModal 
        isOpen={!!editingItem}
        initialPrompt={editingItem?.prompt || ''}
        onClose={() => setEditingItem(null)}
        onConfirm={handleConfirmRetry}
      />

      {/* Header */}
      <header className="bg-surface border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-md transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-primary to-secondary p-2 rounded-lg shadow-lg">
            <LayoutGrid size={24} className="text-white" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-textMain to-textMuted">
            BatchGenius
          </h1>
        </div>
        
        {/* Tab Navigation */}
        <div className="flex bg-input p-1 rounded-lg border border-border overflow-x-auto max-w-xl">
           <button 
             onClick={() => setActiveTab('images')}
             className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'images' ? 'bg-surface text-textMain shadow-sm' : 'text-textMuted hover:text-textMain'}`}
           >
             <ImageIcon size={16} />
             Images
           </button>
           <button 
             onClick={() => setActiveTab('tts')}
             className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'tts' ? 'bg-surface text-textMain shadow-sm' : 'text-textMuted hover:text-textMain'}`}
           >
             <Mic size={16} />
             Speech
           </button>
           <button 
             onClick={() => setActiveTab('video')}
             className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'video' ? 'bg-surface text-textMain shadow-sm' : 'text-textMuted hover:text-textMain'}`}
           >
             <Video size={16} />
             Tutorials
           </button>
        </div>

        {/* Global Action (only for Image Mode) */}
        <div className="w-40 flex justify-end gap-2 items-center">
           <ThemeToggle />
           
           {activeTab === 'images' && hasItems && (
               <button 
                onClick={() => setIsProcessing(!isProcessing)}
                disabled={queue.every(i => i.status === GenerationStatus.COMPLETED || i.status === GenerationStatus.FAILED)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-all justify-center ${
                  isProcessing 
                    ? 'bg-rose-500/10 text-rose-500 border border-rose-500/50 hover:bg-rose-500/20' 
                    : 'bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isProcessing ? <Ban size={18} /> : <Play size={18} />}
              </button>
           )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-6">
        
        {activeTab === 'images' ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Sidebar */}
                <div className="lg:col-span-1 order-2 lg:order-1">
                    <SettingsPanel 
                        config={config} 
                        setConfig={setConfig} 
                        disabled={isProcessing} 
                        dailyUsage={dailyUsage}
                        dailyLimit={dailyLimit}
                        videoDailyUsage={videoDailyUsage}
                        videoDailyLimit={videoDailyLimit}
                        subscription={subscription}
                        activeTab="images"
                    />
                </div>

                {/* Dashboard */}
                <div className="lg:col-span-3 order-1 lg:order-2 space-y-6">
                
                {/* Upload & Input Area */}
                {!hasItems && (
                    <div className="flex flex-col gap-6">
                        {/* File Drag Drop */}
                        <div 
                        onDragEnter={handleDrag} 
                        onDragLeave={handleDrag} 
                        onDragOver={handleDrag} 
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer bg-surface/50 group ${
                            dragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-textMuted'
                        }`}
                        onClick={() => fileInputRef.current?.click()}
                        >
                            <input 
                                ref={fileInputRef} 
                                type="file" 
                                accept=".txt,.csv" 
                                className="hidden" 
                                onChange={handleFileInput} 
                            />
                            <div className="w-12 h-12 bg-input group-hover:bg-border transition-colors rounded-full flex items-center justify-center mb-4 text-primary">
                                <Upload size={24} />
                            </div>
                            <h3 className="text-lg font-semibold mb-1 text-textMain">Upload Prompts File</h3>
                            <p className="text-textMuted text-sm">
                                Drag and drop a text file (.txt)
                            </p>
                        </div>

                        <div className="relative flex items-center justify-center">
                             <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border"></div></div>
                             <span className="relative bg-background px-3 text-sm text-textMuted">OR</span>
                        </div>

                        {/* Manual Text Input */}
                        <div className="bg-surface rounded-xl border border-border p-6">
                            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-textMain">
                                <FileText size={18} className="text-textMuted"/> 
                                Manual Input
                            </h3>
                            <textarea 
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                                placeholder="Enter prompts here, one per line..."
                                className="w-full h-32 bg-input border border-border rounded-lg p-3 text-textMain placeholder-textMuted focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none mb-3"
                            />
                            <div className="flex justify-end">
                                <button 
                                    onClick={handleManualSubmit}
                                    disabled={!manualInput.trim()}
                                    className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Plus size={16} />
                                    Add to Queue
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Stats & Actions */}
                {hasItems && (
                    <div className="animate-fade-in">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                        <h2 className="text-lg font-bold text-textMain">Progress Dashboard</h2>
                        <div className="flex gap-2">
                            <button 
                                onClick={handleDownloadZip}
                                disabled={completedItems.length === 0}
                                className="flex items-center gap-2 px-3 py-2 bg-input hover:bg-border border border-border rounded-lg text-sm transition-colors disabled:opacity-50 text-textMain"
                            >
                                <Download size={16} />
                                Download All ({completedItems.length})
                            </button>
                            <button 
                                onClick={handleRestart}
                                className="flex items-center gap-2 px-3 py-2 bg-input hover:bg-rose-900/10 border border-border hover:border-rose-500 text-rose-500 rounded-lg text-sm transition-colors"
                            >
                                <RefreshCcw size={16} />
                                Restart
                            </button>
                        </div>
                    </div>

                    <QueueStats queue={queue} />
                    
                    <div className="mt-8">
                        <h3 className="text-lg font-bold mb-4 text-textMain">Gallery</h3>
                        <ImageGrid queue={queue} onEditRetry={handleEditRetry} onRetry={handleRetry} onCancel={handleCancel} />
                    </div>
                    </div>
                )}
                </div>
            </div>
        ) : activeTab === 'tts' ? (
            // --- TTS View ---
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Sidebar */}
                <div className="lg:col-span-1 order-2 lg:order-1">
                    <SettingsPanel 
                        config={config} 
                        setConfig={setConfig} 
                        disabled={ttsStatus === 'generating'} 
                        dailyUsage={dailyUsage}
                        dailyLimit={dailyLimit}
                        videoDailyUsage={videoDailyUsage}
                        videoDailyLimit={videoDailyLimit}
                        subscription={subscription}
                        activeTab="tts"
                    />
                </div>
                
                {/* Main Content */}
                <div className="lg:col-span-3 order-1 lg:order-2">
                    <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-xl">
                        <div className="p-8 border-b border-border">
                            <h2 className="text-2xl font-bold text-textMain mb-2 flex items-center gap-3">
                                <div className="bg-primary/20 p-2 rounded-lg text-primary">
                                    <Volume2 size={24} />
                                </div>
                                AI Text to Speech
                            </h2>
                            <p className="text-textMuted">Convert your text into lifelike speech using Gemini's advanced audio models.</p>
                        </div>

                        <div className="p-8 space-y-6">
                            {/* Text Input */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-textMuted">Input Text</label>
                                <textarea 
                                    value={ttsText}
                                    onChange={(e) => setTtsText(e.target.value.slice(0, 4000))}
                                    placeholder="Type something to hear it spoken..."
                                    className="w-full h-40 bg-input border border-border rounded-xl p-4 text-textMain placeholder-textMuted focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none text-lg leading-relaxed"
                                    maxLength={4000}
                                />
                                <div className="text-right text-xs text-textMuted">{ttsText.length} / 4000</div>
                            </div>
                            
                            {/* Output Area */}
                            <div className="space-y-4">
                                <label className="text-sm font-medium text-textMuted">Generated Audio</label>
                                <div className="bg-input border border-border rounded-xl p-6 min-h-[200px] flex flex-col items-center justify-center text-center">
                                    {ttsStatus === 'generating' ? (
                                        <div className="flex flex-col items-center gap-3 text-primary animate-pulse">
                                            <Loader2 size={32} className="animate-spin" />
                                            <span className="text-sm">Generating Speech...</span>
                                        </div>
                                    ) : ttsAudioUrl ? (
                                        <div className="w-full max-w-md space-y-4 animate-fade-in">
                                            <audio controls src={ttsAudioUrl} className="w-full" ref={audioRef} autoPlay />
                                            <button 
                                                onClick={handleDownloadSpeech}
                                                className="w-full py-2 bg-surface hover:bg-border border border-border rounded-lg text-sm text-textMain transition-colors flex items-center justify-center gap-2"
                                            >
                                                <Download size={16} />
                                                Download .WAV
                                            </button>
                                        </div>
                                    ) : ttsError ? (
                                        <div className="text-rose-400 text-sm px-4">
                                            <p className="font-bold mb-1">Error Generating Audio</p>
                                            <p>{ttsError}</p>
                                        </div>
                                    ) : (
                                        <div className="text-textMuted flex flex-col items-center gap-2">
                                            <Mic size={24} className="opacity-20" />
                                            <span className="text-sm">Ready to generate</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Generate Button */}
                            <div className="pt-4 border-t border-border flex justify-end">
                                <button
                                    onClick={handleGenerateSpeech}
                                    disabled={!ttsText.trim() || ttsStatus === 'generating'}
                                    className="bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {ttsStatus === 'generating' ? <Loader2 className="animate-spin" /> : <Volume2 />}
                                    Generate Speech
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        ) : (
             // --- Video View ---
             <div className="max-w-[1600px] w-full mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-1 order-2 lg:order-1">
                    <SettingsPanel 
                        config={config} 
                        setConfig={setConfig} 
                        disabled={videoStatus === 'generating'} 
                        dailyUsage={dailyUsage}
                        dailyLimit={dailyLimit}
                        videoDailyUsage={videoDailyUsage}
                        videoDailyLimit={videoDailyLimit}
                        subscription={subscription}
                        activeTab="video"
                    />
                </div>
                <div className="lg:col-span-3 order-1 lg:order-2">
                    <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-xl">
                         {/* Header */}
                         <div className="p-8 border-b border-border">
                            <h2 className="text-2xl font-bold text-textMain mb-2 flex items-center gap-3">
                                <div className="bg-emerald-500/20 p-2 rounded-lg text-emerald-500">
                                    <Video size={24} />
                                </div>
                                AI Video Tutorials
                            </h2>
                            <p className="text-textMuted">Generate short, high-quality video clips for tutorials and demos using Veo.</p>
                        </div>
                        
                        <div className="p-8 space-y-6">
                             {/* Input */}
                             <div className="space-y-2">
                                <label className="text-sm font-medium text-textMuted">Video Topic / Prompt</label>
                                <textarea 
                                    value={videoTopic}
                                    onChange={(e) => setVideoTopic(e.target.value)}
                                    placeholder="Describe the video you want to generate (e.g., A futuristic dashboard showing real-time data analytics)..."
                                    className="w-full h-32 bg-input border border-border rounded-xl p-4 text-textMain placeholder-textMuted focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none leading-relaxed"
                                />
                             </div>

                             {/* Output Display */}
                             <div className="bg-input border border-border rounded-xl p-6 min-h-[300px] flex flex-col items-center justify-center text-center">
                                 {videoStatus === 'generating' ? (
                                    <div className="flex flex-col items-center gap-4 text-emerald-500 animate-pulse">
                                        <Loader2 size={48} className="animate-spin" />
                                        <div>
                                            <p className="font-bold text-lg">Generating Video...</p>
                                            <p className="text-sm opacity-80">This usually takes 1-2 minutes.</p>
                                        </div>
                                    </div>
                                 ) : videoUrl ? (
                                     <div className="w-full space-y-4 animate-fade-in relative group">
                                         <video controls src={videoUrl} className="w-full max-h-[500px] rounded-lg shadow-lg bg-black" />
                                         <div className="flex justify-between items-center mt-2">
                                            <button
                                                onClick={handleClearVideo}
                                                className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-input text-textMuted hover:text-rose-500 rounded-lg text-sm font-medium transition-colors border border-border"
                                            >
                                                <RefreshCcw size={16} /> New Video
                                            </button>
                                            <a href={videoUrl} download={`video_${Date.now()}.mp4`} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors">
                                                <Download size={18} /> Download MP4
                                            </a>
                                         </div>
                                     </div>
                                 ) : videoError ? (
                                    <div className="text-rose-400 max-w-md">
                                        <AlertCircle size={32} className="mx-auto mb-2" />
                                        <p className="font-bold mb-1">Generation Failed</p>
                                        <p className="text-sm">{videoError}</p>
                                    </div>
                                 ) : (
                                     <div className="text-textMuted flex flex-col items-center gap-3">
                                         <Video size={48} className="opacity-20" />
                                         <p>Ready to create.</p>
                                     </div>
                                 )}
                             </div>

                             {/* Action Button */}
                             <div className="flex justify-end pt-2">
                                <button 
                                    onClick={handleGenerateVideo}
                                    disabled={!videoTopic.trim() || videoStatus === 'generating'}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50 flex items-center gap-2"
                                >
                                    {videoStatus === 'generating' ? <Loader2 className="animate-spin" /> : <Play fill="currentColor" />}
                                    Generate Video
                                </button>
                             </div>
                        </div>
                    </div>
                </div>
             </div>
        )}

      </main>
    </div>
  );
};

export default App;