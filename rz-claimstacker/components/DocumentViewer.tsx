
import React, { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { EvidenceFlag, UploadedFile } from '../types';
import { Copy, ZoomIn, ZoomOut, FileText, AlertCircle, Maximize } from 'lucide-react';

// Stabilized worker path for ESM environments
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

interface DocumentViewerProps {
  file?: UploadedFile;
  highlights: EvidenceFlag[];
  activeFlagId?: string | null;
  onJump: (flag: EvidenceFlag) => void;
}

const LazyPage: React.FC<{ 
  pageNumber: number; 
  width: number; 
  highlights: EvidenceFlag[]; 
  activeFlagId?: string | null;
  onCopySnippet: (text: string) => void;
}> = ({ pageNumber, width, highlights, activeFlagId, onCopySnippet }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setIsVisible(true);
    }, { rootMargin: '400px' });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const getHighlightStyle = (type: string, isSelected: boolean) => {
    const base = "absolute cursor-pointer transition-all duration-300 group mix-blend-multiply";
    const status = isSelected ? "border-2 z-50 shadow-lg scale-105" : "border opacity-40 hover:opacity-100 z-20";
    const colors = type === 'contradiction' ? "bg-red-400 border-red-600" :
                 type === 'nexus' ? "bg-indigo-400 border-indigo-600" :
                 "bg-amber-400 border-amber-600";
    return `${base} ${status} ${colors}`;
  };

  return (
    <div ref={ref} id={`page-${pageNumber}`} className="relative mb-8 bg-white shadow-xl mx-auto" style={{ width, minHeight: width * 1.2 }}>
      {isVisible ? (
        <Page 
          pageNumber={pageNumber} 
          width={width}
          renderTextLayer={false}
          renderAnnotationLayer={false}
        >
          {highlights.map(flag => (
            <div
              key={flag.id}
              className={getHighlightStyle(flag.type, flag.id === activeFlagId)}
              style={{
                left: `${flag.boundingBox?.x}%`,
                top: `${flag.boundingBox?.y}%`,
                width: `${flag.boundingBox?.width}%`,
                height: `${flag.boundingBox?.height}%`
              }}
              onClick={() => onCopySnippet(flag.snippet)}
            >
              {flag.id === activeFlagId && (
                <div className="absolute -top-8 left-0 bg-slate-900 text-white text-[9px] px-2 py-1 rounded whitespace-nowrap font-black">
                  {flag.type.toUpperCase()}
                </div>
              )}
            </div>
          ))}
        </Page>
      ) : (
        <div className="flex items-center justify-center h-full text-slate-300 font-bold">P.{pageNumber}</div>
      )}
    </div>
  );
};

export const DocumentViewer: React.FC<DocumentViewerProps> = ({ file, highlights, activeFlagId }) => {
  const [numPages, setNumPages] = useState<number>(0);
  const [zoom, setZoom] = useState(1.0);
  const [error, setError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeFlagId) {
      const flag = highlights.find(h => h.id === activeFlagId);
      if (flag) {
        document.getElementById(`page-${flag.page}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [activeFlagId, highlights]);

  if (!file) return <div className="h-full flex items-center justify-center text-slate-500 bg-[#0f172a]">Ready for Intake</div>;

  return (
    <div className="h-full flex flex-col bg-[#1e293b]">
      <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 z-10">
        <div className="flex items-center gap-2">
           <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="p-1.5 text-slate-400 hover:text-white"><ZoomOut className="w-4 h-4" /></button>
           <span className="text-[10px] text-slate-300 font-mono">{(zoom * 100).toFixed(0)}%</span>
           <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="p-1.5 text-slate-400 hover:text-white"><ZoomIn className="w-4 h-4" /></button>
        </div>
        <div className="text-[10px] text-slate-500 font-black uppercase tracking-tighter">
          {file.file.name}
        </div>
      </div>

      <div ref={containerRef} className="flex-1 overflow-auto p-8 bg-[#0f172a] custom-scrollbar">
        {error ? (
          <iframe src={`data:application/pdf;base64,${file.base64}`} className="w-full h-full border-none" />
        ) : (
          <Document
            file={`data:application/pdf;base64,${file.base64}`}
            onLoadSuccess={({ numPages }) => setNumPages(numPages)}
            onLoadError={() => setError(true)}
            loading={<div className="text-emerald-400 text-xs animate-pulse">Initializing Renderer...</div>}
          >
            {Array.from({ length: numPages }, (_, i) => (
              <LazyPage 
                key={i} 
                pageNumber={i + 1} 
                width={800 * zoom} 
                highlights={highlights.filter(h => h.page === i + 1)}
                activeFlagId={activeFlagId}
                onCopySnippet={(t) => navigator.clipboard.writeText(t)}
              />
            ))}
          </Document>
        )}
      </div>
    </div>
  );
};
