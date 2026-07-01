import React, { useState, useEffect } from "react";
import HomeView from "./components/HomeView";
import GeneratorForm from "./components/GeneratorForm";
import FlashcardViewer from "./components/FlashcardViewer";
import { Flashcard, Subject } from "./types";
import { GraduationCap, Sparkles, FolderLock } from "lucide-react";

export default function App() {
  const [activeView, setActiveView] = useState<'home' | 'generator' | 'viewer'>('home');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dynamic student study notes during Gemini API loading to make wait times educational
  const [loadingStep, setLoadingStep] = useState(0);
  const loadingMessages = [
    "Uploading your study material to the server...",
    "Initializing Gemini 3.5 Flash Model...",
    "Scanning notes for crucial syllabus definitions...",
    "Formulating focused questions for the front side...",
    "Drafting clear, 2-to-3 line answers for the back side...",
    "Structuring the payload to match college revision schemas...",
    "Finalizing details. Almost ready for your study session!"
  ];

  // Fetch subjects from the backend Express server on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await fetch("/api/subjects");
        if (response.ok) {
          const data = await response.json();
          setSubjects(data);
          localStorage.setItem("flashcard_subjects", JSON.stringify(data));
        } else {
          const local = localStorage.getItem("flashcard_subjects");
          if (local) setSubjects(JSON.parse(local));
        }
      } catch (err) {
        const local = localStorage.getItem("flashcard_subjects");
        if (local) setSubjects(JSON.parse(local));
      }
    };
    fetchSubjects();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % loadingMessages.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  // Helper: Create a blank subject
  const handleCreateSubject = async (name: string) => {
    try {
      const response = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name })
      });
      if (response.ok) {
        const newSub = await response.json();
        const updated = [...subjects, newSub];
        setSubjects(updated);
        localStorage.setItem("flashcard_subjects", JSON.stringify(updated));
      } else {
        const newSub: Subject = {
          id: `sub-${Date.now()}`,
          name,
          createdAt: new Date().toISOString(),
          flashcards: []
        };
        const updated = [...subjects, newSub];
        setSubjects(updated);
        localStorage.setItem("flashcard_subjects", JSON.stringify(updated));
      }
    } catch (err) {
      const newSub: Subject = {
        id: `sub-${Date.now()}`,
        name,
        createdAt: new Date().toISOString(),
        flashcards: []
      };
      const updated = [...subjects, newSub];
      setSubjects(updated);
      localStorage.setItem("flashcard_subjects", JSON.stringify(updated));
    }
  };

  // Helper: Delete subject
  const handleDeleteSubject = async (id: string) => {
    try {
      await fetch(`/api/subjects/${id}`, {
        method: "DELETE"
      });
    } catch (e) {
      // Fail silently, delete from state/local
    }
    const updated = subjects.filter(s => s.id !== id);
    setSubjects(updated);
    localStorage.setItem("flashcard_subjects", JSON.stringify(updated));
    if (selectedSubject?.id === id) {
      setSelectedSubject(null);
    }
  };

  // Helper: Append newly generated flashcards into a subject
  const handleAddCardsToSubject = async (subjectName: string, newCards: Flashcard[]): Promise<Subject> => {
    let targetSub = subjects.find(s => s.name.toLowerCase() === subjectName.toLowerCase());
    
    if (!targetSub) {
      try {
        const response = await fetch("/api/subjects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: subjectName })
        });
        if (response.ok) {
          targetSub = await response.json();
        }
      } catch (e) {
        // Fail-safe
      }

      if (!targetSub) {
        targetSub = {
          id: `sub-${Date.now()}`,
          name: subjectName,
          createdAt: new Date().toISOString(),
          flashcards: []
        };
      }
    }

    try {
      const response = await fetch(`/api/subjects/${targetSub.id}/flashcards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flashcards: newCards })
      });
      if (response.ok) {
        const updatedSub = await response.json();
        const updatedSubjects = subjects.map(s => s.id === updatedSub.id ? updatedSub : s);
        if (!subjects.some(s => s.id === updatedSub.id)) {
          updatedSubjects.push(updatedSub);
        }
        setSubjects(updatedSubjects);
        localStorage.setItem("flashcard_subjects", JSON.stringify(updatedSubjects));
        return updatedSub;
      }
    } catch (e) {
      // Fail-safe local update
    }

    targetSub.flashcards = [...targetSub.flashcards, ...newCards];
    const updatedSubjects = subjects.some(s => s.id === targetSub!.id)
      ? subjects.map(s => s.id === targetSub!.id ? targetSub! : s)
      : [...subjects, targetSub];
    setSubjects(updatedSubjects);
    localStorage.setItem("flashcard_subjects", JSON.stringify(updatedSubjects));
    return targetSub;
  };

  // API Call: Topic-based generation
  const handleGenerateTopic = async (topic: string, subjectName: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/generate/topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate topic flashcards from the server.");
      }

      const updatedSub = await handleAddCardsToSubject(subjectName, data.flashcards);
      setSelectedSubject(updatedSub);
      setActiveView('viewer');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  // API Call: Paste text notes generation
  const handleGenerateText = async (text: string, subjectName: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/generate/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate text flashcards from the server.");
      }

      const updatedSub = await handleAddCardsToSubject(subjectName, data.flashcards);
      setSelectedSubject(updatedSub);
      setActiveView('viewer');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  // API Call: Image analysis generation
  const handleGenerateImage = async (base64: string, mimeType: string, subjectName: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/generate/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mimeType }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate image flashcards from the server.");
      }

      const updatedSub = await handleAddCardsToSubject(subjectName, data.flashcards);
      setSelectedSubject(updatedSub);
      setActiveView('viewer');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  // API Call: PDF document analysis generation
  const handleGeneratePdf = async (base64: string, subjectName: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/generate/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf: base64 }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate PDF flashcards from the server.");
      }

      const updatedSub = await handleAddCardsToSubject(subjectName, data.flashcards);
      setSelectedSubject(updatedSub);
      setActiveView('viewer');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestart = () => {
    setError(null);
    setActiveView('generator');
  };

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col justify-between selection:bg-indigo-100 selection:text-indigo-800 font-sans">
      
      {/* Navigation Header */}
      <header id="app-nav-bar" className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-gray-100 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Logo Brand Block */}
          <div
            onClick={() => {
              setSelectedSubject(null);
              setActiveView('home');
            }}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105">
              <img 
                src="https://curiousteamlearning.com/static/icons/logo.svg" 
                alt="Curious Team Learning Logo" 
                className="w-10 h-10 object-contain" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <span className="block font-extrabold text-gray-900 tracking-tight text-base leading-none">
                Flashcard Maker
              </span>
              <span className="text-[10px] text-indigo-600 font-mono font-bold">
                SUBJECTS PORTAL
              </span>
            </div>
          </div>

          {/* Quick Toolbar */}
          <div className="flex items-center gap-3">
            {activeView !== 'home' && (
              <button
                onClick={() => {
                  setSelectedSubject(null);
                  setActiveView('home');
                }}
                className="px-4 py-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-xl transition-all cursor-pointer"
              >
                Go to Dashboard
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Main Container Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 flex flex-col justify-center">
        
        {/* VIEW 1: HOME (Dashboard) */}
        {activeView === 'home' && !isLoading && (
          <HomeView
            subjects={subjects}
            onStartGenerator={() => setActiveView('generator')}
            onSelectSubject={(sub) => {
              setSelectedSubject(sub);
              setActiveView('viewer');
            }}
            onCreateSubject={handleCreateSubject}
            onDeleteSubject={handleDeleteSubject}
          />
        )}

        {/* VIEW 2: FORM SELECTOR */}
        {activeView === 'generator' && !isLoading && (
          <GeneratorForm
            subjects={subjects}
            onGenerateTopic={handleGenerateTopic}
            onGenerateText={handleGenerateText}
            onGenerateImage={handleGenerateImage}
            onGeneratePdf={handleGeneratePdf}
            onBack={() => {
              setSelectedSubject(null);
              setActiveView('home');
            }}
            isLoading={isLoading}
            error={error}
          />
        )}

        {/* VIEW 3: ACTIVE VIEWER PLAYER */}
        {activeView === 'viewer' && !isLoading && selectedSubject && (
          <FlashcardViewer
            flashcards={selectedSubject.flashcards}
            onRestart={handleRestart}
          />
        )}

        {/* DYNAMIC LOADER SCREEN (Visible when generating via Gemini API) */}
        {isLoading && (
          <div id="loader-viewport" className="flex flex-col items-center justify-center py-20 max-w-md mx-auto space-y-6 text-center animate-fade-in">
            <div className="relative">
              {/* Spinning main circle */}
              <div className="w-20 h-20 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
              {/* Pulsing visual core */}
              <div className="absolute inset-0 m-auto w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800">Syllabus Analyzer</h3>
              {/* Transition messages */}
              <div className="h-10 flex items-center justify-center">
                <p className="text-xs text-indigo-600 font-mono font-semibold animate-pulse">
                  {loadingMessages[loadingStep]}
                </p>
              </div>
            </div>

            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl w-full">
              <p className="text-[10px] text-indigo-700 leading-relaxed font-semibold">
                <strong>💡 Viva Ready:</strong> Gemini AI reads textbook paragraphs, physical handwriting, and PDFs directly in real-time. It maps key terms into structured study questions for prompt active recall.
              </p>
            </div>
          </div>
        )}

      </main>

      {/* Simple Professional Footer */}
      <footer id="app-footer" className="bg-white border-t border-gray-100 py-6 text-center text-xs text-gray-400 font-medium">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 Flashcard Maker. Distributed under Apache 2.0 License.</p>
          <div className="flex gap-4">
            <span className="hover:text-indigo-600 transition-colors">Vite + React</span>
            <span>&bull;</span>
            <span className="hover:text-indigo-600 transition-colors">Express Fullstack</span>
            <span>&bull;</span>
            <span className="hover:text-indigo-600 transition-colors">Google Gemini API</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
