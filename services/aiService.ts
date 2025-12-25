import { ClaimPackage } from "../types";
import { PageSelection } from './documentProcessor';
import { GoogleGenAI } from "@google/genai";
import * as pdfjs from 'pdfjs-dist';
import { findIcdCode } from './icd10Database';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@4.5.136/build/pdf.worker.mjs`;

// Initialize the client-side AI instance - Using Gemini 3 Pro for Maximum Precision
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface Part {
    inlineData?: {
        mimeType: string;
        data: string;
    };
    text?: string;
}

export interface ReviewItem {
    check: string;
    status: 'Pass' | 'Fail' | 'Warn';
    reason: string;
}

export interface PredictedOutcome {
    conditionName: string;
    likelihood: string;
    predictedRating: string;
    rationale: string;
}

export interface AnalysisReport {
    claimantName: string;
    strategicSummary: string;
    reviewItems: ReviewItem[];
    predictedOutcomes: PredictedOutcome[];
}

const convertPdfToImages = async (pdf: pdfjs.PDFDocumentProxy, filename: string, setStatus: (status: string) => void): Promise<Part[]> => {
    const parts: Part[] = [];
    const numPages = pdf.numPages;
    const scale = numPages > 30 ? 1.8 : 2.5; 
    const quality = 0.9;

    for (let i = 1; i <= numPages; i++) {
        setStatus(`Visual scanning ${filename}: page ${i}/${numPages}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (context) {
            await page.render({ canvasContext: context, viewport }).promise;
            const base64Url = canvas.toDataURL('image/jpeg', quality);
            const base64Data = base64Url.split(',')[1];
            parts.push({ inlineData: { mimeType: 'image/jpeg', data: base64Data } });
        }
    }
    return parts;
};

const processPdfFile = async (file: File, setStatus: (status: string) => void): Promise<Part[]> => {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        return await convertPdfToImages(pdf, file.name, setStatus);
    } catch (error) {
        throw new Error(`Failed to process pdf ${file.name.toLowerCase()}.`);
    }
};

const filesToGenerativeParts = async (files: File[], setStatus: (status: string) => void): Promise<Part[]> => {
    const allParts: Part[] = [];
    for (const file of files) {
        if (file.type === 'application/pdf') {
            const pdfParts = await processPdfFile(file, setStatus);
            allParts.push(...pdfParts);
        } else {
            const reader = new FileReader();
            const part = await new Promise<Part>((res, rej) => {
                reader.onloadend = () => res({ inlineData: { mimeType: file.type, data: (reader.result as string).split(',')[1] } });
                reader.onerror = rej;
                reader.readAsDataURL(file);
            });
            allParts.push(part);
        }
    }
    return allParts;
};

/**
 * MAIN ANALYSIS SERVICE - RZ MASTER SOP V80.15T (STRICT ADHERENCE EDITION)
 *
 * IMPORTANT: The returned ClaimPackage is annotated with `sopLocked: true`.
 * This ensures the front-end treats it as produced/validated using the SOP and
 * restricts manual creation/editing unless run again through this AI SOP flow.
 */
export const analyzeClaimPackage = async (
    files: File[],
    selection: PageSelection,
    conditions: { name: string, claimTypes: string[], secondaryTo?: string }[],
    setStatus: (status: string) => void,
    context: 'standardGenerator' | 'rebuttalGenerator' | 'bddGenerator' | 'severanceGenerator'
): Promise<{ claimPackage: ClaimPackage, generatorType: 'standard' | 'rebuttal' | 'bdd' | 'severance' }> => {
    
    let generatorType: 'standard' | 'rebuttal' | 'bdd' | 'severance' = 'standard';
    if (context === 'bddGenerator') generatorType = 'bdd';
    else if (context === 'severanceGenerator') generatorType = 'severance';
    else if (context === 'rebuttalGenerator') generatorType = 'rebuttal';

    try {
        const fileParts = await filesToGenerativeParts(files, setStatus);
        const conditionsContext = conditions.map(c => `- ${c.name} (${c.claimTypes.join(', ')})${c.secondaryTo ? ` secondary to ${c.secondaryTo}` : ''}`).join('\n');
        
        const systemInstruction = `
        **SOP: OPTIMIZED VA CLAIM SUBMISSION PACKAGE (V80.15T)**
        You are an Expert VA Claims Strategist. You MUST strictly follow the principles and step-by-step construction rules below.

        ### **CORE STRATEGIC PRINCIPLES:**
        1. **ABSOLUTE GROUNDING:** 100% grounded in provided documents. NO hallucinations or assumptions.
        2. **BALANCED SUMMARIZATION:** Timeline/deployment must be balanced summaries. NO word-for-word repetition.
        3. **VERBATIM ICD-10 ACCURACY:** Precise ICD-10 codes MUST be present for every condition (e.g., G47.33).
        4. **PERSUASIVE FRAMING:** Use assertive, legally precise language and active voice. Articulate "primary evidentiary value".
        5. **LEAN AND MEAN:** Eliminate fluff (e.g., "I believe", "It appears"). Use commanding declarations.
        6. **SENTENCE CASE ONLY:** Capitalize the first letter of sentences and proper nouns (VA, CFR, ICD-10) only. NO TITLE CASE.
        7. **KEY TERM BOLDING:** You MUST bold the words "**Condition**", "**Evidence**", and "**Nexus**" whenever they appear in summaries for quick scanning.

        ### **STEP-BY-STEP CONSTRUCTION:**

        **Step 1: Claimant & Claim Identification**
        - List conditions followed by accurate ICD-10 codes.

        **Step 2: Claim Overview (VA/38 CFR Citation Mandatory)**
        - Write an assertive summary.
        - Mandatory Citation: Use **38 C.F.R. § 3.2501** for Supplemental/Rebuttals OR **38 C.F.R. § 3.310** for Secondary connections.

        **Step 3: Package Key Points (Character-Balanced & CFR Mandatory)**
        - **EQUAL CHARACTER LENGTH:** Every point MUST have approximately the same length for a balanced presentation.
        1. **In-Service Onset & Chronicity:** Cite **38 C.F.R. § 3.303(b)**.
        2. **Compelling Lay Evidence:** Cite **38 C.F.R. § 3.159(a)**.
        3. **Confirmed Diagnosis & Pervasive Impairment:** Cite **38 C.F.R. § 4.10**.
        4. **Unequivocal Medical & Legal Nexus:** Cite **38 C.F.R. § 3.310(a)**.
        5. **Corroborating Evidence & Ongoing Impact:** Cite **38 C.F.R. § 4.6**.

        **Step 4: Document Contents and Summary**
        - Descriptions must articulate the "primary evidentiary value" of each item.
        - Use bolding for "**Evidence**" and "**Nexus**" where relevant.

        **Step 5: Summary & Closing**
        - Professional statement of purpose (e.g., "This package is submitted as a Fully Developed Claim (FDC)...").

        **USER CONDITIONS:**
        ${conditionsContext}
        `;

        const schema = {
            type: "OBJECT",
            properties: {
                claimant: {
                    type: "OBJECT",
                    properties: {
                        name: { type: "STRING" },
                        dob: { type: "STRING" },
                        phone: { type: "STRING" },
                        vaFileNumber: { type: "STRING" },
                        ssn: { type: "STRING" },
                        email: { type: "STRING" },
                    },
                },
                conditions: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            name: { type: "STRING" },
                            claimTypes: { type: "ARRAY", items: { type: "STRING" } },
                            diagnosticCode: { type: "STRING" },
                            secondaryTo: { type: "STRING" },
                        },
                    }
                },
                documents: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            name: { type: "STRING" },
                            relevance: { type: "STRING" },
                        },
                    }
                },
                claimOverview: { type: "STRING" },
                keyPoints: {
                    type: "OBJECT",
                    properties: {
                        inServiceOnset: { type: "STRING" },
                        layEvidence: { type: "STRING" },
                        diagnosisImpairment: { type: "STRING" },
                        nexus: { type: "STRING" },
                        corroboratingEvidence: { type: "STRING" },
                    },
                },
                inSummary: { type: "STRING" },
            },
        };

        const result = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: [{ role: "user", parts: [...fileParts, { text: "EXECUTE FULL AUDIT PER SOP V80.15T. ENSURE BALANCED PILLAR LENGTH, BOLD KEY TERMS (Condition, Evidence, Nexus), AND MANDATORY CFR CITATIONS. USE SENTENCE CASE." }] }],
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.1,
                responseMimeType: "application/json",
                responseSchema: schema,
                thinkingConfig: { thinkingBudget: 4000 }
            },
        });

        const aiData = JSON.parse(result.text || "{}");

        const claimPackage: ClaimPackage = {
            claimant: {
                name: aiData.claimant?.name || "",
                dob: aiData.claimant?.dob || "",
                phone: aiData.claimant?.phone || "",
                vaFileNumber: aiData.claimant?.vaFileNumber || "",
                ssn: aiData.claimant?.ssn || "",
                email: aiData.claimant?.email || "",
            },
            conditions: (aiData.conditions || []).map((c: any) => ({
                id: crypto.randomUUID(),
                name: c.name,
                diagnosticCode: c.diagnosticCode || findIcdCode(c.name),
                claimType: c.claimTypes || [],
                secondaryTo: c.secondaryTo || "",
            })),
            documents: (aiData.documents || []).map((d: any) => ({
                id: crypto.randomUUID(),
                name: d.name || "Evidence record",
                pages: "Audited",
                relevance: d.relevance || "",
            })),
            claimOverview: aiData.claimOverview || "",
            keyPoints: {
                inServiceOnset: aiData.keyPoints?.inServiceOnset || "",
                layEvidence: aiData.keyPoints?.layEvidence || "",
                diagnosisImpairment: aiData.keyPoints?.diagnosisImpairment || "",
                nexus: aiData.keyPoints?.nexus || "",
                corroboratingEvidence: aiData.keyPoints?.corroboratingEvidence || "",
            },
            inSummary: aiData.inSummary || "",

            // Enforce SOP flag — package was created per SOP V80.15T
            sopLocked: true,
        };

        return { claimPackage, generatorType };

    } catch (error) {
        console.error("Critical Failure:", error);
        throw new Error("AI engine failed to execute SOP V80.15T protocols. Ensure documents are legible.");
    }
};
