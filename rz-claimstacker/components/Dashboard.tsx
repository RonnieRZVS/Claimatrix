
import React, { useState, useMemo } from 'react';
import { AnalysisResult, EvidenceFlag, UploadedFile } from '../types';
import { DocumentViewer } from './DocumentViewer';
import { 
  FileSearch, LayoutDashboard, Microscope, Info, 
  AlertCircle, ChevronRight, Activity, FileText
} from 'lucide-react';

interface DashboardProps {
  results: AnalysisResult;
  files: UploadedFile[];
  onReset: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ results, files, onReset }) => {
  const [selectedDocId, setSelectedDocId] = useState<string>(files[0]?.id || '');
  const [selectedFlagId, setSelectedFlagId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'inspector'>('summary');

  const selectedFile = useMemo(() => files.find(f => f.id === selectedDocId), [files, selectedDocId]);

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      <header className="h-16 bg-slate-900 px-8 flex items-center justify-between shadow-2xl z-50">
        <div className="flex items-center gap-3">
          <Microscope className="w-6 h-6 text-emerald-400" />
          <h1 className="text-white font-black text-sm uppercase tracking-widest">RZ ClaimStacker Intelligence</h1>
        </div>
        <button onClick={onReset} className="text-[10px] font-black text-slate-400 hover:text-white border border-slate-700 px-4 py-2 rounded-lg uppercase tracking-widest transition-all">New Scan</button>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-72 bg-white border-r border-slate-200 p-6 flex flex-col gap-8">
          <div className="space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Navigation</p>
            <button onClick={() => setActiveTab('summary')} className={`w-full flex items-center gap-3 p-4 rounded-2xl text-xs font-bold transition-all ${activeTab === 'summary' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}>
              <LayoutDashboard className="w-4 h-4" /> Evidence Summary
            </button>
            <button onClick={() => setActiveTab('inspector')} className={`w-full flex items-center gap-3 p-4 rounded-2xl text-xs font-bold transition-all ${activeTab === 'inspector' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'text-slate-500 hover:bg-slate-50'}`}>
              <FileSearch className="w-4 h-4" /> Evidence Inspector
            </button>
          </div>

          {activeTab === 'inspector' && (
            <div className="space-y-2">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Source Material</p>
               <div className="flex flex-col gap-1">
                 {files.map(f => (
                   <button key={f.id} onClick={() => setSelectedDocId(f.id)} className={`w-full text-left p-3 rounded-xl text-[11px] font-bold truncate transition-all ${selectedDocId === f.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50 border border-transparent hover:border-slate-200'}`}>
                     {f.file.name}
                   </button>
                 ))}
               </div>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
          {activeTab === 'summary' && (
            <div className="max-w-5xl mx-auto space-y-8">
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 flex items-center gap-2"><Info className="w-4 h-4 text-emerald-500" /> Intelligence Overview</h2>
                <p className="text-lg font-medium text-slate-800 leading-relaxed italic">"{results.masterSummary}"</p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="font-black text-sm text-slate-900 uppercase tracking-tight">Clinical Evidence Matrix</h3>
                  </div>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                        <th className="p-6">Claimed Condition</th>
                        <th className="p-6">Readiness</th>
                        <th className="p-6">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {results.summary.map((s, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-all">
                          <td className="p-6">
                            <span className="font-bold text-slate-900 text-sm">{s.condition}</span>
                            <div className="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-tighter">{s.gaps?.length || 0} Gaps Identified</div>
                          </td>
                          <td className="p-6">
                            <div className="flex items-center gap-3">
                              <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 transition-all duration-1000" style={{ width: `${s.readinessScore}%` }}></div>
                              </div>
                              <span className="text-xs font-black font-mono text-emerald-600">{s.readinessScore}%</span>
                            </div>
                          </td>
                          <td className="p-6">
                             <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${s.nexusScore > 70 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {s.nexusScore > 70 ? 'Ready' : 'Incomplete'}
                             </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'inspector' && (
            <div className="h-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
              <DocumentViewer 
                file={selectedFile}
                highlights={results.flags.filter(f => f.docId === selectedDocId)}
                activeFlagId={selectedFlagId}
                onJump={(flag) => setSelectedFlagId(flag.id)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
