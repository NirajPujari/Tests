import { Test, Attempt, Analytics } from '../types';

const TESTS_KEY = 'itp_tests';
const ATTEMPTS_KEY = 'itp_attempts';

export const saveTests = (tests: Test[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TESTS_KEY, JSON.stringify(tests));
};

export const getTests = (): Test[] => {
  if (typeof window === 'undefined') return [];
  const tests = localStorage.getItem(TESTS_KEY);
  return tests ? JSON.parse(tests) : [];
};

export const saveAttempt = (attempt: Attempt) => {
  if (typeof window === 'undefined') return;
  const attempts = getAttempts();
  attempts.unshift(attempt);
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
};

export const getAttempts = (): Attempt[] => {
  if (typeof window === 'undefined') return [];
  const attempts = localStorage.getItem(ATTEMPTS_KEY);
  return attempts ? JSON.parse(attempts) : [];
};

export const getAnalytics = (): Analytics => {
  const attempts = getAttempts();
  const totalTestsTaken = attempts.length;
  const averageScore = totalTestsTaken > 0 
    ? attempts.reduce((acc, curr) => acc + curr.score, 0) / totalTestsTaken 
    : 0;
  const highestScore = totalTestsTaken > 0 
    ? Math.max(...attempts.map(a => a.score)) 
    : 0;
  
  return {
    totalTestsTaken,
    averageScore: Math.round(averageScore * 100) / 100,
    highestScore,
    recentAttempts: attempts.slice(0, 5)
  };
};

export const deleteTest = (testName: string) => {
  const tests = getTests().filter(t => t.name !== testName);
  saveTests(tests);
};

export const getTestByName = (testName: string): Test | undefined => {
  return getTests().find(t => t.name === testName);
};

export const getAttemptsByTest = (testName: string): Attempt[] => {
  return getAttempts().filter(a => a.testName === testName);
};
