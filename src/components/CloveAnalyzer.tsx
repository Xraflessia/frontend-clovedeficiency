import React, { useState, useRef, useEffect } from "react";
import { 
  Upload, 
  Leaf, 
  Sparkles, 
  AlertCircle, 
  CheckCircle,
  FileImage,
  RefreshCw,
  Gauge,
  Info,
  Server,
  CloudLightning
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion"; // Pastikan framer-motion terinstall
import { PredictionData, PredictionHistoryItem } from "../types"; // Sesuaikan path jika perlu

interface CloveAnalyzerProps {
  onPredictionSuccess: (item: PredictionHistoryItem) => void;
  recentHistory: PredictionHistoryItem[];
  file: File | null;
  setFile: (file: File | null) => void;
  previewUrl: string | null;
  setPreviewUrl: (url: string | null) => void;
}

export default function CloveAnalyzer({ 
  onPredictionSuccess, 
  recentHistory,
  file,
  setFile,
  previewUrl,
  setPreviewUrl
}: CloveAnalyzerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  
  // Settings
  const [endpointUrl, setEndpointUrl] = useState("https://xrafel-clove-leaf-backend.hf.space/predict");
  const [useManualEndpoint, setUseManualEndpoint] = useState(false); 
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Membersihkan (Cleanup) proses Fetch yang menggantung saat komponen di-unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileSelection(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelection(files[0]);
    }
  };

  const handleFileSelection = (selectedFile: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(selectedFile.type.toLowerCase())) {
      setError("Please select a valid high-resolution image file (PNG/JPEG/JPG).");
      return;
    }

    setFile(selectedFile);
    setError(null);
    setPrediction(null);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearSelection = () => {
    setFile(null);
    setPreviewUrl(null);
    setPrediction(null);
    setError(null);
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const runDiagnostic = async () => {
    if (!file) {
      setError("Please select a clove leaf image to analyze.");
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);
    setPrediction(null);

    const steps = [
      "Compressing image payload (Pillow optimization)...",
      "Running TensorFlow neural layers (CNN MobileNetV2)...",
      "Evaluating inductive GCN nodes & spectral graph features...",
      "Mapping local clove nutrient profiles (N-P-K grid)...",
      "Generating organic botanical diagnosis via Google Gemini..."
    ];

    let stepIndex = 0;
    setLoadingStep(steps[0]);

    const stepInterval = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length;
      setLoadingStep(steps[stepIndex]);
    }, 1200);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const targetUrl = useManualEndpoint && endpointUrl
        ? endpointUrl
        : import.meta.env?.VITE_API_URL 
          ? `${import.meta.env.VITE_API_URL}/predict`
          : "https://xrafel-clove-leaf-backend.hf.space/predict";

      const response = await fetch(targetUrl, {
        method: "POST",
        body: formData,
        signal: abortControllerRef.current.signal,
      });

      clearInterval(stepInterval);

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.message || `API server issue (${response.status})`);
      }

      const payload = await response.json();
      
      if (payload.status === "success" && payload.data) {
        setPrediction(payload.data);
        
        onPredictionSuccess({
          id: payload.data.id,
          fileName: file.name,
          predictedClass: payload.data.predicted_class,
          confidence: payload.data.confidence_score,
          status: "success",
          date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          recommendation: payload.data.recommendation,
          imageUrl: previewUrl || undefined
        });

        // --- TAMBAHAN KUNCI SINKRONISASI HISTORY ---
        // Memberi sinyal ke seluruh aplikasi bahwa ada data baru di database
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('refreshHistory'));
        }
        // -------------------------------------------

      } else {
        throw new Error(payload.message || "Invalid payload format received from backend API.");
      }
    } catch (err: any) {
      clearInterval(stepInterval);
      
      if (err.name === 'AbortError') {
        console.log("Analysis cancelled by user.");
        return;
      }

      console.error(err);
      setError(err.message || "Failed to analyze leaf. Verify backend service is online.");
      
      onPredictionSuccess({
        id: `fail-${Math.random().toString(36).substr(2, 5)}`,
        fileName: file.name,
        predictedClass: "Error Analysis",
        confidence: 0,
        status: "error",
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        recommendation: err.message || "Failed to analyze leaf. Verify backend service is online.",
        imageUrl: previewUrl || undefined
      });
    } finally {
      clearInterval(stepInterval);
      setIsLoading(false);
    }
  };

  const getBadgeColors = (predictedClass: string) => {
    const cls = predictedClass.toLowerCase();
    if (cls.includes("fosfor") || cls.includes("phosphorus")) {
      return { text: "text-amber-800 bg-amber-50 border-amber-200/60", icon: "text-amber-500", glow: "shadow-amber-100" };
    }
    if (cls.includes("nitrogen")) {
      return { text: "text-blue-800 bg-blue-50 border-blue-200/60", icon: "text-blue-500", glow: "shadow-blue-100" };
    }
    if (cls.includes("kalium") || cls.includes("potassium")) {
      return { text: "text-purple-800 bg-purple-50 border-purple-200/60", icon: "text-purple-500", glow: "shadow-purple-100" };
    }
    if (cls.includes("magnesium")) {
      return { text: "text-pink-800 bg-pink-50 border-pink-200/60", icon: "text-pink-500", glow: "shadow-pink-100" };
    }
    return { text: "text-emerald-800 bg-emerald-50 border-emerald-200/60", icon: "text-emerald-500", glow: "shadow-emerald-100" };
  };

  return (
    <div className="bg-transparent rounded-xl p-1 h-full flex flex-col justify-between overflow-y-auto no-scrollbar">
      
      {/* Upper header section */}
      <div>
        <div className="flex items-center justify-between mb-4 border-b border-black/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Leaf className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-neutral-800">Clove Diagnostics Interface</h3>
              <p className="text-[10px] text-neutral-400">CNN-GCN Neural Classifier & Google Gemini</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setUseManualEndpoint(!useManualEndpoint)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all flex items-center gap-1 border ${
                useManualEndpoint 
                  ? "bg-slate-100 text-slate-800 border-slate-200" 
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              <Server className="h-3 w-3" />
              {useManualEndpoint ? "Live Space Mode" : "AI Simulation Mode"}
            </button>
          </div>
        </div>

        {useManualEndpoint && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mb-4 p-2.5 rounded-lg bg-orange-50/50 border border-orange-100 text-[11px]"
          >
            <div className="flex items-center gap-1.5 text-orange-800 font-semibold mb-1">
              <CloudLightning className="h-3 w-3" />
              Hugging Face Space API Endpoint Configuration
            </div>
            <p className="text-[10px] text-orange-700/80 mb-2">
              Our full-stack gateway automatically proxies this endpoint to bypass iframe-CORS constraints.
            </p>
            <div className="flex gap-1">
              <input
                type="text"
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
                placeholder="https://your-space-url.hf.space/predict"
                className="flex-1 bg-white border border-neutral-200 px-2 py-1 rounded text-[10px] text-neutral-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <button 
                onClick={() => setEndpointUrl("https://xrafel-clove-leaf-backend.hf.space/predict")}
                className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-[9px]"
              >
                Reset Default
              </button>
            </div>
          </motion.div>
        )}

        {/* Drag and Drop Zone */}
        {!file ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 shadow-xs ${
              isDragging 
                ? "border-emerald-500 bg-emerald-50/40 scale-[0.99]" 
                : "border-neutral-200 bg-white hover:bg-neutral-50/50"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/jpeg, image/jpg, image/png, image/webp"
              className="hidden"
            />
            <div className="mx-auto w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center shadow-xs text-neutral-400 mb-3">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-neutral-700">Drag or click to upload clove leaf photo</p>
            <p className="text-[10px] text-neutral-400 mt-1">High resolution JPEG, JPG, PNG, or WEBP</p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 max-w-xs mx-auto">
              <span className="text-[9px] bg-neutral-100 px-2 py-0.5 rounded text-neutral-500 border border-neutral-150">Pillow Compression</span>
              <span className="text-[9px] bg-neutral-100 px-2 py-0.5 rounded text-neutral-500 border border-neutral-150">Fast Inference</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Visual preview card */}
            <div className="relative rounded-xl overflow-hidden bg-neutral-950 border border-neutral-800 h-52 flex flex-col justify-between p-3 group">
              <img
                src={previewUrl || ""}
                alt="Selected Clove Leaf"
                className="absolute inset-0 w-full h-full object-cover opacity-90 transition-all duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10">
                <div className="flex items-center justify-between">
                  <div className="truncate text-white">
                    <p className="text-[11px] font-semibold truncate">{file.name}</p>
                    <p className="text-[9px] text-neutral-300">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  {!isLoading && (
                    <button
                       onClick={clearSelection}
                       className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[9px] font-medium transition-all"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Inference Workspace Status/Ready Panel */}
            <div className="rounded-xl border border-neutral-200 bg-white p-4 flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-800 mb-1.5">
                  <FileImage className="h-3.5 w-3.5 text-emerald-600" />
                  Image Verification OK
                </div>
                <p className="text-[10px] text-neutral-500 leading-relaxed">
                  Image file is uploaded and ready for analysis. The inference engine will process deep MobileNetV2 features mapped on your global spectral graph.
                </p>
              </div>

              {!isLoading && !prediction && (
                <button
                  onClick={runDiagnostic}
                  className="w-full mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-900 text-white py-2 text-xs font-semibold transition-all shadow-sm cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  Compute Live Diagnosis
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Loading Animation Area */}
      {isLoading && (
        <div className="my-6 p-6 rounded-xl bg-white border border-neutral-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 animate-ping" />
            <div className="w-10 h-10 rounded-full border-2 border-dashed border-emerald-500 border-t-transparent animate-spin flex items-center justify-center" />
            <Leaf className="absolute h-4 w-4 text-emerald-600 animate-pulse" />
          </div>
          
          <p className="text-xs font-semibold text-neutral-700 mt-4 animate-pulse">Running Neural Pipeline</p>
          <p className="text-[10px] text-neutral-400 mt-1 max-w-sm font-mono tracking-tight text-emerald-600 bg-emerald-50/40 px-3 py-1 rounded-md">
            {loadingStep}
          </p>
        </div>
      )}

      {/* Errors display */}
      {error && (
        <div className="my-4 p-3.5 rounded-xl bg-rose-50 border border-rose-100 text-[11px] flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
          <div className="flex-1">
            <span className="font-semibold text-rose-800 block mb-0.5">Pipeline Processing Failure</span>
            <p className="text-rose-700/90 leading-relaxed mb-2">{error}</p>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={runDiagnostic}
                className="px-2 py-0.5 rounded bg-rose-150 text-rose-900 border border-rose-200 font-semibold text-[10px] flex items-center gap-1 hover:bg-rose-200 transition-all"
              >
                <RefreshCw className="h-3 w-3" />
                Retry Call
              </button>
              <button
                onClick={() => {
                  setUseManualEndpoint(false);
                  setError(null);
                }}
                className="text-[10px] text-rose-800 underline hover:text-rose-900"
              >
                Switch to Standard Connection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Diagnostic Predictions Result Section */}
      <AnimatePresence>
        {prediction && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-6 border border-black/10 rounded-xl overflow-hidden bg-white/40 backdrop-blur-md shadow-sm flex flex-col"
          >
            {(() => {
              const bgStyles = getBadgeColors(prediction.predicted_class);
              return (
                <div className={`p-4 border-b ${bgStyles.text} flex items-center justify-between`}>
                  <div className="flex items-center gap-2">
                    <CheckCircle className={`h-4 w-4 ${bgStyles.icon}`} />
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-widest leading-none mb-1 font-mono font-bold">Predicted Class</p>
                      <h4 className="text-sm font-semibold tracking-tight">{prediction.predicted_class}</h4>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-[9px] text-neutral-400 font-mono leading-none mb-1">Confidence</p>
                    <div className="flex items-center gap-1.5">
                      <Gauge className={`h-3.5 w-3.5 ${bgStyles.icon}`} />
                      <span className="text-xs font-bold font-mono">{(prediction.confidence_score * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="p-4 bg-stone-50/40">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 mb-2">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Gemini Multi-Agent Remediation Strategy:
              </div>
              
              <div className="text-[11px] text-neutral-700 leading-relaxed font-body whitespace-pre-line bg-neutral-900/5 rounded-lg p-3 border border-black/5 max-h-48 overflow-y-auto no-scrollbar shadow-inner">
                {prediction.recommendation}
              </div>

              <div className="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400">
                <span className="flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  ID: {prediction.id.substring(0, 11)}..
                </span>
                <span>{new Date(prediction.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}