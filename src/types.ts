export interface PredictionData {
  id: string;
  image_url: string;
  predicted_class: string; 
  confidence_score: number; 
  recommendation: string;
  timestamp: string;
}

export interface PredictionHistoryItem {
  id: string;
  fileName: string;
  predictedClass: string; 
  confidence: number;     
  status: "success" | "pending" | "error";
  date: string;
  recommendation?: string;
  imageUrl?: string;
}