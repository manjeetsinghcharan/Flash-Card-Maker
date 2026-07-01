import React, { useState } from "react";
import { Flashcard, StudyStats } from "../types";
import { ChevronLeft, ChevronRight, RotateCw, RefreshCw, BookOpen, BarChart2, Star, ThumbsUp, GraduationCap } from "lucide-react";

interface FlashcardViewerProps {
  flashcards: Flashcard[];
  onRestart: () => void;
}

export default function FlashcardViewer({ flashcards, onRestart }: FlashcardViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Study session stats tracking
  const [stats, setStats] = useState<StudyStats>({
    totalFlipped: 0,
    markedEasy: 0,
    markedMedium: 0,
    markedHard: 0,
    cardsRated: {}
  });

  const [showStatsOverview, setShowStatsOverview] = useState(false);

  // Guard against empty cards
  if (!flashcards || flashcards.length === 0) {
    return (
      <div className="text-center p-8 bg-white border border-gray-100 rounded-3xl max-w-md mx-auto">
        <p className="text-gray-500 mb-4">No flashcards found. Let's try creating some!</p>
        <button
          onClick={onRestart}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];

  const handleCardClick = () => {
    setIsFlipped(!isFlipped);
    
    // Track total unique cards flipped in this session
    if (!stats.cardsRated[currentIndex]) {
      setStats(prev => ({
        ...prev,
        totalFlipped: prev.totalFlipped + 1,
        // Pre-mark empty rated
        cardsRated: { ...prev.cardsRated, [currentIndex]: 'medium' },
        markedMedium: prev.markedMedium + 1
      }));
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      // Wait for flip transition to finish before moving index
      setTimeout(() => {
        setCurrentIndex(currentIndex - 1);
      }, 150);
    }
  };

  const handleNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      // Wait for flip transition to finish before moving index
      setTimeout(() => {
        setCurrentIndex(currentIndex + 1);
      }, 150);
    } else {
      // Reached the end of the deck - prompt student review stats
      setShowStatsOverview(true);
    }
  };

  const handleRateDifficulty = (rating: 'easy' | 'medium' | 'hard', e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid flipping card when clicking rating button
    
    const previousRating = stats.cardsRated[currentIndex];
    
    // Calculate changes
    let easyDiff = rating === 'easy' ? 1 : 0;
    let medDiff = rating === 'medium' ? 1 : 0;
    let hardDiff = rating === 'hard' ? 1 : 0;

    if (previousRating) {
      if (previousRating === 'easy') easyDiff--;
      if (previousRating === 'medium') medDiff--;
      if (previousRating === 'hard') hardDiff--;
    }

    setStats(prev => ({
      ...prev,
      markedEasy: prev.markedEasy + easyDiff,
      markedMedium: prev.markedMedium + medDiff,
      markedHard: prev.markedHard + hardDiff,
      cardsRated: { ...prev.cardsRated, [currentIndex]: rating },
      totalFlipped: previousRating ? prev.totalFlipped : prev.totalFlipped + 1
    }));
  };

  const resetStats = () => {
    setStats({
      totalFlipped: 0,
      markedEasy: 0,
      markedMedium: 0,
      markedHard: 0,
      cardsRated: {}
    });
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowStatsOverview(false);
  };

  // Calculations for progress bar
  const progressPercent = ((currentIndex + 1) / flashcards.length) * 100;

  return (
    <div id="flashcard-viewer-root" className="w-full max-w-2xl mx-auto space-y-6">
      
      {/* 1. SESSION COMPLETION SCREEN (STATS OVERVIEW) */}
      {showStatsOverview ? (
        <div id="deck-stats-card" className="bg-white border border-gray-100 rounded-3xl p-8 shadow-sm text-center space-y-6 animate-fade-in">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
            <GraduationCap className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-gray-900">Deck Review Completed!</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Outstanding! You've gone through all {flashcards.length} flashcards. Here's a breakdown of your self-evaluated study confidence.
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
            <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100/50">
              <span className="block text-2xl font-extrabold text-emerald-600">
                {stats.markedEasy}
              </span>
              <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
                Easy Concept
              </span>
            </div>

            <div className="bg-amber-50/50 rounded-2xl p-4 border border-amber-100/50">
              <span className="block text-2xl font-extrabold text-amber-600">
                {stats.markedMedium}
              </span>
              <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">
                Need Practice
              </span>
            </div>

            <div className="bg-rose-50/50 rounded-2xl p-4 border border-rose-100/50">
              <span className="block text-2xl font-extrabold text-rose-600">
                {stats.markedHard}
              </span>
              <span className="text-[10px] uppercase font-bold text-rose-700 tracking-wider">
                Hard Concept
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-50 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={resetStats}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-gray-200 hover:border-gray-400 text-gray-700 font-semibold text-sm rounded-xl transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Re-study Deck
            </button>
            <button
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Generate New Deck
            </button>
          </div>
        </div>
      ) : (
        /* 2. MAIN ACTIVE STUDY PLAYER */
        <div id="deck-study-player" className="space-y-6">
          {/* Deck Header Metrics */}
          <div className="flex justify-between items-center bg-white px-5 py-4 border border-gray-100 rounded-2xl shadow-xs">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Study Session</p>
                <p className="text-sm font-extrabold text-gray-800">Reviewing Active Deck</p>
              </div>
            </div>

            <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full">
              Card {currentIndex + 1} of {flashcards.length}
            </span>
          </div>

          {/* Visual Progress Bar */}
          <div className="relative w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-indigo-600 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* 3D Flippable Card Frame */}
          <div
            id="flippable-card-viewport"
            onClick={handleCardClick}
            className="group card-flip-container w-full h-80 cursor-pointer focus:outline-hidden"
          >
            <div className={`relative card-flip-inner w-full h-full preserve-3d ${isFlipped ? 'card-flipped' : ''}`}>
              
              {/* FRONT OF THE CARD */}
              <div className="absolute inset-0 w-full h-full backface-hidden bg-white border border-gray-100 rounded-3xl p-8 sm:p-10 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                <div className="flex justify-between items-center text-xs text-gray-400 font-bold uppercase tracking-wider font-mono">
                  <span>Front (Question)</span>
                  <span className="text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-md">Click Card to Flip</span>
                </div>

                <div className="my-auto text-center">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 leading-snug">
                    {currentCard.front}
                  </h3>
                </div>

                {/* Micro-hint */}
                <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400 font-medium">
                  <RotateCw className="w-3.5 h-3.5 animate-spin-slow text-indigo-400" />
                  Flip to see answer
                </div>
              </div>

              {/* BACK OF THE CARD */}
              <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-indigo-50/50 border border-indigo-100/40 rounded-3xl p-8 sm:p-10 shadow-xs flex flex-col justify-between">
                <div className="flex justify-between items-center text-xs text-indigo-500 font-bold uppercase tracking-wider font-mono">
                  <span>Back (Answer)</span>
                  <span className="text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-md">Answer Key</span>
                </div>

                <div className="my-auto text-center space-y-4">
                  {/* Clean readable answer typography */}
                  <p className="text-base sm:text-lg text-gray-800 font-medium leading-relaxed max-w-lg mx-auto">
                    {currentCard.back}
                  </p>
                </div>

                {/* Rate Card Difficulty section */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">How well did you know this?</span>
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => handleRateDifficulty('easy', e)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        stats.cardsRated[currentIndex] === 'easy'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-emerald-600 border-emerald-100 hover:border-emerald-300'
                      }`}
                    >
                      😃 Easy
                    </button>
                    <button
                      onClick={(e) => handleRateDifficulty('medium', e)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        stats.cardsRated[currentIndex] === 'medium'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                          : 'bg-white text-amber-500 border-amber-100 hover:border-amber-300'
                      }`}
                    >
                      😐 Medium
                    </button>
                    <button
                      onClick={(e) => handleRateDifficulty('hard', e)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        stats.cardsRated[currentIndex] === 'hard'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-rose-600 border-rose-100 hover:border-rose-300'
                      }`}
                    >
                      😰 Hard
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Navigation Controls */}
          <div id="deck-nav-buttons" className="flex items-center justify-between gap-4">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 bg-white hover:bg-gray-50 border border-gray-200 disabled:bg-gray-100/50 disabled:text-gray-300 text-gray-700 font-semibold text-sm rounded-xl transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            {/* Manual flip button for keyboard accessibility/student presentation */}
            <button
              onClick={handleCardClick}
              className="px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-sm rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer"
              title="Flip Card"
            >
              <RotateCw className="w-4 h-4" />
              Flip
            </button>

            <button
              onClick={handleNext}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition-all shadow-xs cursor-pointer"
            >
              {currentIndex === flashcards.length - 1 ? "Finish Revision" : "Next"}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Prompt restart warning / options */}
          <div className="flex items-center justify-between text-xs pt-4 border-t border-gray-100">
            <button
              onClick={onRestart}
              className="text-gray-400 hover:text-indigo-600 font-medium cursor-pointer"
            >
              &larr; Create Another Deck
            </button>
            <button
              onClick={resetStats}
              className="text-gray-400 hover:text-indigo-600 font-medium cursor-pointer"
            >
              Reset Session
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
