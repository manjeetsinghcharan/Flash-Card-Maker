export interface Flashcard {
  front: string;
  back: string;
}

export type InputMode = 'topic' | 'text' | 'image' | 'pdf';

export interface StudyStats {
  totalFlipped: number;
  markedEasy: number;
  markedMedium: number;
  markedHard: number;
  cardsRated: { [index: number]: 'easy' | 'medium' | 'hard' };
}

export interface Subject {
  id: string;
  name: string;
  createdAt: string;
  flashcards: Flashcard[];
}
