import React, { useEffect, useState } from "react";
import { History as HistoryIcon, AlertCircle, Loader2, FileImage } from "lucide-react";

interface DatabaseHistoryItem {
  id: string;
  image_url: string;
  predicted_class: string;
  confidence_score: number;
  recommendation: string;
  timestamp: string;
}

export default function History() {
  const [historyData, setHistoryData] = useState<DatabaseHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fungsi untuk menarik data terbaru dari backend/Supabase
  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      setError(null);
      // Ganti URL dengan URL endpoint Hugging Face kamu
      const response = await fetch("https://xrafel-clove-leaf-backend.hf.space/history");
      
      if (!response.ok) {
        throw new Error("Gagal terhubung ke database.");
      }

      const result = await response.json();
      
      if (result.status === "success") {
        setHistoryData(result.data);
      } else {
        throw new Error(result.message || "Gagal mengambil data history.");
      }
    } catch (err: any) {
      console.error("Fetch history error:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // 1. Ambil data saat komponen pertama kali dimuat
    fetchHistory();

    // 2. Dengarkan sinyal (event) dari CloveAnalyzer.tsx
    // Jika prediksi berhasil, event ini dipanggil, lalu fungsi fetchHistory dijalankan lagi.
    window.addEventListener('refreshHistory', fetchHistory);
    
    // Cleanup event listener saat komponen dihancurkan
    return () => {
      window.removeEventListener('refreshHistory', fetchHistory);
    };
  }, []);

  // Styling helper untuk warna teks hasil
  const getTextColor = (predictedClass: string) => {
    const cls = predictedClass.toLowerCase();
    if (cls.includes("fosfor")) return "text-amber-600";
    if (cls.includes("nitrogen")) return "text-blue-600";
    if (cls.includes("kalium")) return "text-purple-600";
    if (cls.includes("sehat")) return "text-emerald-600";
    return "text-neutral-600";
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-neutral-200 h-full flex flex-col overflow-hidden">
      
      {/* Header */}
      <div className="p-4 border-b border-neutral-100 flex items-center gap-2 bg-neutral-50/50">
        <div className="p-1.5 rounded-lg bg-neutral-100 text-neutral-600">
          <HistoryIcon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-neutral-800">Riwayat Diagnosa</h3>
          <p className="text-[10px] text-neutral-400">Tersinkronisasi dengan Cloud Database</p>
        </div>
      </div>

      {/* Body / List */}
      <div className="p-4 overflow-y-auto flex-1 no-scrollbar space-y-3">
        
        {/* Loading State */}
        {isLoading && historyData.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-neutral-400">
            <Loader2 className="h-6 w-6 animate-spin mb-2" />
            <p className="text-xs">Memuat data...</p>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-2 text-red-600 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && historyData.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-neutral-400">
            <HistoryIcon className="h-8 w-8 mb-2 opacity-20" />
            <p className="text-xs">Belum ada riwayat prediksi.</p>
          </div>
        )}

        {/* Data List */}
        {!isLoading && historyData.length > 0 && (
          <div className="space-y-3">
            {historyData.map((item) => (
              <div 
                key={item.id} 
                className="flex items-center gap-3 p-3 rounded-lg border border-neutral-100 hover:bg-neutral-50 transition-colors"
              >
                {/* Thumbnail Gambar */}
                <div className="h-12 w-12 rounded bg-neutral-200 shrink-0 overflow-hidden border border-black/5">
                  {item.image_url ? (
                    <img 
                      src={item.image_url} 
                      alt="Clove leaf" 
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <FileImage className="h-4 w-4 text-neutral-400" />
                    </div>
                  )}
                </div>

                {/* Detail */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-0.5">
                    <p className={`text-xs font-bold truncate ${getTextColor(item.predicted_class)}`}>
                      {item.predicted_class}
                    </p>
                    <span className="text-[9px] font-mono font-medium text-neutral-500 bg-neutral-100 px-1.5 py-0.5 rounded">
                      {(item.confidence_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  
                  <p className="text-[10px] text-neutral-400 mb-1">
                    {new Date(item.timestamp).toLocaleString('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}