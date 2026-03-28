export interface Question {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: 'optionA' | 'optionB' | 'optionC' | 'optionD';
  testName: string; // Left for compatibility, but generated manually now
  marks: number;
  subjectName: string;
}

/** A subject section defines a labeled range of questions */
export interface SubjectSection {
  subject: string;       // e.g., "Computer Science"
  fromQuestion: number;  // 1-based, inclusive
  toQuestion: number;    // 1-based, inclusive
}

export interface Test {
  name: string;
  questions: Question[];
  totalQuestions: number;
  durationInMinutes: number;
  subjectSections?: SubjectSection[]; // optional subject-wise breaks
}

export interface Attempt {
  id: string;
  testName: string;
  score: number;
  totalQuestions: number;
  totalMarks: number;
  marksObtained: number;
  correctAnswers: number;
  incorrectAnswers: number;
  timeTakenInSeconds: number;
  timestamp: number;
  answers: Record<string, string>; // questionId -> selectedOption
}

export interface Analytics {
  totalTestsTaken: number;
  averageScore: number;
  highestScore: number;
  recentAttempts: Attempt[];
}
