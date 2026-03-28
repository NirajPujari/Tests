'use client';

import { useState, useMemo } from 'react';
import { Test, Attempt, Question } from '@/types';
import { saveAttempt } from '@/lib/storage';
import Timer from './Timer';
import { ChevronLeft, ChevronRight, Send, RotateCcw, CheckCircle2, XCircle, Trophy } from 'lucide-react';
import Link from 'next/link';

interface TestRunnerProps {
  test: Test;
}

export default function TestRunner({ test }: TestRunnerProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [startTime] = useState(Date.now());
  const [endTime, setEndTime] = useState<number | null>(null);

  // Shuffle questions within their subject sections on mount
  const orderedQuestions = useMemo(() => {
    const shuffleArray = <T,>(array: T[]): T[] => {
      const arr = [...array];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };

    if (!test.subjectSections || test.subjectSections.length === 0) {
      return shuffleArray(test.questions);
    }

    const shuffled: Question[] = [];
    let lastIdx = 0;
    
    const sortedSections = [...test.subjectSections].sort((a, b) => a.fromQuestion - b.fromQuestion);
    
    for (const sec of sortedSections) {
      // Push any questions before this section block
      if (sec.fromQuestion - 1 > lastIdx) {
        shuffled.push(...test.questions.slice(lastIdx, sec.fromQuestion - 1));
      }
      const qs = test.questions.slice(sec.fromQuestion - 1, sec.toQuestion);
      shuffled.push(...shuffleArray(qs));
      lastIdx = sec.toQuestion;
    }
    
    if (lastIdx < test.questions.length) {
      shuffled.push(...test.questions.slice(lastIdx));
    }
    return shuffled;
  }, [test]);

  const currentQuestion = orderedQuestions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === orderedQuestions.length - 1;

  // Determine which subject section the current question belongs to
  const currentSection = test.subjectSections?.find(
    s => (currentQuestionIndex + 1) >= s.fromQuestion && (currentQuestionIndex + 1) <= s.toQuestion
  );

  const scoreData = useMemo(() => {
    if (!isSubmitted) return null;
    let correct = 0;
    let marksObtained = 0;
    let totalMarks = 0;
    orderedQuestions.forEach(q => {
      totalMarks += q.marks;
      if (answers[q.id] === q.correctAnswer) {
        correct++;
        marksObtained += q.marks;
      }
    });
    const score = totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 100) : 0;
    const timeTaken = Math.floor(((endTime || Date.now()) - startTime) / 1000);
    return { score, correct, incorrect: orderedQuestions.length - correct, timeTaken, marksObtained, totalMarks };
  }, [isSubmitted, answers, orderedQuestions, startTime, endTime]);

  const handleOptionSelect = (option: string) => {
    if (isSubmitted) return;
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: option }));
  };

  const handleSubmit = () => {
    if (isSubmitted) return;
    const finalEndTime = Date.now();
    setEndTime(finalEndTime);
    setIsSubmitted(true);

    const timeTaken = Math.floor((finalEndTime - startTime) / 1000);
    let correct = 0;
    let marksObtained = 0;
    let totalMarks = 0;
    
    orderedQuestions.forEach(q => {
      totalMarks += q.marks;
      if (answers[q.id] === q.correctAnswer) {
        correct++;
        marksObtained += q.marks;
      }
    });

    const attempt: Attempt = {
      id: `att-${Date.now()}`,
      testName: test.name,
      score: totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 100) : 0,
      totalQuestions: orderedQuestions.length,
      totalMarks,
      marksObtained,
      correctAnswers: correct,
      incorrectAnswers: orderedQuestions.length - correct,
      timeTakenInSeconds: timeTaken,
      timestamp: finalEndTime,
      answers: answers
    };

    saveAttempt(attempt);
  };

  const resetTest = () => {
    if (!confirm('Are you sure you want to reset the test? All progress will be lost.')) return;
    window.location.reload();
  };

  if (isSubmitted && scoreData) {
    return (
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-10 shadow-xl border border-gray-100 dark:border-gray-800 text-center space-y-6">
          <div className="mx-auto bg-green-100 dark:bg-green-900/30 w-20 h-20 rounded-full flex items-center justify-center">
            <Trophy className="h-10 w-10 text-green-600" />
          </div>
          
          <div>
            <h2 className="text-3xl font-extrabold dark:text-white">Test Completed!</h2>
            <p className="text-gray-500 mt-2">Well done on finishing the {test.name}.</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 dark:bg-gray-800 rounded-2xl">
              <p className="text-2xl font-black text-blue-600">{scoreData.score}%</p>
              <p className="text-[10px] uppercase font-bold text-gray-400">Score</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-gray-800 rounded-2xl">
              <p className="text-2xl font-black text-green-600">{scoreData.marksObtained} <span className="text-sm text-gray-400 font-bold">/ {scoreData.totalMarks}</span></p>
              <p className="text-[10px] uppercase font-bold text-gray-400">Marks</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-gray-800 rounded-2xl">
              <p className="text-2xl font-black text-gray-700 dark:text-gray-200">
                {Math.floor(scoreData.timeTaken / 60)}m {scoreData.timeTaken % 60}s
              </p>
              <p className="text-[10px] uppercase font-bold text-gray-400">Time</p>
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <Link 
              href="/" 
              className="block w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/20"
            >
              Back to Dashboard
            </Link>
            <button 
              onClick={() => window.location.reload()}
              className="block w-full py-4 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold rounded-2xl transition-all"
            >
              Retake Test
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2 px-2">
            <CheckCircle2 className="h-5 w-5 text-gray-400" />
            Answer Breakdown
          </h3>
          <div className="space-y-3">
            {orderedQuestions.map((q, idx) => {
              const userAnswer = answers[q.id];
              const isCorrect = userAnswer === q.correctAnswer;
              return (
                <div key={q.id} className="bg-white dark:bg-gray-800 p-5 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-start gap-4">
                  <div className={`mt-1 p-1 rounded-full ${isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white leading-tight">
                      <span className="text-gray-400 mr-2">Q{idx + 1}.</span> {q.question}
                    </h4>
                    <div className="mt-2 text-sm flex flex-col gap-1">
                      <p className="text-gray-500 text-xs">
                        Your answer: <span className={`font-bold ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>{userAnswer ? q[userAnswer as keyof Question] as string : 'None'}</span>
                      </p>
                      {!isCorrect && (
                        <p className="text-gray-500 text-xs">
                          Correct answer: <span className="font-bold text-green-600">{q[q.correctAnswer as keyof Question] as string}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
      <div className="flex-1 space-y-6 min-w-0 w-full">
      <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-3 px-5 rounded-2xl border border-gray-100 dark:border-gray-700 sticky top-20 z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="hidden sm:block">
            <h2 className="font-bold text-base dark:text-white line-clamp-1">{test.name}</h2>
            <p className="text-[11px] text-gray-500 font-medium">Question {currentQuestionIndex + 1} of {orderedQuestions.length}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Timer durationInMinutes={test.durationInMinutes} onTimeUp={handleSubmit} />
          <button 
            onClick={resetTest}
            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
            title="Reset Test"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="w-full bg-gray-200 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
        <div 
          className="bg-blue-600 h-full transition-all duration-500" 
          style={{ width: `${((currentQuestionIndex + 1) / orderedQuestions.length) * 100}%` }}
        />
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-6 flex flex-col">
        <div className="space-y-3 grow">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest">
              Question {currentQuestionIndex + 1}
            </span>
            {currentSection && (
              <span className="bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 px-2.5 py-0.5 rounded-md text-[10px] font-bold">
                {currentSection.subject}
              </span>
            )}
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white leading-snug">
            {currentQuestion.question}
          </h3>

          <div className="grid grid-cols-1 gap-3 pt-4">
            {(['optionA', 'optionB', 'optionC', 'optionD'] as const).map((opt) => (
              <button
                key={opt}
                onClick={() => handleOptionSelect(opt)}
                className={`p-4 text-left rounded-xl border-2 transition-all flex items-center justify-between group ${
                  answers[currentQuestion.id] === opt
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 shadow-sm'
                    : 'border-gray-100 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-600 text-gray-700 dark:text-gray-300'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className={`w-7 h-7 flex items-center justify-center rounded-lg font-bold text-[11px] ${
                    answers[currentQuestion.id] === opt
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                  }`}>
                    {opt.replace('option', '')}
                  </span>
                  <span className="font-semibold text-base">{currentQuestion[opt] as string}</span>
                </div>
                {answers[currentQuestion.id] === opt && <CheckCircle2 className="h-5 w-5 text-blue-600" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-100 dark:border-gray-800">
          <button
            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 dark:hover:text-white rounded-lg disabled:opacity-0 transition-all"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>

          {isLastQuestion ? (
            <button
              onClick={handleSubmit}
              className="flex items-center gap-2 px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-black rounded-xl shadow-lg shadow-green-500/20 transition-all transform hover:scale-105 active:scale-95"
            >
              Submit Test <Send className="h-4 w-4 translate-x-0.5" />
            </button>
          ) : (
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.min(orderedQuestions.length - 1, prev + 1))}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
        </div>
      </div>
      
      {/* Right Panel: Question Navigator */}
      <div className="w-full lg:w-72 shrink-0">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5 sticky top-20 flex flex-col gap-4 max-h-[85vh] shadow-sm">
          <h3 className="font-bold text-base dark:text-white border-b border-gray-100 dark:border-gray-800 pb-3">
            Question Map
          </h3>
          
          <div className="flex justify-between items-center text-[10px] font-bold text-gray-500 dark:text-gray-400 px-1 uppercase tracking-wider">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-blue-600 rounded-full"></span> Answered
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 border-2 border-gray-300 dark:border-gray-600 rounded-full bg-transparent"></span> Unanswered
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 pb-2 custom-scrollbar content-start space-y-6">
            {(test.subjectSections && test.subjectSections.length > 0
              ? test.subjectSections
              : [{ subject: "All Questions", fromQuestion: 1, toQuestion: orderedQuestions.length }]
            ).map((sec, secIdx) => {
              const qs = orderedQuestions.slice(sec.fromQuestion - 1, sec.toQuestion);
              
              return (
                <div key={secIdx} className="space-y-3">
                  <h4 className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                    {sec.subject}
                  </h4>
                  <div className="grid grid-cols-5 gap-1.5">
                    {qs.map((q, localIdx) => {
                      const globalIdx = sec.fromQuestion - 1 + localIdx;
                      const isAnswered = !!answers[q.id];
                      const isCurrent = currentQuestionIndex === globalIdx;

                      let baseClass = "h-9 w-full rounded-lg font-bold flex flex-col items-center justify-center transition-all text-xs";
                      
                      if (isCurrent) {
                        baseClass += " bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-lg transform scale-110 z-10 animate-pulse";
                      } else if (isAnswered) {
                        baseClass += " bg-blue-600 text-white border border-transparent";
                      } else {
                        baseClass += " bg-gray-50 dark:bg-gray-800/50 text-gray-500 border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500";
                      }

                      return (
                        <button
                          key={q.id}
                          onClick={() => setCurrentQuestionIndex(globalIdx)}
                          className={baseClass}
                          title={`Go to Question ${globalIdx + 1}`}
                        >
                          {globalIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
