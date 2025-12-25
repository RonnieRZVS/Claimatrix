
import React, { useState } from 'react';
import { Upload, Shield, FileText, X, AlertCircle, Sparkles } from 'lucide-react';
import { MinimalContext, UploadedFile } from '../types';
import { fileToBase64 } from '../services/geminiService';

interface SetupFormProps {
  onAnalyze: (context: MinimalContext, files: UploadedFile[]) => void;
  isAnalyzing: boolean;
}

export const SetupForm: React.FC<SetupFormProps> = ({ onAnalyze, isAnalyzing }) => {
  const [conditionsText, setConditionsText] = useState("");
  const [claimType, setClaimType] = useState<MinimalContext['claimType']>("Primary");
  const [patientInfo, setPatientInfo] = useState("");
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newFiles: UploadedFile[] = [];
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      try {
        const base64 = await fileToBase64(file);
        newFiles.push({ file, id: crypto.randomUUID(), base64, mimeType: file.type });
      } catch (err) { console.error(err); }
    }
    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (id: string) => setFiles(prev => prev.filter(f => f.id !== id));

  const handleSubmit = () => {
    setError(null);
    const parsedConditions = conditionsText.split(',').map(s => s.trim()).filter(Boolean);
    if (parsedConditions.length === 0) return setError("Enter at least one condition.");
    if (files.length === 0) return setError("Upload documents to scan.");
    
    onAnalyze({ claimedConditions: parsedConditions, claimType, patientInfo }, files);
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
      <div className="bg-slate-900 px-8 py-8 border-b border-slate-800">
        <h2 className="text-2xl font-black text-white flex items-center gap-3">
          <Shield className="w-8 h-8 text-emerald-400" />
          RZ ClaimStacker
        </h2>
        <p className="text-slate-400 text-sm mt-2">Initialize Intelligent Evidence Scanning & Intelligence.</p>
      </div>

      <div className="p-8 space-y-8">
        <div className="space-y-4">
          <label className="block text-xs font-black uppercase tracking-widest text-slate-500">Target Conditions</label>
          <input
            type="text"
            value={conditionsText}
            onChange={(e) => setConditionsText(e.target.value)}
            placeholder="e.g. PTSD, Sleep Apnea, Tinnitus..."
            className="w-full px-5 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-emerald-500 focus:bg-white transition-all outline-none font-medium"
          />
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-black uppercase tracking-widest text-slate-500">Submission Packages</label>
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-400 transition-all text-center relative cursor-pointer group">
            <input type="file" multiple accept="application/pdf,image/*" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
            <Upload className="w-10 h-10 text-slate-300 mx-auto mb-4 group-hover:text-emerald-500 transition-colors" />
            <p className="text-sm font-bold text-slate-600">Drop PDF or Images to scan</p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {files.map(f => (
              <div key={f.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
                <div className="flex items-center gap-3 truncate">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-700 truncate">{f.file.name}</span>
                </div>
                <button onClick={() => removeFile(f.id)} className="p-1 hover:text-red-500 text-slate-400"><X className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>

        {error && <div className="p-4 bg-red-50 text-red-600 text-xs font-bold rounded-xl flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

        <button
          onClick={handleSubmit}
          disabled={isAnalyzing}
          className="w-full py-5 rounded-2xl bg-[#0f172a] hover:bg-black text-white font-black text-lg transition-all shadow-xl disabled:opacity-50"
        >
          {isAnalyzing ? 'SCANNING ENGINE ACTIVE...' : 'START EVIDENCE SCAN'}
        </button>
      </div>
    </div>
  );
};
