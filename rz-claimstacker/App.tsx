
import React, { useState, useEffect } from 'react';
import { SetupForm } from './components/SetupForm';
import { Dashboard } from './components/Dashboard';
import { analyzeDocuments } from './services/geminiService';
import { MinimalContext, AnalysisResult, UploadedFile } from './types';
import { Activity, Zap, Shield } from 'lucide-react';

const ProcessingOverlay = ({ seconds, progress, stage }: { seconds: number, progress: number, stage: string }) => {
  return (
    <div className="fixed inset-0 z-[200] bg-slate-950/98 flex flex-col items-center justify-center backdrop-blur-md">
      <div className="max-w-md w-full p-12 text-center space-y-8">
        <div className="relative inline-block">
          <Zap className="w-16 h-16 text-emerald-400 animate-pulse mx-auto" />
          <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full"></div>
        </div>
        
        <div className="space-y-2">
          <h2 className="text-white font-black text-2xl tracking-tighter">SCANNING EVIDENCE</h2>
          <p className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.4em]">{stage}</p>
        </div>
        
        <div className="space-y-3">
          <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-emerald-500 transition-all duration-500 shadow-[0_0_15px_rgba(52,211,153,0.5)]" style={{ width: `${progress}%` }}></div>
          </div>
          <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <span>Progress: {progress}%</span>
            <span>T+{seconds}s</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");

  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      setElapsedTime(0);
      interval = setInterval(() => setElapsedTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const handleAnalyze = async (newContext: MinimalContext, uploadedFiles: UploadedFile[]) => {
    setIsAnalyzing(true);
    setProgress(0);
    setStage("Initalizing Fast Pipeline...");
    setFiles(uploadedFiles);
    
    try {
      const analysisResults = await analyzeDocuments(
        newContext, 
        uploadedFiles, 
        (p, s) => { setProgress(p); setStage(s); }
      );
      setResults(analysisResults);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans antialiased text-slate-900 selection:bg-emerald-100">
      {isAnalyzing && <ProcessingOverlay seconds={elapsedTime} progress={progress} stage={stage} />}

      {!results ? (
        <div className="min-h-screen flex flex-col">
          <header className="h-20 bg-slate-950 px-10 flex items-center border-b border-slate-900 shadow-2xl">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-emerald-400" />
              <div>
                <h1 className="text-white font-black text-lg tracking-tighter leading-none">RZ CLAIMSTACKER</h1>
                <span className="text-[9px] text-emerald-400 font-black uppercase tracking-[0.3em] block mt-1">Intelligence Protocol</span>
              </div>
            </div>
          </header>
          <main className="flex-1 flex items-center justify-center p-8 bg-gradient-to-b from-slate-100 to-slate-200">
            <SetupForm onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />
          </main>
        </div>
      ) : (
        <Dashboard 
          results={results} 
          files={files} 
          onReset={() => { setResults(null); setFiles([]); }} 
        />
      )}
    </div>
  );
}
