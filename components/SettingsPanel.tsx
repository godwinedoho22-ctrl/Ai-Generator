import React, { useRef, useEffect } from 'react';
import { AppConfig, ASPECT_RATIOS, VIDEO_ASPECT_RATIOS, Subscription, TTS_VOICES } from '../types';
import { Settings, Zap, Star, ImagePlus, X, BarChart, Crown, Video, Mic } from 'lucide-react';

interface SettingsPanelProps {
  config: AppConfig;
  setConfig: React.Dispatch<React.SetStateAction<AppConfig>>;
  disabled: boolean;
  dailyUsage: number;
  dailyLimit: number;
  videoDailyUsage: number;
  videoDailyLimit: number;
  subscription: Subscription | null;
  activeTab?: 'images' | 'tts' | 'video';
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
    config, setConfig, disabled, dailyUsage, dailyLimit, 
    videoDailyUsage, videoDailyLimit, subscription, activeTab = 'images' 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Reset local file input when config.referenceImage is cleared externally (e.g. via Clear Queue)
  useEffect(() => {
    if (!config.referenceImage && fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }, [config.referenceImage]);

  const isUnlimited = dailyLimit === Infinity;
  const imagePercentage = isUnlimited ? 0 : Math.min((dailyUsage / dailyLimit) * 100, 100);
  const videoPercentage = Math.min((videoDailyUsage / videoDailyLimit) * 100, 100);

  const handleHighQualityToggle = () => {
    setConfig(prev => ({ ...prev, isHighQuality: !prev.isHighQuality }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setConfig(prev => ({ ...prev, referenceImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeReferenceImage = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    setConfig(prev => ({ ...prev, referenceImage: null }));
  };

  return (
    <div className="bg-surface p-6 rounded-xl border border-border h-full flex flex-col gap-6 sticky top-6 overflow-y-auto max-h-[calc(100vh-100px)]">
      
      {/* Subscription Badge */}
      <div className="bg-gradient-to-r from-input to-surface p-4 rounded-lg border border-border flex items-center justify-between">
         <div className="flex items-center gap-2">
            <Crown size={18} className={subscription?.plan === 'MONTHLY' ? 'text-secondary' : 'text-primary'} />
            <div>
                <p className="text-xs text-textMuted">Current Plan</p>
                <p className="text-sm font-bold text-textMain">
                    {subscription?.plan === 'MONTHLY' ? 'Pro Monthly' : 'Weekly Pass'}
                </p>
            </div>
         </div>
      </div>

      {/* Quota Section - Context Aware */}
      <div className="bg-input p-4 rounded-lg border border-border">
        <div className="flex items-center gap-2 mb-2 text-textMuted">
            <BarChart size={16} />
            <span className="text-sm font-semibold">
                {activeTab === 'video' ? 'Video Quota' : activeTab === 'tts' ? 'Speech Quota' : 'Image Quota'}
            </span>
        </div>

        {activeTab === 'video' ? (
            <>
                <div className="flex justify-between text-xs text-textMuted mb-1">
                    <span>Videos Today</span>
                    <span>{videoDailyUsage} / {videoDailyLimit}</span>
                </div>
                <div className="h-2 w-full bg-surface rounded-full overflow-hidden">
                    <div 
                        className={`h-full transition-all duration-500 ${videoDailyUsage >= videoDailyLimit ? 'bg-rose-500' : 'bg-emerald-500'}`}
                        style={{ width: `${videoPercentage}%` }}
                    />
                </div>
                {videoDailyUsage >= videoDailyLimit && (
                    <p className="text-xs text-rose-400 mt-2">Daily video limit reached.</p>
                )}
            </>
        ) : activeTab === 'tts' ? (
            <>
                <div className="flex justify-between text-xs text-textMuted mb-1">
                    <span>Usage</span>
                    <span>Unlimited</span>
                </div>
                 <div className="h-2 w-full bg-surface rounded-full overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-secondary/50 to-primary/50 animate-pulse-fast"></div>
                </div>
                <p className="text-xs text-textMuted mt-2">Speech generation is unlimited on all plans.</p>
            </>
        ) : (
            <>
                <div className="flex justify-between text-xs text-textMuted mb-1">
                    <span>Generations Today</span>
                    <span>{dailyUsage} / {isUnlimited ? '∞' : dailyLimit}</span>
                </div>
                
                {isUnlimited ? (
                    <div className="h-2 w-full bg-surface rounded-full overflow-hidden relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-secondary/50 to-primary/50 animate-pulse-fast"></div>
                    </div>
                ) : (
                    <div className="h-2 w-full bg-surface rounded-full overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-500 ${dailyUsage > dailyLimit * 0.9 ? 'bg-rose-500' : 'bg-primary'}`}
                            style={{ width: `${imagePercentage}%` }}
                        />
                    </div>
                )}
                
                {!isUnlimited && dailyUsage >= dailyLimit && (
                    <p className="text-xs text-rose-400 mt-2">Daily limit reached.</p>
                )}
            </>
        )}
      </div>

      <div className="flex items-center gap-2 border-b border-border pb-4">
        <Settings className="text-textMuted" size={20} />
        <h2 className="text-lg font-bold text-textMain">Configuration</h2>
      </div>

      {/* TTS Settings */}
      {activeTab === 'tts' && (
          <div className="space-y-4">
              <div className="flex items-center gap-2 text-textMuted">
                  <Mic size={16} />
                  <span className="text-sm font-bold">Voice Settings</span>
              </div>
              <div className="space-y-2">
                 <label className="text-xs font-medium text-textMuted">Select Voice</label>
                 <div className="grid grid-cols-1 gap-2">
                    {TTS_VOICES.map(voice => (
                        <button
                            key={voice.value}
                            onClick={() => setConfig(prev => ({ ...prev, ttsVoice: voice.value }))}
                            disabled={disabled}
                            className={`flex items-center justify-between p-3 rounded-lg border transition-all text-left ${
                                config.ttsVoice === voice.value 
                                ? 'bg-primary/20 border-primary text-textMain' 
                                : 'bg-input border-border text-textMuted hover:border-textMuted'
                            }`}
                        >
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-textMain">{voice.name}</span>
                                <span className="text-[10px] opacity-70">{voice.style}</span>
                            </div>
                            <span className="text-[10px] bg-surface border border-border px-1.5 py-0.5 rounded opacity-60">{voice.gender}</span>
                        </button>
                    ))}
                 </div>
              </div>
          </div>
      )}

      {/* Style & Reference Section (Only for Images) */}
      {activeTab === 'images' && (
      <div className="space-y-3">
        <label className="text-sm font-medium text-textMuted">Style & Reference</label>
        
        {/* Style Prompt Text */}
        <textarea
            value={config.stylePrompt}
            onChange={(e) => setConfig(prev => ({ ...prev, stylePrompt: e.target.value }))}
            disabled={disabled}
            placeholder="E.g. 'Cyberpunk style, neon colors, cinematic lighting'..."
            className="w-full h-20 bg-input border border-border rounded-lg p-3 text-xs text-textMain placeholder-textMuted focus:ring-2 focus:ring-primary outline-none resize-none"
        />

        {/* Reference Image Upload */}
        <div className="relative">
            {config.referenceImage ? (
                <div className="relative rounded-lg overflow-hidden border border-border group">
                    <img src={config.referenceImage} alt="Ref" className="w-full h-32 object-cover opacity-70" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                         <button 
                            onClick={removeReferenceImage}
                            disabled={disabled}
                            className="bg-rose-500 hover:bg-rose-600 text-white p-2 rounded-full transition-colors"
                         >
                            <X size={16} />
                         </button>
                    </div>
                </div>
            ) : (
                <div 
                    onClick={() => !disabled && fileInputRef.current?.click()}
                    className={`border border-dashed border-border bg-input rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-surface transition-colors ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    <ImagePlus className="text-textMuted mb-2" size={24} />
                    <span className="text-xs text-textMuted">Upload Reference Image</span>
                </div>
            )}
            <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleImageUpload}
                disabled={disabled}
            />
        </div>
        <p className="text-[10px] text-textMuted">
            Uploaded image or text will guide the generation style for all prompts in queue.
        </p>
      </div>
      )}
      
      {activeTab === 'video' && (
          <div className="p-4 bg-input rounded-lg border border-border">
              <div className="flex items-center gap-2 text-textMuted mb-2">
                  <Video size={16} />
                  <span className="text-sm font-bold">Video Settings</span>
              </div>
              
              <div className="space-y-4 mt-4">
                  {/* Resolution Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-textMuted">Resolution</label>
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={() => setConfig(prev => ({ ...prev, videoResolution: '720p' }))}
                            disabled={disabled}
                            className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                                config.videoResolution === '720p' 
                                ? 'bg-primary/20 border-primary text-textMain' 
                                : 'bg-surface border-border text-textMuted hover:border-textMuted'
                            }`}
                        >
                            720p (Fast)
                        </button>
                        <button
                            onClick={() => setConfig(prev => ({ ...prev, videoResolution: '1080p' }))}
                            disabled={disabled}
                            className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                                config.videoResolution === '1080p' || !config.videoResolution
                                ? 'bg-primary/20 border-primary text-textMain' 
                                : 'bg-surface border-border text-textMuted hover:border-textMuted'
                            }`}
                        >
                            1080p (HD)
                        </button>
                    </div>
                  </div>

                  {/* Aspect Ratio Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-textMuted">Aspect Ratio</label>
                    <select
                      value={config.videoAspectRatio || '16:9'}
                      onChange={(e) => setConfig(prev => ({ ...prev, videoAspectRatio: e.target.value as '16:9' | '9:16' }))}
                      disabled={disabled}
                      className="w-full bg-surface border border-border text-textMain text-sm rounded-lg p-2 focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                    >
                      {VIDEO_ASPECT_RATIOS.map(ratio => (
                        <option key={ratio.value} value={ratio.value}>{ratio.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Duration Slider */}
                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="flex justify-between">
                      <label className="text-xs font-medium text-textMuted">Duration</label>
                      <span className="text-xs font-mono bg-surface px-2 py-0.5 rounded text-primary border border-border">
                        {config.videoDuration || 5}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="10"
                      step="1"
                      value={config.videoDuration || 5}
                      onChange={(e) => setConfig(prev => ({ ...prev, videoDuration: parseInt(e.target.value) }))}
                      disabled={disabled}
                      className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                    <div className="flex justify-between text-[10px] text-textMuted">
                        <span>5s</span>
                        <span>10s</span>
                    </div>
                  </div>
              </div>
          </div>
      )}

      {activeTab === 'images' && (
      <>
      <div className="border-t border-border my-1"></div>

      {/* Model Selection */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-textMuted">Model Quality</label>
        <div className="grid grid-cols-2 gap-2">
            <button
                onClick={() => setConfig(prev => ({ ...prev, isHighQuality: false }))}
                disabled={disabled}
                className={`p-3 rounded-lg border text-sm flex flex-col items-center gap-2 transition-all ${
                    !config.isHighQuality 
                    ? 'bg-primary/20 border-primary text-textMain' 
                    : 'bg-input border-border text-textMuted hover:border-textMuted'
                }`}
            >
                <Zap size={18} />
                <span>Fast</span>
            </button>
            <button
                onClick={handleHighQualityToggle}
                disabled={disabled}
                className={`p-3 rounded-lg border text-sm flex flex-col items-center gap-2 transition-all ${
                    config.isHighQuality 
                    ? 'bg-secondary/20 border-secondary text-textMain' 
                    : 'bg-input border-border text-textMuted hover:border-textMuted'
                }`}
            >
                <Star size={18} />
                <span>High Quality</span>
            </button>
        </div>
        <p className="text-xs text-textMuted">
            {config.isHighQuality 
             ? "Uses gemini-3-pro-image-preview. Requires paid billing API Key." 
             : "Uses gemini-2.5-flash-image. Optimized for speed."}
        </p>
      </div>

      {/* Pro Settings */}
      {config.isHighQuality && (
        <div className="bg-input/50 p-3 rounded-lg border border-border space-y-3 animate-fade-in">
           <div className="flex items-center gap-2 text-textMain text-xs font-bold uppercase tracking-wider">
             <Settings size={12} /> Pro Settings
           </div>
           
           <div className="space-y-1.5">
             <label className="text-xs font-medium text-textMuted">Image Size</label>
             <div className="grid grid-cols-2 gap-2">
                 {['1K', '2K'].map((size) => (
                     <button
                        key={size}
                        onClick={() => setConfig(prev => ({ ...prev, imageSize: size as '1K' | '2K' }))}
                        disabled={disabled}
                        className={`text-xs py-1.5 px-2 rounded border transition-colors ${
                            config.imageSize === size 
                            ? 'bg-secondary/20 border-secondary text-textMain font-medium' 
                            : 'bg-surface border-border text-textMuted hover:border-textMuted'
                        }`}
                     >
                         {size}
                     </button>
                 ))}
             </div>
           </div>

           <div className="space-y-1.5">
             <label className="text-xs font-medium text-textMuted">Seed (Optional)</label>
             <input 
                type="number"
                value={config.seed ?? ''}
                onChange={(e) => setConfig(prev => ({ ...prev, seed: e.target.value === '' ? undefined : parseInt(e.target.value) }))}
                placeholder="Random"
                disabled={disabled}
                className="w-full bg-surface border border-border rounded p-2 text-xs text-textMain focus:ring-1 focus:ring-secondary outline-none"
             />
           </div>
        </div>
      )}

      {/* Aspect Ratio */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-textMuted">Aspect Ratio</label>
        <select
          value={config.aspectRatio}
          onChange={(e) => setConfig(prev => ({ ...prev, aspectRatio: e.target.value }))}
          disabled={disabled}
          className="w-full bg-input border border-border text-textMain rounded-lg p-2.5 focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
        >
          {ASPECT_RATIOS.map(ratio => (
            <option key={ratio.value} value={ratio.value}>{ratio.label}</option>
          ))}
        </select>
      </div>

      {/* Concurrency */}
      <div className="space-y-3">
        <div className="flex justify-between">
          <label className="text-sm font-medium text-textMuted">Concurrency</label>
          <span className="text-xs font-mono bg-input px-2 py-0.5 rounded text-primary border border-border">
            {config.concurrency} threads
          </span>
        </div>
        <input
          type="range"
          min="1"
          max="5"
          step="1"
          value={config.concurrency}
          onChange={(e) => setConfig(prev => ({ ...prev, concurrency: parseInt(e.target.value) }))}
          disabled={disabled}
          className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-primary"
        />
        <p className="text-xs text-textMuted">
          Higher concurrency generates images faster but may hit API rate limits.
        </p>
      </div>
      </>
      )}
    </div>
  );
};

export default SettingsPanel;