import { useState, useEffect } from "react";
import { 
  Leaf, 
  Clock, 
  Sparkles,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Heart,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import CloveAnalyzer from "./components/CloveAnalyzer";
import { PredictionHistoryItem } from "./types";

// Dynamic custom visual thumbnail for leaf specimens in the history box
function LeafThumbnail({ item }: { item: PredictionHistoryItem }) {
  if (item.imageUrl) {
    return (
      <div className="relative h-12 w-12 rounded-lg overflow-hidden border border-black/10 shadow-xs shrink-0 bg-neutral-100 flex items-center justify-center">
        <img 
          src={item.imageUrl} 
          alt="Leaf Specimen" 
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Visual vectors for mock histories to resemble genuine deficiencies
  const isHealthy = item.predictedClass.toLowerCase().includes("healthy") || item.predictedClass.toLowerCase().includes("sehat");
  const isNitrogen = item.predictedClass.toLowerCase().includes("nitrogen");
  const isKalium = item.predictedClass.toLowerCase().includes("kalium");

  return (
    <div className={`h-12 w-12 rounded-lg border border-black/5 shadow-xs shrink-0 flex items-center justify-center relative overflow-hidden ${
      isHealthy 
        ? "bg-gradient-to-br from-emerald-400 to-teal-500" 
        : isNitrogen 
        ? "bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-300" 
        : "bg-gradient-to-br from-orange-400 via-amber-600 to-amber-700"
    }`}>
      {/* Decorative inner leaf silhouette vector */}
      <svg className="w-6 h-6 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707.707M12 5a7 7 0 100 14 7 7 0 000-14z" />
      </svg>
      <span className="absolute bottom-0.5 right-1 text-[9px] drop-shadow-md">
        {isHealthy ? "🌿" : isNitrogen ? "🍁" : "🍂"}
      </span>
    </div>
  );
}

export default function App() {
  // Global File states triggered by landing section clicks
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  // Highlight modal state
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<PredictionHistoryItem | null>(null);

  // Data history langsung ditarik dari database
  const [diagnosesHistory, setDiagnosesHistory] = useState<PredictionHistoryItem[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);

  // Fungsi fetch data dari Supabase via Backend
  const fetchHistory = async () => {
    try {
      setIsHistoryLoading(true);
      const response = await fetch("https://xrafel-clove-leaf-backend.hf.space/history");
      const result = await response.json();
      
      if (result.status === "success") {
        // Mapping data dari backend ke format frontend
        const mappedData: PredictionHistoryItem[] = result.data.map((item: any) => ({
          id: item.id,
          fileName: "Cloud Record", // Jika database tidak nyimpan filename, pakai teks default
          predictedClass: item.predicted_class,
          confidence: item.confidence_score,
          status: "success",
          date: new Date(item.timestamp).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short'
          }),
          recommendation: item.recommendation,
          imageUrl: item.image_url
        }));
        setDiagnosesHistory(mappedData);
      }
    } catch (error) {
      console.error("Gagal mengambil history dari database:", error);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  // Jalankan fetch saat pertama kali, dan pasang listener untuk otomatis refresh
  useEffect(() => {
    fetchHistory();
    window.addEventListener('refreshHistory', fetchHistory);
    return () => window.removeEventListener('refreshHistory', fetchHistory);
  }, []);

  const handleNewPrediction = (newItem: PredictionHistoryItem) => {
    // Optimistic update: langsung munculkan di layar tanpa nunggu load selesai
    setDiagnosesHistory(prev => [newItem, ...prev]);
  };

  const handleScrollToHistory = () => {
    const el = document.getElementById("supabase-history-box");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col bg-transparent text-foreground relative font-body overflow-x-hidden selection:bg-emerald-200">
      
      {/* Ambient Visual Animated Organic Background/Video */}
      <div className="fixed inset-0 w-full h-screen overflow-hidden pointer-events-none z-0">
        <video 
          className="absolute inset-0 w-full h-full object-cover object-left-top pointer-events-none opacity-95"
          autoPlay
          loop
          muted
          playsInline
        >
          <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260319_015952_e1deeb12-8fb7-4071-a42a-60779fc64ab6.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-600/5 to-transparent animate-pulse" style={{ animationDuration: "12s" }} />
      </div>

      {/* NAVBAR Structure */}
      <header className="relative z-20 flex items-center justify-between px-6 md:px-12 lg:px-20 py-5 border-b border-black/5 backdrop-blur-md bg-transparent">
        <div className="flex items-center gap-2">
          <span className="text-emerald-600 text-xl font-bold">✦</span>
          <span className="logo-text text-xl font-bold tracking-tight text-neutral-800 font-body">
            Cloveye
          </span>
          <span className="text-[10px] bg-emerald-100/80 border border-emerald-200 px-2.5 py-0.5 rounded-full text-emerald-800 font-bold ml-2">
            Client Portal
          </span>
        </div>

        {/* Scroll directly to Supabase History Box */}
        <div>
          <button 
            onClick={handleScrollToHistory}
            className="rounded-full bg-emerald-700 hover:bg-emerald-800 text-white border-0 px-5 py-2 text-xs font-semibold tracking-tight transition duration-200 cursor-pointer shadow-md active:scale-95 flex items-center gap-1.5"
          >
            <Clock className="h-3.5 w-3.5 text-white animate-pulse" />
            Diagnostic History
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="relative z-10 flex-1 flex flex-col items-center w-full px-4 md:px-12 lg:px-20 pt-8 pb-20 overflow-y-auto no-scrollbar">

        {/* 1. Header Hero Title */}
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center font-display text-4xl md:text-5xl lg:text-6xl tracking-tight text-neutral-800 max-w-3xl font-medium leading-[1.05]"
        >
          Clove Leaf <span className="font-display italic text-emerald-700">Predictive</span> Diagnosis
        </motion.h1>

        {/* 2. Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-3 text-center text-xs md:text-sm text-neutral-500 max-w-xl leading-relaxed"
        >
          Instant nutrient analysis using GCN neural models. Upload a leaf photo to trigger deep diagnostic scans and generate treatment rules under local agricultural parameters.
        </motion.p>

        {/* 3. Diagnostic Section Main Wrapper */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-8 w-full max-w-4xl"
          id="dashboard-viewport"
        >
          <div className="rounded-2xl border border-black/5 bg-black/5 backdrop-blur-md shadow-inner p-5 min-h-[400px]">
            <CloveAnalyzer 
              onPredictionSuccess={handleNewPrediction} 
              recentHistory={diagnosesHistory}
              file={file}
              setFile={setFile}
              previewUrl={previewUrl}
              setPreviewUrl={setPreviewUrl}
            />
          </div>

          {/* 4. EXCLUSIVE SOLID WHITE BOX: Supabase Database History Logs */}
          <div 
            id="supabase-history-box" 
            className="mt-8 bg-white rounded-2xl p-6 md:p-8 border border-neutral-200/80 shadow-[0_12px_44px_rgba(0,0,0,0.06)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-widest font-mono">
                  Supabase History Ledger (With Leaf Photos)
                </h4>
              </div>
              <div className="flex items-center gap-1.5 text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full font-mono font-bold self-start">
                SSL Connected • Realtime
              </div>
            </div>

            {/* History Grid/Table List view */}
            <div className="overflow-x-auto min-h-[200px] relative">
              {isHistoryLoading && diagnosesHistory.length === 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-400">
                  <Loader2 className="h-6 w-6 animate-spin mb-2" />
                  <p className="text-xs">Sinkronisasi Database...</p>
                </div>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="text-neutral-400 border-b border-neutral-100 font-bold uppercase tracking-wider text-[9px] pb-2">
                      <th className="py-2.5 px-1">Leaf Photo</th>
                      <th className="py-2.5">Sample Name</th>
                      <th className="py-2.5">Classification</th>
                      <th className="py-2.5 text-right">Confidence</th>
                      <th className="py-2.5 text-right px-2">Remedies</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {diagnosesHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-neutral-50/50 transition duration-150">
                        
                        <td className="py-3 px-1">
                          <LeafThumbnail item={item} />
                        </td>

                        <td className="py-3 font-medium text-neutral-800 max-w-[170px] truncate" title={item.fileName}>
                          <div className="truncate font-semibold">{item.fileName}</div>
                          <div className="text-[9px] text-neutral-400 font-mono mt-0.5">{item.date}</div>
                        </td>

                        <td className="py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.predictedClass.toLowerCase().includes("healthy") || item.predictedClass.toLowerCase().includes("sehat")
                              ? "text-emerald-800 bg-emerald-50 border border-emerald-200" 
                              : item.predictedClass.toLowerCase().includes("error")
                              ? "text-rose-800 bg-rose-50 border border-rose-200"
                              : "text-amber-800 bg-amber-50 border border-amber-200"
                          }`}>
                            {item.predictedClass}
                          </span>
                        </td>

                        <td className="py-3 text-right font-mono font-extrabold text-neutral-700">
                          {item.confidence > 0 ? `${(item.confidence * 100).toFixed(1)}%` : "N/A"}
                        </td>

                        <td className="py-3 text-right px-2">
                          <button
                            onClick={() => setSelectedHistoryItem(item)}
                            className="px-3 py-1 rounded-full bg-neutral-800 hover:bg-neutral-900 text-white border-0 text-[10px] font-semibold cursor-pointer transition active:scale-95 shadow-xs flex items-center gap-1 ml-auto"
                          >
                            <Sparkles className="h-2.5 w-2.5 text-emerald-300" />
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {!isHistoryLoading && diagnosesHistory.length === 0 && (
              <div className="py-12 text-center text-neutral-400 text-xs italic">
                No diagnostic test history recorded in the Supabase database. Upload an image above to start.
              </div>
            )}
          </div>
        </motion.div>
      </main>

      {/* FOOTER */}
      <footer className="relative z-20 py-6 border-t border-black/5 bg-transparent text-center text-xs text-neutral-400 mt-auto">
        <p>Cloveye Botanical Analytics. All rights secured. Master Thesis Prototype.</p>
      </footer>

      {/* HISTORY REPORT MODAL (Displays treatment details and leaf photo) */}
      <AnimatePresence>
        {selectedHistoryItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 text-left">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-neutral-200 shadow-2xl p-6 max-w-lg w-full max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <span className="p-1 px-2.5 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-full font-bold text-[9px] font-mono">SUPABASE RECORD</span>
                  <h3 className="text-sm font-bold text-neutral-800">Diagnostic Summary</h3>
                </div>
                <button 
                  onClick={() => setSelectedHistoryItem(null)}
                  className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 border-0 flex items-center justify-center text-neutral-600 font-bold cursor-pointer transition"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs text-neutral-600 leading-relaxed font-body">
                
                {/* Core Leaf Picture inside the Report Dialog */}
                <div>
                  <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider mb-2">Leaf Specimen Picture</p>
                  {selectedHistoryItem.imageUrl ? (
                    <div className="rounded-xl overflow-hidden h-44 w-full border border-neutral-200 bg-neutral-900 relative">
                      <img 
                        src={selectedHistoryItem.imageUrl} 
                        alt="Analyzed Clove Leaf" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className={`rounded-xl h-24 w-full border border-neutral-100 flex flex-col items-center justify-center text-center p-3 ${
                      selectedHistoryItem.predictedClass.toLowerCase().includes("healthy") 
                        ? "bg-emerald-50 text-emerald-700" 
                        : "bg-amber-50 text-amber-700"
                    }`}>
                      <span className="text-2xl mb-1">🌿</span>
                      <p className="text-[10px] font-semibold">Visual Representation for {selectedHistoryItem.predictedClass} specimen</p>
                      <p className="text-[8px] text-neutral-400">Mock entry uploaded without binary source</p>
                    </div>
                  )}
                </div>

                {/* Statistical summary tiles */}
                <div className="grid grid-cols-2 gap-3 bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                  <div>
                    <p className="text-[9px] text-neutral-400">File Name</p>
                    <p className="font-semibold text-neutral-800 truncate">{selectedHistoryItem.fileName}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-neutral-400">Diagnosis Time</p>
                    <p className="font-semibold text-neutral-800 font-mono text-[10px]">{selectedHistoryItem.date}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-neutral-400">Predicted Classification</p>
                    <p className="font-bold text-amber-900">{selectedHistoryItem.predictedClass}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-neutral-400">Database Confidence Score</p>
                    <p className="font-extrabold text-neutral-700 font-mono">{(selectedHistoryItem.confidence * 100).toFixed(1)}%</p>
                  </div>
                </div>

                {/* Treatment remedies recommendations */}
                {selectedHistoryItem.recommendation ? (
                  <div>
                    <h4 className="font-bold text-neutral-800 uppercase tracking-widest text-[9px] mb-2 flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-amber-500 animate-spin" />
                      Gemini Deficiency Remediation Advice:
                    </h4>
                    <div className="font-body bg-neutral-900 text-neutral-100 p-4 rounded-xl text-[10px] text-left leading-relaxed whitespace-pre-line border border-neutral-800">
                      {selectedHistoryItem.recommendation}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 text-[10px] text-neutral-400 text-center italic">
                    No treatment advice is currently stored for this classification query.
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t flex justify-end">
                <button
                  onClick={() => setSelectedHistoryItem(null)}
                  className="px-4 py-2 bg-neutral-800 hover:bg-neutral-900 text-white rounded-lg text-xs font-semibold cursor-pointer border-0 transition"
                >
                  Close Report
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}