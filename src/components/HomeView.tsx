import React, { useState } from "react";
import { BookOpen, Sparkles, Plus, Trash2, ArrowRight, Play, BookOpenCheck, FolderPlus } from "lucide-react";
import { Subject } from "../types";

interface HomeViewProps {
  subjects: Subject[];
  onStartGenerator: () => void;
  onSelectSubject: (subject: Subject) => void;
  onCreateSubject: (name: string) => void;
  onDeleteSubject: (id: string) => void;
}

export default function HomeView({
  subjects,
  onStartGenerator,
  onSelectSubject,
  onCreateSubject,
  onDeleteSubject
}: HomeViewProps) {
  const [newSubjectName, setNewSubjectName] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubjectName.trim()) {
      onCreateSubject(newSubjectName.trim());
      setNewSubjectName("");
      setShowAddForm(false);
    }
  };

  return (
    <div id="home-view-container" className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-12 animate-fade-in">
      
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          Multimodal AI Flashcard Engine
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">
          Syllabus <span className="text-indigo-600">Flashcard Maker</span>
        </h1>
        <p className="text-sm sm:text-base text-gray-500">
          Transform topics, pasted study notes, handwriting images, or textbook PDFs into interactive flippable revision cards. Your progress is saved under distinct subject panels below.
        </p>
      </div>

      {/* Main Call to Action Box */}
      <div className="bg-gradient-to-r from-indigo-500 to-violet-600 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <h2 className="text-xl sm:text-2xl font-bold">Ready to generate new flashcards?</h2>
          <p className="text-xs sm:text-sm text-indigo-100 max-w-lg">
            Input notes or upload handouts, and Gemini AI will construct a deck of 8-10 revision cards. You can save them directly into any subject folder.
          </p>
        </div>
        <button
          onClick={onStartGenerator}
          className="group inline-flex items-center gap-2 bg-white hover:bg-indigo-50 text-indigo-600 font-bold px-6 py-3.5 rounded-xl shadow-xs hover:shadow-md transition-all shrink-0 cursor-pointer text-sm"
        >
          <Sparkles className="w-4 h-4" />
          AI Flashcard Generator
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Subjects panel header */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              Your Subject Panels
            </h2>
            <p className="text-xs text-gray-400">Click a subject folder below to start active recall revision.</p>
          </div>

          <div className="flex items-center gap-2">
            {!showAddForm ? (
              <button
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 hover:text-indigo-600 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 text-indigo-600" />
                New Folder
              </button>
            ) : (
              <form onSubmit={handleSubmit} className="flex items-center gap-2 animate-fade-in">
                <input
                  type="text"
                  placeholder="Subject Name..."
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-500/30 text-gray-700"
                  required
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <XIcon />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Subjects List Grid */}
        {subjects.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-200 rounded-3xl p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto">
              <FolderPlus className="w-6 h-6" />
            </div>
            <p className="font-semibold text-gray-700 text-sm">No Subject Folders Found</p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Create a blank subject folder above or run the AI Flashcard Generator to save cards under a new name.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((sub) => {
              const cardCount = sub.flashcards?.length || 0;
              return (
                <div
                  key={sub.id}
                  className="bg-white border border-gray-100 hover:border-indigo-100 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-150 flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    {/* Header line */}
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50/50 px-2 py-0.5 rounded-md">
                        {cardCount} {cardCount === 1 ? "Card" : "Cards"}
                      </span>
                    </div>

                    {/* Title */}
                    <div>
                      <h3 className="font-bold text-gray-800 text-base group-hover:text-indigo-600 transition-colors line-clamp-1">
                        {sub.name}
                      </h3>
                      <p className="text-[10px] text-gray-400">
                        Created {new Date(sub.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="flex items-center justify-between gap-3 pt-5 border-t border-gray-50 mt-5">
                    {cardCount > 0 ? (
                      <button
                        onClick={() => onSelectSubject(sub)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Start Revision
                      </button>
                    ) : (
                      <button
                        onClick={() => onStartGenerator()}
                        className="inline-flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-indigo-600 cursor-pointer"
                      >
                        + Generate Cards
                      </button>
                    )}

                    <button
                      onClick={() => onDeleteSubject(sub.id)}
                      className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Subject"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

function XIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
