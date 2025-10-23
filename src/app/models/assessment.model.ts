export interface Assessment {
  id: string;
  title: string;
  description: string;
  duration: number; // in minutes
  questions: Question[];
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  totalQuestions: number;
  passingScore: number;
}

export interface Question {
  id: string;
  type: 'multiple-choice' | 'true-false' | 'text';
  question: string;
  options?: string[];
  correctAnswer: string | number;
  explanation?: string;
  points: number;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  answers: UserAnswer[];
  score?: number;
  status: 'in-progress' | 'completed' | 'abandoned';
}

export interface UserAnswer {
  questionId: string;
  answer: string | number;
  isCorrect?: boolean;
  timeSpent?: number; // in seconds
}

export interface AssessmentResult {
  assessmentAttempt: AssessmentAttempt;
  assessment: Assessment;
  totalScore: number;
  percentage: number;
  passed: boolean;
  correctAnswers: number;
  incorrectAnswers: number;
  timeSpent: number; // in minutes
}