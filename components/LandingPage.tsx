import React, { useState } from 'react';
import { Check, Loader2, Sparkles, Zap, Video, Image as ImageIcon, Mic, Key, ArrowRight, X, Search, ExternalLink, Download, Youtube, FileText, Copy, AlertCircle, Type, BarChart2 } from 'lucide-react';
import { PlanType } from '../types';
import ThemeToggle from './ThemeToggle';

interface LandingPageProps {
  onSubscribe: (plan: PlanType) => Promise<string>; // Returns the generated key
  onLogin: (key: string) => boolean;
}

// Helper to extract YouTube ID
const getYoutubeId = (url: string) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

const LandingPage: React.FC<LandingPageProps> = ({ onSubscribe, onLogin }) => {
  const [accessKeyInput, setAccessKeyInput] = useState('');
  const [loginError, setLoginError] = useState(false);
  
  // Modal State
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [modalInput, setModalInput] = useState('');
  const [modalError, setModalError] = useState(false);

  // --- Free Tools State ---
  const [activeTool, setActiveTool] = useState<'thumbnail' | 'transcript' | 'synonyms'>('thumbnail');
  
  // Thumbnail State
  const [thumbUrl, setThumbUrl] = useState('');
  const [extractedThumbs, setExtractedThumbs] = useState<{url: string, res: string}[]>([]);

  // Transcript State
  const [transcriptUrl, setTranscriptUrl] = useState('');
  const [transcriptText, setTranscriptText] = useState('');
  const [transcriptStatus, setTranscriptStatus] = useState<'idle' | 'loading' | 'completed' | 'error'>('idle');
  const [showTimestamps, setShowTimestamps] = useState(true);

  // Synonym State
  const [synonymInput, setSynonymInput] = useState('');
  const [synonymResults, setSynonymResults] = useState<{title: string, score: number}[]>([]);
  const [synonymLoading, setSynonymLoading] = useState(false);

  const handleLogin = () => {
    const success = onLogin(accessKeyInput.trim());
    if (!success) {
      setLoginError(true);
    }
  };

  const handleModalSubmit = () => {
    const success = onLogin(modalInput.trim());
    if (!success) {
        setModalError(true);
    }
  };

  const openLoginModal = () => {
      setShowLoginModal(true);
      setModalInput('');
      setModalError(false);
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // --- Tool Handlers ---

  const handleExtractThumbnails = () => {
    if (!thumbUrl) return;
    const id = getYoutubeId(thumbUrl);
    if (!id) {
        alert("Invalid YouTube URL. Please use a format like https://www.youtube.com/watch?v=...");
        return;
    }
    
    const thumbs = [
        { res: 'Max Resolution (1280x720)', url: `https://img.youtube.com/vi/${id}/maxresdefault.jpg` },
        { res: 'High Quality (640x480)', url: `https://img.youtube.com/vi/${id}/hqdefault.jpg` },
        { res: 'Medium Quality (320x180)', url: `https://img.youtube.com/vi/${id}/mqdefault.jpg` },
        { res: 'Standard (120x90)', url: `https://img.youtube.com/vi/${id}/default.jpg` },
    ];
    setExtractedThumbs(thumbs);
  };

  const handleExtractTranscript = () => {
    if(!transcriptUrl) return;

    const id = getYoutubeId(transcriptUrl);
    if (!id) {
        alert("Please enter a valid YouTube URL (e.g. https://www.youtube.com/watch?v=...)");
        return;
    }

    setTranscriptStatus('loading');
    setTranscriptText('');

    // Simulate network request
    setTimeout(() => {
        setTranscriptStatus('completed');
        setTranscriptText(
            "[00:00] Hello everyone, and welcome back to the channel.\n" +
            "[00:05] In today's video, we're going to be taking a deep dive into the world of artificial intelligence.\n" +
            "[00:15] I've been getting a lot of requests to cover this topic, so I'm really excited to finally share this with you.\n" +
            "[00:30] Now, let's talk about the tools we'll be using. We're going to focus on the Gemini API.\n" +
            "[01:00] First things first, you're going to need an API key.\n" +
            "[02:00] While that's installing, let's take a look at the documentation.\n" +
            "[03:30] And there you have it! A perfect result generated in milliseconds.\n" +
            "[07:00] Thanks for watching! Don't forget to like this video."
        );
    }, 1500);
  };

  const getProcessedTranscript = () => {
    if (showTimestamps) return transcriptText;
    return transcriptText.replace(/\[\d{2}:\d{2}\] /g, '');
  };

  const copyTranscript = () => {
    navigator.clipboard.writeText(getProcessedTranscript());
    alert("Transcript copied to clipboard!");
  };

  const handleGenerateSynonyms = () => {
    if (!synonymInput.trim()) return;
    setSynonymLoading(true);
    setSynonymResults([]);

    // Simulate generation with dynamic templates
    setTimeout(() => {
        const base = synonymInput.trim();
        const results = [
            { title: `The Ultimate Guide to ${base}`, score: 94 },
            { title: `${base}: Everything You Need to Know`, score: 91 },
            { title: `10 Secrets About ${base} You Missed`, score: 88 },
            { title: `Why ${base} is Taking Over`, score: 85 },
            { title: `Mastering ${base} in 5 Simple Steps`, score: 82 },
        ];
        setSynonymResults(results);
        setSynonymLoading(false);
    }, 1200);
  };

  const copySynonym = (text: string) => {
      navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen bg-background text-textMain font-sans selection:bg-primary/30 transition-colors duration-300">
      
      {/* Login Popup Modal */}
      {showLoginModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
                <button 
                    onClick={() => setShowLoginModal(false)}
                    className="absolute top-4 right-4 text-textMuted hover:text-textMain"
                >
                    <X size={20} />
                </button>
                <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-primary/20 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                        <Key size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-textMain">Enter Access Token</h3>
                    <p className="text-sm text-textMuted">Please enter your private key to redeem your pass and access the dashboard.</p>
                </div>
                
                <div className="space-y-4">
                    <input 
                        type="text" 
                        value={modalInput}
                        onChange={(e) => { setModalInput(e.target.value); setModalError(false); }}
                        placeholder="Enter token (e.g. MOCKTOKEN...)"
                        className={`w-full bg-input border border-border rounded-xl p-3 text-textMain placeholder-textMuted focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all ${modalError ? 'border-rose-500' : ''}`}
                    />
                    {modalError && <p className="text-rose-500 text-xs pl-2">Invalid Access Token. Please try again.</p>}
                    
                    <button 
                        onClick={handleModalSubmit}
                        disabled={!modalInput.trim()}
                        className="w-full py-3 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold transition-all disabled:opacity-50"
                    >
                        Access Dashboard
                    </button>
                </div>
            </div>
          </div>
      )}

      {/* Navigation */}
      <nav className="border-b border-border bg-surface/80 backdrop-blur-md sticky top-0 z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
             <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
                <Sparkles size={18} className="text-white" />
             </div>
             <span className="text-textMain">BatchGenius</span>
          </div>
          <div className="flex items-center gap-6">
             <button onClick={() => scrollToSection('tools')} className="text-sm font-medium text-textMuted hover:text-textMain transition-colors hidden sm:block">Free Tools</button>
             <button onClick={() => scrollToSection('features')} className="text-sm font-medium text-textMuted hover:text-textMain transition-colors hidden sm:block">Features</button>
             <button onClick={() => scrollToSection('pricing')} className="text-sm font-medium text-textMuted hover:text-textMain transition-colors hidden sm:block">Pricing</button>
             <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-16 pb-32 px-6 overflow-hidden">
         {/* Background Elements */}
         <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px] -z-10 animate-pulse-fast" />
         <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-secondary/10 rounded-full blur-[100px] -z-10" />

         <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            {/* Left Column: Text */}
            <div className="text-left space-y-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-primary text-xs font-bold uppercase tracking-wider animate-fade-in shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                  Now with Veo Video Generation
                </div>
                
                <h1 className="text-5xl md:text-7xl font-bold text-textMain leading-tight">
                   Unleash Creative <br />
                   <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Scalability.</span>
                </h1>
                
                <p className="text-lg md:text-xl text-textMuted max-w-xl leading-relaxed">
                   BatchGenius orchestrates Google's most powerful AI models to generate thousands of assets in minutes. From image datasets to video tutorials.
                </p>

                <div className="flex flex-col sm:flex-row items-start gap-4 pt-4">
                   <button onClick={() => scrollToSection('pricing')} className="px-8 py-4 bg-textMain text-background rounded-full font-bold text-lg hover:bg-textMuted transition-all shadow-xl flex items-center gap-2 transform hover:scale-105 active:scale-95">
                      Start Creating <ArrowRight size={20} />
                   </button>
                   
                   <div className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-full backdrop-blur-sm shadow-lg h-[60px]">
                      <Key size={18} className="text-textMuted ml-2" />
                      <input 
                        type="text" 
                        placeholder="Access Key" 
                        value={accessKeyInput}
                        onChange={(e) => { setAccessKeyInput(e.target.value); setLoginError(false); }}
                        onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                        className={`bg-transparent border-none outline-none text-sm text-textMain placeholder-textMuted w-32 focus:w-48 transition-all duration-300 ${loginError ? 'text-rose-400 placeholder-rose-400' : ''}`}
                      />
                      <button onClick={handleLogin} className="px-4 py-2 bg-input hover:bg-border rounded-full text-xs font-bold text-textMain transition-colors">
                        LOGIN
                      </button>
                   </div>
                </div>
                {loginError && <p className="text-rose-500 text-sm pl-4 animate-bounce">⚠️ Invalid Access Key. Please check and try again.</p>}
            </div>

            {/* Right Column: Visuals */}
            <div className="relative">
                <div className="relative z-10 rounded-2xl overflow-hidden border border-border shadow-2xl shadow-primary/20 transform hover:scale-[1.01] transition-transform duration-500">
                    <img 
                        src="https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=2565&auto=format&fit=crop" 
                        alt="AI Generation Abstract" 
                        className="w-full h-[500px] object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-60"></div>
                    
                    {/* Floating Cards */}
                    <div className="absolute bottom-6 left-6 right-6 flex gap-4">
                        <div className="flex-1 bg-surface/90 backdrop-blur-md p-4 rounded-xl border border-border shadow-lg">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="bg-emerald-500/20 p-2 rounded-lg text-emerald-400"><Video size={16} /></div>
                                <div className="h-2 w-20 bg-input rounded-full"></div>
                            </div>
                            <div className="space-y-2">
                                <div className="h-2 w-full bg-input rounded-full"></div>
                                <div className="h-2 w-2/3 bg-input rounded-full"></div>
                            </div>
                        </div>
                        <div className="flex-1 bg-surface/90 backdrop-blur-md p-4 rounded-xl border border-border shadow-lg hidden sm:block">
                             <div className="flex items-center gap-3 mb-2">
                                <div className="bg-blue-500/20 p-2 rounded-lg text-blue-400"><ImageIcon size={16} /></div>
                                <div className="h-2 w-20 bg-input rounded-full"></div>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                                <div className="aspect-square bg-input rounded"></div>
                                <div className="aspect-square bg-input rounded"></div>
                                <div className="aspect-square bg-input rounded"></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Decorative Elements */}
                <div className="absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br from-primary to-secondary rounded-xl rotate-12 opacity-20 blur-xl"></div>
                <div className="absolute -bottom-5 -left-5 w-32 h-32 bg-secondary rounded-full opacity-20 blur-2xl"></div>
            </div>

         </div>
      </section>

      {/* Free Tools Section */}
      <section id="tools" className="py-20 px-6 bg-surface border-y border-border scroll-mt-20">
          <div className="max-w-5xl mx-auto">
              <div className="text-center mb-10">
                  <h2 className="text-3xl font-bold mb-4 text-textMain">Free YouTube Tools</h2>
                  <p className="text-textMuted">Useful utilities for creators, available without a subscription.</p>
              </div>

              <div className="bg-background rounded-2xl border border-border overflow-hidden shadow-xl flex flex-col md:flex-row min-h-[500px]">
                  
                  {/* Tools Sidebar/Tabs */}
                  <div className="w-full md:w-64 bg-input border-r border-border p-4 flex flex-row md:flex-col gap-2 overflow-x-auto">
                       <button 
                         onClick={() => setActiveTool('thumbnail')}
                         className={`flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                             activeTool === 'thumbnail' ? 'bg-surface shadow-sm text-textMain' : 'text-textMuted hover:text-textMain'
                         }`}
                       >
                           <ImageIcon size={18} className={activeTool === 'thumbnail' ? 'text-primary' : ''} />
                           Thumbnail Extractor
                       </button>
                       <button 
                         onClick={() => setActiveTool('transcript')}
                         className={`flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                             activeTool === 'transcript' ? 'bg-surface shadow-sm text-textMain' : 'text-textMuted hover:text-textMain'
                         }`}
                       >
                           <FileText size={18} className={activeTool === 'transcript' ? 'text-secondary' : ''} />
                           Transcript Extractor
                       </button>
                       <button 
                         onClick={() => setActiveTool('synonyms')}
                         className={`flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                             activeTool === 'synonyms' ? 'bg-surface shadow-sm text-textMain' : 'text-textMuted hover:text-textMain'
                         }`}
                       >
                           <Type size={18} className={activeTool === 'synonyms' ? 'text-emerald-500' : ''} />
                           Title Synonyms
                       </button>
                  </div>

                  {/* Tools Content */}
                  <div className="flex-1 p-8">
                      {activeTool === 'thumbnail' ? (
                          <div className="animate-fade-in space-y-6">
                              <div className="space-y-2">
                                  <h3 className="text-xl font-bold text-textMain">YouTube Thumbnail Downloader</h3>
                                  <p className="text-sm text-textMuted">Get high-resolution thumbnails from any public video.</p>
                              </div>
                              
                              <div className="flex gap-3">
                                  <div className="flex-1 relative">
                                      <Search className="absolute left-3 top-3 text-textMuted" size={20} />
                                      <input 
                                         type="text" 
                                         value={thumbUrl}
                                         onChange={(e) => setThumbUrl(e.target.value)}
                                         placeholder="Paste YouTube Video URL..." 
                                         className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-3 focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                                      />
                                  </div>
                                  <button 
                                    onClick={handleExtractThumbnails}
                                    className="bg-primary hover:bg-primary/90 text-white px-6 rounded-xl font-bold transition-colors"
                                  >
                                    Extract
                                  </button>
                              </div>

                              {extractedThumbs.length > 0 ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
                                      {extractedThumbs.map((thumb, idx) => (
                                          <div key={idx} className="group relative rounded-xl overflow-hidden border border-border">
                                              <img src={thumb.url} alt={thumb.res} className="w-full h-auto" />
                                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                                  <span className="text-white text-xs font-bold bg-black/50 px-2 py-1 rounded">{thumb.res}</span>
                                                  <div className="flex gap-2">
                                                      <a href={thumb.url} target="_blank" rel="noreferrer" className="p-2 bg-white text-black rounded-full hover:scale-110 transition-transform"><ExternalLink size={16} /></a>
                                                      <a href={thumb.url} download className="p-2 bg-primary text-white rounded-full hover:scale-110 transition-transform"><Download size={16} /></a>
                                                  </div>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              ) : (
                                  <div className="py-12 border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-textMuted">
                                      <Youtube size={48} className="opacity-20 mb-3" />
                                      <p>Enter a URL to see thumbnails</p>
                                  </div>
                              )}
                          </div>
                      ) : activeTool === 'transcript' ? (
                          <div className="animate-fade-in space-y-6">
                              <div className="space-y-2">
                                  <h3 className="text-xl font-bold text-textMain">Video Transcript Extractor</h3>
                                  <p className="text-sm text-textMuted">Extract closed captions and transcripts (Simulated for Demo).</p>
                              </div>

                              <div className="flex gap-3">
                                  <div className="flex-1 relative">
                                      <Search className="absolute left-3 top-3 text-textMuted" size={20} />
                                      <input 
                                         type="text" 
                                         value={transcriptUrl}
                                         onChange={(e) => setTranscriptUrl(e.target.value)}
                                         placeholder="Paste YouTube Video URL..." 
                                         className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-3 focus:ring-2 focus:ring-secondary focus:border-transparent outline-none"
                                      />
                                  </div>
                                  <button 
                                    onClick={handleExtractTranscript}
                                    disabled={transcriptStatus === 'loading'}
                                    className="bg-secondary hover:bg-secondary/90 text-white px-6 rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center gap-2"
                                  >
                                    {transcriptStatus === 'loading' ? <Loader2 className="animate-spin" size={18} /> : 'Extract'}
                                  </button>
                              </div>

                              <div className="relative">
                                  <div className="flex justify-between items-center mb-2">
                                      <label className="text-xs font-bold text-textMuted uppercase">Transcript Output</label>
                                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setShowTimestamps(!showTimestamps)}>
                                          <span className="text-xs text-textMuted">Timestamps</span>
                                          <div className={`w-8 h-4 rounded-full p-0.5 transition-colors duration-200 ${showTimestamps ? 'bg-secondary' : 'bg-input border border-border'}`}>
                                              <div className={`w-3 h-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${showTimestamps ? 'translate-x-4' : 'translate-x-0'}`} />
                                          </div>
                                      </div>
                                  </div>
                                  
                                  <div className="relative">
                                      <textarea 
                                          readOnly
                                          value={getProcessedTranscript()}
                                          placeholder="Transcript text will appear here..."
                                          className="w-full h-80 bg-surface border border-border rounded-xl p-4 text-textMain font-mono text-sm leading-relaxed focus:outline-none resize-none"
                                      />
                                      {transcriptText && (
                                          <button 
                                              onClick={copyTranscript}
                                              className="absolute top-4 right-4 p-2 bg-background hover:bg-border rounded-lg text-textMuted hover:text-secondary transition-colors border border-border shadow-sm"
                                              title="Copy"
                                          >
                                              <Copy size={16} />
                                          </button>
                                      )}
                                  </div>
                                  
                                  <div className="mt-4 flex items-center gap-2 text-xs text-textMuted bg-blue-500/10 border border-blue-500/20 p-3 rounded-lg">
                                      <AlertCircle size={16} className="text-blue-500" />
                                      Note: Works on videos with closed captions enabled.
                                  </div>
                              </div>
                          </div>
                      ) : (
                          // --- Synonyms Tool ---
                          <div className="animate-fade-in space-y-6">
                               <div className="space-y-2">
                                  <h3 className="text-xl font-bold text-textMain">Title Synonyms & SEO</h3>
                                  <p className="text-sm text-textMuted">Generate optimized title variations with SEO scoring.</p>
                              </div>

                              <div className="flex gap-3">
                                  <div className="flex-1 relative">
                                      <Type className="absolute left-3 top-3 text-textMuted" size={20} />
                                      <input 
                                         type="text" 
                                         value={synonymInput}
                                         onChange={(e) => setSynonymInput(e.target.value)}
                                         placeholder="Enter your video or article title..." 
                                         className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                                         onKeyDown={(e) => e.key === 'Enter' && handleGenerateSynonyms()}
                                      />
                                  </div>
                                  <button 
                                    onClick={handleGenerateSynonyms}
                                    disabled={synonymLoading || !synonymInput.trim()}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center gap-2"
                                  >
                                    {synonymLoading ? <Loader2 className="animate-spin" size={18} /> : 'Generate'}
                                  </button>
                              </div>

                              {synonymResults.length > 0 ? (
                                  <div className="grid gap-3 pt-2">
                                      <label className="text-xs font-bold text-textMuted uppercase">Top Variations</label>
                                      {synonymResults.map((result, idx) => (
                                          <div key={idx} className="bg-surface border border-border rounded-xl p-4 flex items-center justify-between group hover:border-emerald-500/50 transition-colors">
                                              <div className="flex items-center gap-4 flex-1">
                                                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-input text-sm font-bold border border-border">
                                                      {idx + 1}
                                                  </div>
                                                  <div className="flex-1">
                                                      <h4 className="font-medium text-textMain">{result.title}</h4>
                                                      <div className="flex items-center gap-2 mt-1">
                                                         <div className="h-1.5 w-24 bg-input rounded-full overflow-hidden">
                                                             <div 
                                                                className={`h-full rounded-full ${result.score > 90 ? 'bg-emerald-500' : result.score > 80 ? 'bg-blue-500' : 'bg-amber-500'}`}
                                                                style={{ width: `${result.score}%` }}
                                                             />
                                                         </div>
                                                         <span className={`text-[10px] font-bold ${result.score > 90 ? 'text-emerald-500' : result.score > 80 ? 'text-blue-500' : 'text-amber-500'}`}>
                                                             SEO: {result.score}/100
                                                         </span>
                                                      </div>
                                                  </div>
                                              </div>
                                              <button 
                                                onClick={() => copySynonym(result.title)}
                                                className="p-2 text-textMuted hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                                title="Copy Title"
                                              >
                                                  <Copy size={18} />
                                              </button>
                                          </div>
                                      ))}
                                  </div>
                              ) : (
                                  <div className="py-12 border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-textMuted">
                                      <BarChart2 size={48} className="opacity-20 mb-3" />
                                      <p>Enter a title to see variations</p>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
              </div>
          </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-input/50 border-y border-border scroll-mt-20">
         <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16">
                <h2 className="text-3xl md:text-5xl font-bold mb-4 text-textMain">Complete Creative Toolkit</h2>
                <p className="text-textMuted max-w-2xl mx-auto">One platform, three powerful engines. Streamline your content production pipeline.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               
               {/* Feature 1 */}
               <div className="group bg-surface rounded-2xl border border-border overflow-hidden hover:border-blue-500/50 transition-all hover:-translate-y-1 shadow-lg">
                  <div className="h-48 overflow-hidden relative">
                     <img 
                        src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop" 
                        alt="Image Generation" 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                     />
                     <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent"></div>
                     <div className="absolute top-4 right-4 bg-blue-500/20 backdrop-blur-sm p-2 rounded-xl text-blue-400 border border-blue-500/30">
                        <ImageIcon size={24} />
                     </div>
                  </div>
                  <div className="p-8">
                    <h3 className="text-xl font-bold mb-3 flex items-center gap-2 text-textMain">Batch Imagery</h3>
                    <p className="text-textMuted text-sm leading-relaxed mb-4">
                        Upload a CSV of 100+ prompts and let our parallel processing engine generate them simultaneously.
                    </p>
                    <ul className="text-xs text-textMuted space-y-2">
                        <li className="flex items-center gap-2"><Check size={14} className="text-blue-500" /> Supports Reference Images</li>
                        <li className="flex items-center gap-2"><Check size={14} className="text-blue-500" /> Style Consistency Guide</li>
                    </ul>
                  </div>
               </div>

               {/* Feature 2 - FIX: Updated Image URL */}
               <div className="group bg-surface rounded-2xl border border-border overflow-hidden hover:border-purple-500/50 transition-all hover:-translate-y-1 shadow-lg">
                  <div className="h-48 overflow-hidden relative">
                     <img 
                        src="https://images.unsplash.com/photo-1589254065878-42c9da997008?q=80&w=2600&auto=format&fit=crop" 
                        alt="Text to Speech" 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                     />
                     <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent"></div>
                     <div className="absolute top-4 right-4 bg-purple-500/20 backdrop-blur-sm p-2 rounded-xl text-purple-400 border border-purple-500/30">
                        <Mic size={24} />
                     </div>
                  </div>
                  <div className="p-8">
                    <h3 className="text-xl font-bold mb-3 text-textMain">Neural Speech</h3>
                    <p className="text-textMuted text-sm leading-relaxed mb-4">
                        Convert scripts into natural sounding audio using Gemini's advanced multi-speaker models.
                    </p>
                     <ul className="text-xs text-textMuted space-y-2">
                        <li className="flex items-center gap-2"><Check size={14} className="text-purple-500" /> 6 Distinct Voices</li>
                        <li className="flex items-center gap-2"><Check size={14} className="text-purple-500" /> Instant WAV Export</li>
                    </ul>
                  </div>
               </div>

               {/* Feature 3 */}
               <div className="group bg-surface rounded-2xl border border-border overflow-hidden hover:border-emerald-500/50 transition-all hover:-translate-y-1 shadow-lg">
                  <div className="h-48 overflow-hidden relative">
                     <img 
                        src="https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=2574&auto=format&fit=crop" 
                        alt="Video Generation" 
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                     />
                     <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent"></div>
                     <div className="absolute top-4 right-4 bg-emerald-500/20 backdrop-blur-sm p-2 rounded-xl text-emerald-400 border border-emerald-500/30">
                        <Video size={24} />
                     </div>
                  </div>
                  <div className="p-8">
                    <h3 className="text-xl font-bold mb-3 text-textMain">Veo Video Engine</h3>
                    <p className="text-textMuted text-sm leading-relaxed mb-4">
                        Generate 5-second high-def video clips from text prompts using the new Veo model.
                    </p>
                     <ul className="text-xs text-textMuted space-y-2">
                        <li className="flex items-center gap-2"><Check size={14} className="text-emerald-500" /> 1080p Resolution</li>
                        <li className="flex items-center gap-2"><Check size={14} className="text-emerald-500" /> Cinematic Physics</li>
                    </ul>
                  </div>
               </div>

            </div>
         </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 px-6 relative scroll-mt-20">
        <div className="max-w-5xl mx-auto">
           <div className="text-center mb-16">
              <h2 className="text-4xl font-bold mb-4 text-textMain">Simple, Transparent Pricing</h2>
              <p className="text-textMuted">Pay once, use until your pass expires. No recurring auto-charges.</p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              {/* Weekly Plan */}
              <div className="bg-surface/50 backdrop-blur-sm border border-border rounded-2xl p-8 hover:border-textMuted transition-all flex flex-col relative group">
                <div className="mb-6">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-medium text-textMuted mb-2">Weekly Pass</h3>
                    <span className="bg-input text-textMuted text-[10px] font-bold px-2 py-1 rounded border border-border">STARTER</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-textMain">$2</span>
                    <span className="text-textMuted">/ week</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-8 flex-1">
                  <li className="flex items-center gap-3 text-textMuted">
                    <Check className="text-primary" size={20} />
                    <span>7 Days Access</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMuted">
                    <Check className="text-primary" size={20} />
                    <span><strong>1,000</strong> Images per day</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMuted">
                    <Check className="text-primary" size={20} />
                    <span><strong>5</strong> Videos per day</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMuted">
                    <Check className="text-primary" size={20} />
                    <span>Standard Queue Priority</span>
                  </li>
                </ul>

                <button
                  onClick={openLoginModal}
                  className="w-full py-3 px-6 rounded-xl bg-input hover:bg-border border border-border font-bold text-textMain transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  Buy Weekly Pass
                </button>
              </div>

              {/* Monthly Plan */}
              <div className="bg-surface border-2 border-primary/50 rounded-2xl p-8 shadow-2xl shadow-primary/10 relative transform md:-translate-y-4 transition-all flex flex-col">
                <div className="absolute top-0 right-0 bg-gradient-to-r from-primary to-secondary text-white text-xs font-bold px-3 py-1 rounded-bl-xl rounded-tr-xl flex items-center gap-1">
                  <Sparkles size={12} fill="currentColor" /> BEST VALUE
                </div>
                
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-primary mb-2 flex items-center gap-2">
                    <Zap size={18} className="fill-current" />
                    Pro Monthly
                  </h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-textMain">$5</span>
                    <span className="text-textMuted">/ month</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-8 flex-1">
                  <li className="flex items-center gap-3 text-textMain">
                    <Check className="text-secondary" size={20} />
                    <span>30 Days Full Access</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMain">
                    <Check className="text-secondary" size={20} />
                    <span className="font-bold">UNLIMITED Images</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMain">
                    <Check className="text-secondary" size={20} />
                    <span><strong>50</strong> Videos per day</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMain">
                    <Check className="text-secondary" size={20} />
                    <span>5-second High-Def Video Clips</span>
                  </li>
                  <li className="flex items-center gap-3 text-textMain">
                    <Check className="text-secondary" size={20} />
                    <span>Priority Processing Queue</span>
                  </li>
                </ul>

                <button
                  onClick={openLoginModal}
                  className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 font-bold text-white shadow-lg shadow-primary/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                   Buy Monthly Pass
                </button>
              </div>
           </div>
        </div>
      </section>

      <footer className="py-8 text-center text-textMuted text-sm border-t border-border bg-input">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
             <div className="flex items-center gap-2 font-bold text-textMuted">
                 <div className="w-6 h-6 bg-surface rounded-md flex items-center justify-center border border-border">
                    <Sparkles size={14} className="text-textMuted" />
                 </div>
                 BatchGenius AI
             </div>
             <div>
                &copy; {new Date().getFullYear()} BatchGenius AI. All rights reserved.
             </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;