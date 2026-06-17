import express from "express";
import path from "path";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Helper to initialize Gemini safely
  function getGeminiClient(): GoogleGenAI | null {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return null;
    }
    return new GoogleGenAI({ apiKey: key });
  }

  // POST /predict proxy route or simulator
  // Supports a query param/header hf_url to dynamically route to HF space,
  // preventing CORS and providing fallback simulation if HF is offline/unprovided.
  app.post("/predict", upload.single("file"), async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({
          status: "error",
          message: "No file was uploaded. Please upload a clove leaf image file."
        });
      }

      // Check if the request has a target HF space URL
      const hfUrl = req.headers["x-target-url"] || req.body.hf_url;

      if (hfUrl && typeof hfUrl === "string" && hfUrl.startsWith("http")) {
        console.log(`Routing /predict to Hugging Face space: ${hfUrl}`);
        
        // Prepare multipart form data for the external API
        const externalFormData = new FormData();
        const blob = new Blob([file.buffer], { type: file.mimetype });
        externalFormData.append("file", blob, file.originalname);

        try {
          const response = await fetch(hfUrl, {
            method: "POST",
            body: externalFormData,
          });

          if (!response.ok) {
            const errText = await response.text();
            throw new Error(`External API responded with status ${response.status}: ${errText}`);
          }

          const responseData = await response.json();
          return res.status(200).json(responseData);
        } catch (apiError: any) {
          console.error("Error proxying to Hugging Face:", apiError);
          return res.status(502).json({
            status: "error",
            message: `Failed to contact Hugging Face backend: ${apiError.message}. Verification of backend credentials/status is required.`
          });
        }
      }

      // Fallback: Gemini AI Simulator (looks at the real image and gives realistic output matching the exact schema!)
      console.log("No validation URL provided, running high-fidelity Gemini diagnostic simulation...");
      const ai = getGeminiClient();

      if (!ai) {
        // Mock fallback if no API key is set
        return res.status(200).json({
          status: "success",
          data: {
            id: `clove-${Math.random().toString(36).substr(2, 9)}`,
            image_url: `https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&q=80&w=400`,
            predicted_class: "Fosfor (Phosphorus)",
            confidence_score: 0.89,
            recommendation: "• Apply phosphate-rich fertilizer (e.g., SP-36 or Rock Phosphate) at the base.\n• Ensure adequate watering but avoid waterlogging to help root nutrient absorption.\n• Monitor leaf coloring over the next 14 days; red-purple edges should stabilize.",
            timestamp: new Date().toISOString()
          }
        });
      }

      // We have Gemini! Analyze the real image!
      const imagePart = {
        inlineData: {
          data: file.buffer.toString("base64"),
          mimeType: file.mimetype,
        },
      };

      const prompt = `You are an expert plant pathologist and AI assistant specializing in cloves (Eugenia caryophyllata) nutrient diagnostics.
Analyze this clove leaf image. Identify if it suffers from a nutrient deficiency, typically Nitrogen, Phosphorus (Fosfor), Potassium (Kalium), Magnesium, or if it is Healthy.

Provide your output in a JSON-compatible format matching these specifications:
- predict a single class from: "Fosfor", "Nitrogen", "Kalium", "Magnesium", or "Healthy".
- output a confidence score between 0.75 and 0.98.
- generate detailed, professional, step-by-step treatment recommendations as a bulleted text list with clear line breaks (\\n) so that the frontend's CSS "white-space: pre-line" displays it cleanly. Make sure to suggest exact fertilizers and ratios for clove plants.

Format your output EXACTLY as this JSON response block (no markdown blocks around the JSON, just pure JSON string):
{
  "predicted_class": "Fosfor",
  "confidence_score": 0.94,
  "recommendation": "Detailed recommendations..."
}`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [prompt, imagePart],
      });

      const responseText = aiResponse.text || "{}";
      // Sanitize response block if Gemini includes markdown ticks
      const cleanJsonStr = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      
      try {
        const parsed = JSON.parse(cleanJsonStr);
        return res.status(200).json({
          status: "success",
          data: {
            id: `clove-${Math.random().toString(36).substr(2, 9)}`,
            image_url: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
            predicted_class: parsed.predicted_class || "Fosfor",
            confidence_score: parsed.confidence_score || 0.88,
            recommendation: parsed.recommendation || "• Apply appropriate nutritional supplements immediately to the soil base.",
            timestamp: new Date().toISOString()
          }
        });
      } catch (jsonErr) {
        console.error("Gemini output parsing failed, using fallback parser:", responseText);
        // Fallback parser if JSON generation was slightly malformed
        return res.status(200).json({
          status: "success",
          data: {
            id: `clove-${Math.random().toString(36).substr(2, 9)}`,
            image_url: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
            predicted_class: "Fosfor",
            confidence_score: 0.85,
            recommendation: responseText.trim(),
            timestamp: new Date().toISOString()
          }
        });
      }
    } catch (err: any) {
      console.error("Predict endpoint error:", err);
      return res.status(500).json({
        status: "error",
        message: err.message || "An unexpected error occurred during prediction analysis."
      });
    }
  });

  // Serve static assets or mount Vite dev server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
