
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { MinimalContext, AnalysisResult, UploadedFile, EvidenceFlag } from "../types";

const cleanJsonOutput = (text: string): string => {
  try {
    let cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      return cleaned.substring(firstBrace, lastBrace + 1);
    }
    return cleaned;
  } catch (e) {
    return text;
  }
};

export const analyzeDocuments = async (
  context: MinimalContext,
  files: UploadedFile[],
  onProgress?: (progress: number, stage: string) => void
): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Flash for high-speed OCR and extraction
  const modelName = 'gemini-3-flash-preview'; 

  const fileResults: any[] = [];
  const batchSize = 3; // Efficient parallel processing
  
  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);
    const progress = Math.round((i / files.length) * 100);
    if (onProgress) onProgress(progress, `Scanning Batch ${Math.floor(i/batchSize) + 1}...`);

    const batchPromises = batch.map(async (f) => {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: {
          role: 'user',
          parts: [
            { text: `Identify clinical evidence for: ${context.claimedConditions.join(', ')}. 
                     Extract Diagnosis, Nexus, and Chronological events. 
                     Format: JSON.` },
            { inlineData: { mimeType: f.mimeType, data: f.base64 } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { 
                type: Type.ARRAY, 
                items: { 
                  type: Type.OBJECT, 
                  properties: { 
                    condition: { type: Type.STRING }, 
                    text: { type: Type.STRING },
                    nexusScore: { type: Type.NUMBER },
                    readinessScore: { type: Type.NUMBER },
                    gaps: { type: Type.ARRAY, items: { type: Type.STRING } }
                  } 
                } 
              },
              flags: { 
                type: Type.ARRAY, 
                items: { 
                  type: Type.OBJECT, 
                  properties: { 
                    condition: { type: Type.STRING },
                    type: { type: Type.STRING }, 
                    snippet: { type: Type.STRING }, 
                    page: { type: Type.NUMBER },
                    boundingBox: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        width: { type: Type.NUMBER },
                        height: { type: Type.NUMBER }
                      }
                    }
                  } 
                } 
              },
              timeline: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    date: { type: Type.STRING },
                    type: { type: Type.STRING },
                    description: { type: Type.STRING },
                    condition: { type: Type.STRING }
                  }
                }
              }
            }
          }
        }
      });
      const parsed = JSON.parse(cleanJsonOutput(response.text || "{}"));
      return { ...parsed, docId: f.id };
    });

    const results = await Promise.all(batchPromises);
    fileResults.push(...results);
  }

  if (onProgress) onProgress(95, "Synthesizing Evidence Map...");

  const synthesisResponse = await ai.models.generateContent({
    model: modelName,
    contents: `Summarize the findings for these conditions: ${JSON.stringify(fileResults.map(r => r.summary))}`
  });

  return {
    context,
    documents: files.map(f => ({ id: f.id, filename: f.file.name, pages: 1 })),
    flags: fileResults.flatMap(r => (r.flags || []).map((f: any) => ({ 
      ...f, 
      docId: r.docId, 
      id: crypto.randomUUID(),
      confidence: 1.0,
      timestamp: new Date().toISOString()
    }))),
    summary: fileResults.flatMap(r => r.summary || []),
    timeline: fileResults.flatMap(r => r.timeline || []),
    matrix: [],
    masterSummary: synthesisResponse.text
  };
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};
