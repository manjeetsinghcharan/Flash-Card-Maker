import express, { Request, Response } from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limits for handling base64 images and PDFs
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy initializer for the GoogleGenAI client to avoid crash if API key is not yet set
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not defined. Please add it via the Secrets panel in AI Studio.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// In-memory persistent-style store for subjects and their generated flashcards
interface Subject {
  id: string;
  name: string;
  createdAt: string;
  flashcards: any[];
}

let subjects: Subject[] = [
  {
    id: "sub-1",
    name: "DBMS (Database Systems)",
    createdAt: new Date().toISOString(),
    flashcards: [
      {
        front: "What is a DBMS?",
        back: "A Database Management System (DBMS) is software used to store, retrieve, define, and manage structured databases securely."
      },
      {
        front: "Explain the ACID properties.",
        back: "ACID stands for Atomicity, Consistency, Isolation, and Durability. They guarantee reliable database transaction processing."
      },
      {
        front: "What is a Primary Key?",
        back: "A unique identifier for each record in a database table. It cannot contain null values and must be completely unique."
      },
      {
        front: "What is database normalization?",
        back: "The process of organizing data in a database to reduce redundancy and improve data integrity, typically involving splitting tables."
      }
    ]
  },
  {
    id: "sub-2",
    name: "Operating Systems",
    createdAt: new Date().toISOString(),
    flashcards: [
      {
        front: "What is Virtual Memory?",
        back: "A memory management technique where secondary storage can be used as if it were part of the main memory."
      },
      {
        front: "What is a Deadlock?",
        back: "A situation where two or more processes are blocked forever, each waiting for a resource held by the other."
      },
      {
        front: "Explain Context Switching.",
        back: "The process of storing the state of a CPU process so that it can be restored and execution resumed later, enabling multitasking."
      }
    ]
  }
];

// Subjects API
app.get("/api/subjects", (req: Request, res: Response) => {
  return res.json(subjects);
});

app.post("/api/subjects", (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Subject name is required." });
  }

  const newSubject: Subject = {
    id: `sub-${Date.now()}`,
    name: name.trim(),
    createdAt: new Date().toISOString(),
    flashcards: []
  };

  subjects.push(newSubject);
  return res.status(201).json(newSubject);
});

app.post("/api/subjects/:id/flashcards", (req: Request, res: Response) => {
  const { id } = req.params;
  const { flashcards: newCards } = req.body;

  if (!Array.isArray(newCards)) {
    return res.status(400).json({ error: "Flashcards must be an array." });
  }

  const subject = subjects.find(s => s.id === id);
  if (!subject) {
    return res.status(404).json({ error: "Subject not found." });
  }

  subject.flashcards = [...subject.flashcards, ...newCards];
  return res.json(subject);
});

app.delete("/api/subjects/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const originalLength = subjects.length;
  subjects = subjects.filter(s => s.id !== id);
  
  if (subjects.length === originalLength) {
    return res.status(404).json({ error: "Subject not found." });
  }

  return res.json({ success: true, message: "Subject deleted successfully." });
});

// Reusable response schema configuration for Gemini structured output
const flashcardResponseSchema = {
  type: Type.ARRAY,
  description: "An array of 8 to 10 educational study flashcards generated from the user's input.",
  items: {
    type: Type.OBJECT,
    properties: {
      front: {
        type: Type.STRING,
        description: "A clear, focused, and simple question or concept prompt for the front of the card."
      },
      back: {
        type: Type.STRING,
        description: "A short, precise answer or definition for the back of the card, strictly 2 to 3 lines long."
      }
    },
    required: ["front", "back"]
  }
};

const SYSTEM_INSTRUCTION = 
  "You are an expert college professor and helpful study aid. " +
  "Your task is to generate high-quality study flashcards based on the provided topic, text, image, or PDF notes. " +
  "Strictly follow these rules:\n" +
  "1. Create exactly 8 to 10 flashcards.\n" +
  "2. Keep questions on the front simple, direct, and focused on one core concept.\n" +
  "3. Keep answers on the back highly informative, clear, and restricted to 2-3 short sentences or bullet lines.\n" +
  "4. Focus only on critical academic or factual concepts useful for exam revision.\n" +
  "5. Output must strictly match the requested JSON array schema containing object items with 'front' and 'back' fields.";

// Helper function to call the Gemini API
async function generateFlashcardsWithGemini(contents: any[] | string): Promise<any> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: flashcardResponseSchema,
      temperature: 0.7,
    }
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response. Please try again with different inputs.");
  }

  try {
    const parsed = JSON.parse(response.text.trim());
    if (!Array.isArray(parsed)) {
      throw new Error("Invalid output format: Expected a JSON array.");
    }
    return parsed;
  } catch (err: any) {
    console.error("Failed to parse Gemini output:", response.text, err);
    throw new Error("The model did not return a valid JSON array. Please retry.");
  }
}

// 1. POST /generate/topic
app.post("/generate/topic", async (req: Request, res: Response) => {
  try {
    const { topic } = req.body;
    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return res.status(400).json({ error: "Topic name is required and cannot be empty." });
    }

    const prompt = `Generate a set of study flashcards for the following topic: "${topic.trim()}".`;
    const flashcards = await generateFlashcardsWithGemini(prompt);
    return res.json({ flashcards });
  } catch (error: any) {
    console.error("Error generating topic flashcards:", error);
    return res.status(500).json({ error: error.message || "An error occurred during generation." });
  }
});

// 2. POST /generate/text
app.post("/generate/text", async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Pasted text or notes content is required." });
    }

    const prompt = `Generate a set of study flashcards from these pasted study notes or text:\n\n${text.trim()}`;
    const flashcards = await generateFlashcardsWithGemini(prompt);
    return res.json({ flashcards });
  } catch (error: any) {
    console.error("Error generating text flashcards:", error);
    return res.status(500).json({ error: error.message || "An error occurred during generation." });
  }
});

// 3. POST /generate/image
app.post("/generate/image", async (req: Request, res: Response) => {
  try {
    const { image, mimeType } = req.body;
    if (!image || typeof image !== "string") {
      return res.status(400).json({ error: "Image data is required in Base64 format." });
    }
    if (!mimeType || typeof mimeType !== "string") {
      return res.status(400).json({ error: "Image MIME type is required." });
    }

    const imagePart = {
      inlineData: {
        data: image,
        mimeType: mimeType
      }
    };

    const textPart = {
      text: "Analyze the handwritten or printed notes in this image. Extract the important key terms, principles, and explanations, then generate a set of study flashcards."
    };

    const flashcards = await generateFlashcardsWithGemini([textPart, imagePart]);
    return res.json({ flashcards });
  } catch (error: any) {
    console.error("Error generating image flashcards:", error);
    return res.status(500).json({ error: error.message || "An error occurred during generation." });
  }
});

// 4. POST /generate/pdf
app.post("/generate/pdf", async (req: Request, res: Response) => {
  try {
    const { pdf } = req.body; // PDF as a base64 encoded string
    if (!pdf || typeof pdf !== "string") {
      return res.status(400).json({ error: "PDF data is required in Base64 format." });
    }

    const pdfPart = {
      inlineData: {
        data: pdf,
        mimeType: "application/pdf"
      }
    };

    const textPart = {
      text: "Analyze the content of this PDF document. Extract key definitions, procedures, theories, and details, and generate a set of study flashcards."
    };

    const flashcards = await generateFlashcardsWithGemini([textPart, pdfPart]);
    return res.json({ flashcards });
  } catch (error: any) {
    console.error("Error generating PDF flashcards:", error);
    return res.status(500).json({ error: error.message || "An error occurred during generation." });
  }
});

// Mount Vite middleware for development or serve compiled static files for production
async function setupViteOrStatic() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Flashcard Maker full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

setupViteOrStatic();
