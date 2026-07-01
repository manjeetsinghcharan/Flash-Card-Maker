import React, { useState, useRef, useEffect } from "react";
import { BookOpen, FileText, Image as ImageIcon, FileUp, Sparkles, ArrowLeft, RefreshCw, X, FolderKanban } from "lucide-react";
import { InputMode, Subject } from "../types";

interface GeneratorFormProps {
  subjects: Subject[];
  onGenerateTopic: (topic: string, subjectName: string) => void;
  onGenerateText: (text: string, subjectName: string) => void;
  onGenerateImage: (base64: string, mimeType: string, subjectName: string) => void;
  onGeneratePdf: (base64: string, subjectName: string) => void;
  onBack: () => void;
  isLoading: boolean;
  error: string | null;
}

export default function GeneratorForm({
  subjects,
  onGenerateTopic,
  onGenerateText,
  onGenerateImage,
  onGeneratePdf,
  onBack,
  isLoading,
  error
}: GeneratorFormProps) {
  const [activeMode, setActiveMode] = useState<InputMode>('topic');
  
  // State for different modes
  const [topicInput, setTopicInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [fileDetails, setFileDetails] = useState<{ name: string; size: string; previewUrl?: string } | null>(null);
  const [imageBase64, setImageBase64] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('');
  const [pdfBase64, setPdfBase64] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  // Subject assignment selection state
  const [selectedSubjectOption, setSelectedSubjectOption] = useState<string>('new');
  const [customSubjectName, setCustomSubjectName] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Suggestions for rapid student testing
  const TOPIC_SUGGESTIONS = [
    "Computer Networks",
    "Java OOPs Concepts",
    "DBMS (Database Systems)",
    "Operating Systems",
    "Organic Chemistry"
  ];

  // Sync custom subject name based on current inputs to make it easy for the student
  useEffect(() => {
    if (selectedSubjectOption === 'new') {
      if (activeMode === 'topic' && topicInput) {
        setCustomSubjectName(topicInput);
      } else if (activeMode === 'text') {
        setCustomSubjectName('My Text Notes');
      } else if (activeMode === 'image' && fileDetails) {
        setCustomSubjectName('Image Notes');
      } else if (activeMode === 'pdf' && fileDetails) {
        // Strip .pdf extension if present
        const cleanName = fileDetails.name.replace(/\.[^/.]+$/, "");
        setCustomSubjectName(cleanName);
      } else {
        setCustomSubjectName('');
      }
    }
  }, [activeMode, topicInput, fileDetails, selectedSubjectOption]);

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const handleFileChange = (file: File) => {
    if (activeMode === 'image') {
      if (!file.type.startsWith('image/')) {
        alert("Please upload a valid image file (.png, .jpg, .jpeg)");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64Data = (reader.result as string).split(',')[1];
        setImageBase64(base64Data);
        setImageMimeType(file.type);
        setFileDetails({
          name: file.name,
          size: formatBytes(file.size),
          previewUrl: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    } else if (activeMode === 'pdf') {
      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
        alert("Please upload a valid PDF document (.pdf)");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64Data = (reader.result as string).split(',')[1];
        setPdfBase64(base64Data);
        setFileDetails({
          name: file.name,
          size: formatBytes(file.size)
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileChange(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileChange(files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearFile = () => {
    setFileDetails(null);
    setImageBase64('');
    setImageMimeType('');
    setPdfBase64('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getTargetSubjectName = (): string => {
    if (selectedSubjectOption === 'new') {
      return customSubjectName.trim() || 'General Study notes';
    }
    return selectedSubjectOption;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSubjectName = getTargetSubjectName();
    
    if (activeMode === 'topic') {
      onGenerateTopic(topicInput, finalSubjectName);
    } else if (activeMode === 'text') {
      onGenerateText(textInput, finalSubjectName);
    } else if (activeMode === 'image') {
      onGenerateImage(imageBase64, imageMimeType, finalSubjectName);
    } else if (activeMode === 'pdf') {
      onGeneratePdf(pdfBase64, finalSubjectName);
    }
  };

  const handleModeChange = (mode: InputMode) => {
    setActiveMode(mode);
    clearFile();
    setTopicInput('');
    setTextInput('');
  };

  return (
    <div id="generator-form-container" className="w-full max-w-2xl mx-auto bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm">
      {/* Header Row */}
      <div id="form-header" className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors cursor-pointer animate-fade-in"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Subjects
        </button>
        <span className="text-xs font-mono text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full font-semibold">
          AI Generator Mode
        </span>
      </div>

      <h2 id="generator-title" className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
        <Sparkles className="w-6 h-6 text-indigo-600 animate-pulse" />
        Configure Study Materials
      </h2>
      <p className="text-sm text-gray-500 mb-6">
        Select your input format. Gemini AI will automatically read your material and extract the core concepts.
      </p>

      {/* Tabs / Input Mode Selector */}
      <div id="input-tabs" className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-8 bg-gray-50 p-1.5 rounded-2xl border border-gray-100">
        <button
          type="button"
          onClick={() => handleModeChange('topic')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            activeMode === 'topic'
              ? 'bg-white text-indigo-600 shadow-sm border border-gray-100 font-bold'
              : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Topic Name
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('text')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            activeMode === 'text'
              ? 'bg-white text-indigo-600 shadow-sm border border-gray-100 font-bold'
              : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'
          }`}
        >
          <FileText className="w-4 h-4" />
          Paste Notes
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('image')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            activeMode === 'image'
              ? 'bg-white text-indigo-600 shadow-sm border border-gray-100 font-bold'
              : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          Image Upload
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('pdf')}
          className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            activeMode === 'pdf'
              ? 'bg-white text-indigo-600 shadow-sm border border-gray-100 font-bold'
              : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'
          }`}
        >
          <FileUp className="w-4 h-4" />
          Study PDF
        </button>
      </div>

      {/* Form Submission */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-xl text-sm animate-fade-in">
            <p className="font-semibold mb-0.5">Generation Failed</p>
            <p className="text-xs opacity-90">{error}</p>
          </div>
        )}

        {/* 1. TOPIC MODE */}
        {activeMode === 'topic' && (
          <div className="space-y-4 animate-fade-in">
            <div className="space-y-1">
              <label htmlFor="topic-input-field" className="block text-sm font-semibold text-gray-700">
                Syllabus Topic or Subject
              </label>
              <input
                id="topic-input-field"
                type="text"
                placeholder="e.g. Operating Systems, DBMS, Organic Chemistry"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all text-gray-800 font-medium"
                required
              />
            </div>

            {/* Quick prefill tags */}
            <div className="pt-2">
              <span className="block text-xs text-gray-400 font-medium mb-2">Or select a popular student topic:</span>
              <div className="flex flex-wrap gap-2">
                {TOPIC_SUGGESTIONS.map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setTopicInput(sug)}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-indigo-400 bg-white text-xs font-medium text-gray-600 hover:text-indigo-600 transition-all cursor-pointer"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. TEXT NOTES MODE */}
        {activeMode === 'text' && (
          <div className="space-y-2 animate-fade-in">
            <label htmlFor="text-notes-area" className="block text-sm font-semibold text-gray-700">
              Pasted Lectures, Slides or Textbook Notes
            </label>
            <textarea
              id="text-notes-area"
              placeholder="Paste your study notes, definitions, or textbook paragraphs here..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              disabled={isLoading}
              rows={6}
              maxLength={15000}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all text-gray-800"
              required
            />
            <div className="flex justify-between items-center text-xs text-gray-400">
              <span>Supports up to 15,000 characters</span>
              <span>{textInput.length} characters</span>
            </div>
          </div>
        )}

        {/* 3. IMAGE UPLOAD MODE & 4. PDF UPLOAD MODE */}
        {(activeMode === 'image' || activeMode === 'pdf') && (
          <div className="space-y-4 animate-fade-in">
            <label className="block text-sm font-semibold text-gray-700">
              {activeMode === 'image' ? 'Upload Image of Notes' : 'Upload Study Document (PDF)'}
            </label>

            {!fileDetails ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/40'
                    : 'border-gray-200 hover:border-indigo-400 bg-gray-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={activeMode === 'image' ? "image/*" : ".pdf"}
                  onChange={onFileInputChange}
                  className="hidden"
                />
                
                <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  {activeMode === 'image' ? (
                    <ImageIcon className="w-6 h-6" />
                  ) : (
                    <FileUp className="w-6 h-6" />
                  )}
                </div>

                <p className="text-sm font-semibold text-gray-700 mb-1">
                  Drag and drop your {activeMode === 'image' ? 'image' : 'PDF'} here
                </p>
                <p className="text-xs text-gray-400 mb-3">
                  Or click to browse your computer
                </p>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-gray-100 text-[10px] font-semibold text-gray-400 font-mono">
                  {activeMode === 'image' ? 'PNG, JPG, JPEG' : 'PDF DOCUMENTS'}
                </span>
              </div>
            ) : (
              /* File Details & Preview */
              <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50/50 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {activeMode === 'image' && fileDetails.previewUrl ? (
                    <img
                      src={fileDetails.previewUrl}
                      alt="Notes preview"
                      className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                      PDF
                    </div>
                  )}

                  <div>
                    <p className="text-sm font-semibold text-gray-800 max-w-sm truncate">
                      {fileDetails.name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {fileDetails.size}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={clearFile}
                  className="p-1.5 rounded-full hover:bg-gray-200 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Remove file"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* SUBJECT HISTORY ASSIGNMENT SELECTOR */}
        <div className="pt-4 border-t border-gray-100 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
            <FolderKanban className="w-4 h-4 text-indigo-600" />
            <span>Select or Create Subject Folder</span>
          </div>
          <p className="text-xs text-gray-400">
            Choose where to save these generated flashcards so you can review them anytime from your dashboard.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-500">Destination Folder</label>
              <select
                value={selectedSubjectOption}
                onChange={(e) => setSelectedSubjectOption(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 text-xs font-semibold text-gray-700 cursor-pointer"
              >
                <option value="new">+ Create a New Subject Folder</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.name}>
                    📁 {sub.name} ({sub.flashcards.length} cards)
                  </option>
                ))}
              </select>
            </div>

            {selectedSubjectOption === 'new' && (
              <div className="space-y-1 animate-fade-in">
                <label className="block text-xs font-semibold text-gray-500">New Folder Name</label>
                <input
                  type="text"
                  placeholder="e.g. Inorganic Chemistry Part 2"
                  value={customSubjectName}
                  onChange={(e) => setCustomSubjectName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 text-xs font-semibold text-gray-700"
                  required
                />
              </div>
            )}
          </div>
        </div>

        {/* Submit Button & Loader */}
        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={
              isLoading ||
              (activeMode === 'topic' && !topicInput.trim()) ||
              (activeMode === 'text' && !textInput.trim()) ||
              (activeMode === 'image' && !imageBase64) ||
              (activeMode === 'pdf' && !pdfBase64) ||
              (selectedSubjectOption === 'new' && !customSubjectName.trim())
            }
            className="flex-1 inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-6 rounded-xl transition-all duration-150 text-sm shadow-xs hover:shadow-md cursor-pointer font-sans"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Gemini Generating Flashcards...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate and Save Flashcards
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
