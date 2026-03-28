'use client';

import { useState, useMemo } from 'react';
import { getTests, getAttemptsByTest } from '@/lib/storage';
import { Test, Attempt, SubjectSection } from '@/types';
import { ArrowLeft, TrendingUp, TrendingDown, Minus, Target, Award, BarChart2, ChevronDown, AlertCircle, CheckCircle2, Lightbulb, BookOpen, XCircle, Download } from 'lucide-react';
import Link from 'next/link';

// ---------- Helper types ----------
interface SubjectStat {
  section: SubjectSection;
  totalMarks: number;
  marksInLatest: number;
  avgMarks: number; // across all attempts
  trend: 'up' | 'down' | 'stable';
  scorePercent: number;
}

function calcSubjectStats(test: Test, attempts: Attempt[]): SubjectStat[] {
  if (!test.subjectSections || attempts.length === 0) return [];

  return test.subjectSections.map(section => {
    // questions that belong to this section (0-indexed inside test.questions)
    const sectionQs = test.questions.slice(section.fromQuestion - 1, section.toQuestion);
    
    // total marks available in this section
    const totalMarks = sectionQs.reduce((sum, q) => sum + q.marks, 0);

    // per-attempt marks obtained for this section
    const marksPerAttempt = attempts.map(attempt => {
      let marks = 0;
      sectionQs.forEach(q => {
        if (attempt.answers[q.id] === q.correctAnswer) marks += q.marks;
      });
      return marks;
    });

    const latestMarks = marksPerAttempt[0] ?? 0;
    const avgMarks = marksPerAttempt.reduce((a, b) => a + b, 0) / marksPerAttempt.length;
    const scorePercent = totalMarks > 0 ? Math.round((latestMarks / totalMarks) * 100) : 0;

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (marksPerAttempt.length >= 2) {
      const prev = marksPerAttempt[1];
      if (latestMarks > prev) trend = 'up';
      else if (latestMarks < prev) trend = 'down';
    }

    return { section, totalMarks, marksInLatest: latestMarks, avgMarks, trend, scorePercent };
  });
}

function getImprovementTips(subjectStats: SubjectStat[], overallScore: number): string[] {
  const tips: string[] = [];

  const weakSections = subjectStats.filter(s => s.scorePercent < 50);
  const strongSections = subjectStats.filter(s => s.scorePercent >= 80);
  const declining = subjectStats.filter(s => s.trend === 'down');

  if (weakSections.length > 0) {
    weakSections.forEach(s => {
      tips.push(`Focus on **${s.section.subject}** — you scored ${s.scorePercent}% (${s.marksInLatest}/${s.totalMarks} marks). Review the core concepts for this section.`);
    });
  }

  if (declining.length > 0) {
    declining.forEach(s => {
      tips.push(`Your score in **${s.section.subject}** is trending downward. Consider spending extra revision time here.`);
    });
  }

  if (strongSections.length > 0 && weakSections.length > 0) {
    tips.push(`You're strong in ${strongSections.map(s => `**${s.section.subject}**`).join(', ')}. Maintain this by spending short revision sessions.`);
  }

  if (overallScore < 40) {
    tips.push('Your overall score is below 40%. Consider retaking the test after a full review of all topics.');
  } else if (overallScore < 70) {
    tips.push('You\'re in the middle range. Aim to push weak sections above 60% to lift your overall score.');
  } else if (overallScore >= 90) {
    tips.push('Excellent performance! Challenge yourself by increasing the test duration or attempting harder tests.');
  }

  if (tips.length === 0) {
    tips.push('Good performance across all subjects! Keep up regular practice to maintain your scores.');
  }

  return tips;
}

// ---------- Sub-components ----------
function ScoreBadge({ score }: { score: number }) {
  const color = score >= 80 ? 'text-green-600' : score >= 50 ? 'text-yellow-600' : 'text-red-600';
  const bg = score >= 80 ? 'bg-green-100 dark:bg-green-900/30' : score >= 50 ? 'bg-yellow-100 dark:bg-yellow-900/30' : 'bg-red-100 dark:bg-red-900/30';
  return (
    <span className={`inline-flex items-center font-black text-sm px-2 py-0.5 rounded-full ${color} ${bg}`}>
      {score}%
    </span>
  );
}

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'stable' }) {
  if (trend === 'up') return <TrendingUp className="h-4 w-4 text-green-500" />;
  if (trend === 'down') return <TrendingDown className="h-4 w-4 text-red-500" />;
  return <Minus className="h-4 w-4 text-gray-400" />;
}

function ScoreBar({ value, max = 100, color = 'bg-blue-500' }: { value: number; max?: number; color?: string }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden">
      <div className={`${color} h-full rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// Lightweight SVG score trend chart
function ScoreTrendChart({ attempts }: { attempts: Attempt[] }) {
  if (attempts.length < 2) return (
    <p className="text-center text-gray-400 text-sm py-6">Take at least 2 attempts to see a trend.</p>
  );

  const reversed = [...attempts].reverse(); // oldest first
  const W = 400, H = 140, PAD = 20;
  const innerW = W - PAD * 2;
  const innerH = H - PAD * 2;

  const points = reversed.map((a, i) => ({
    x: PAD + (i / (reversed.length - 1)) * innerW,
    y: PAD + innerH - (a.score / 100) * innerH,
    score: a.score,
    date: new Date(a.timestamp).toLocaleDateString(),
  }));

  const polyline = points.map(p => `${p.x},${p.y}`).join(' ');
  const areaPath = `M${points[0].x},${PAD + innerH} ${points.map(p => `L${p.x},${p.y}`).join(' ')} L${points[points.length - 1].x},${PAD + innerH} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {/* Grid lines */}
      {[0, 25, 50, 75, 100].map(pct => {
        const y = PAD + innerH - (pct / 100) * innerH;
        return (
          <g key={pct}>
            <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
            <text x={PAD - 4} y={y + 4} fontSize="9" textAnchor="end" fill="currentColor" fillOpacity="0.4">{pct}</text>
          </g>
        );
      })}
      {/* Area */}
      <path d={areaPath} fill="url(#chartGrad)" />
      {/* Line */}
      <polyline points={polyline} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Dots & labels */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#3b82f6" stroke="white" strokeWidth="2" />
          <text x={p.x} y={p.y - 10} fontSize="9" textAnchor="middle" fill="currentColor" fillOpacity="0.7">{p.score}%</text>
          {i === 0 || i === points.length - 1 || points.length <= 5 ? (
            <text x={p.x} y={H - 4} fontSize="8" textAnchor="middle" fill="currentColor" fillOpacity="0.5">{p.date}</text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}

// ---------- Main page ----------
export default function AnalyticsPage() {
  const [tests] = useState<Test[]>(() =>
    typeof window !== 'undefined' ? getTests() : []
  );
  const [selectedTestName, setSelectedTestName] = useState<string>(() => {
    const all = typeof window !== 'undefined' ? getTests() : [];
    return all.length > 0 ? all[0].name : '';
  });


  // Derive attempts directly — no setState needed
  const attempts = useMemo(
    () => (selectedTestName ? getAttemptsByTest(selectedTestName) : []),
    [selectedTestName]
  );

  const selectedTest = useMemo(() => tests.find(t => t.name === selectedTestName), [tests, selectedTestName]);

  const latestAttempt = attempts[0];
  const bestAttempt = attempts.length > 0 ? [...attempts].sort((a, b) => b.score - a.score)[0] : null;
  const avgScore = attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length) : 0;

  const subjectStats = useMemo(() =>
    selectedTest ? calcSubjectStats(selectedTest, attempts) : [],
    [selectedTest, attempts]
  );

  const handleDownloadCSV = () => {
    if (!selectedTest || !latestAttempt) return;
    
    const wrongQs = selectedTest.questions.filter(q => latestAttempt.answers[q.id] !== q.correctAnswer);
    if (wrongQs.length === 0) return;

    const headers = ['Question', 'Subject', 'Marks', 'Your Answer', 'Correct Answer'];
    const escapeStr = (str: unknown) => `"${String(str ?? '').replace(/"/g, '""')}"`;

    const rows = wrongQs.map(q => {
      const userAnswerKey = latestAttempt.answers[q.id];
      const userAnswerText = userAnswerKey ? q[userAnswerKey as keyof typeof q] : 'Not Answered';
      const correctAnswerText = q[q.correctAnswer as keyof typeof q];
      return [
        escapeStr(q.question),
        escapeStr(q.subjectName),
        q.marks,
        escapeStr(userAnswerText),
        escapeStr(correctAnswerText)
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${selectedTest.name.replace(/\s+/g, '_')}_wrong_answers.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const improvementTips = useMemo(() =>
    getImprovementTips(subjectStats, latestAttempt?.score ?? 0),
    [subjectStats, latestAttempt]
  );

  const subjectBarColors = [
    'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500',
    'bg-pink-500', 'bg-teal-500', 'bg-yellow-500', 'bg-red-500'
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {/* Header */}
      <header>
        <Link href="/" className="inline-flex items-center text-sm font-semibold text-blue-600 hover:text-blue-700 gap-1 mb-2">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-3">
          <BarChart2 className="h-8 w-8 text-blue-600" />
          Test Analytics
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Deep-dive into your test performance, subject-wise results, and improvement areas.
        </p>
      </header>

      {/* Test selector */}
      {tests.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-12 text-center space-y-4">
          <BookOpen className="h-12 w-12 text-gray-300 dark:text-gray-700 mx-auto" />
          <p className="text-gray-500 dark:text-gray-400">No tests available yet.</p>
          <Link href="/manage" className="text-blue-600 font-semibold hover:underline">Upload your first test</Link>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <label className="text-sm font-bold text-gray-600 dark:text-gray-400 whitespace-nowrap">Select Test</label>
            <div className="relative flex-1 max-w-xs">
              <select
                value={selectedTestName}
                onChange={e => setSelectedTestName(e.target.value)}
                className="w-full appearance-none bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl px-4 py-3 pr-10 text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {tests.map(t => (
                  <option key={t.name} value={t.name}>{t.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {attempts.length === 0 ? (
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-2xl p-8 flex items-center gap-4 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-6 w-6 shrink-0" />
              <div>
                <p className="font-bold">No attempts yet</p>
                <p className="text-sm mt-1">You haven&apos;t taken the &quot;{selectedTestName}&quot; test yet.{' '}
                  <Link href={`/test/${encodeURIComponent(selectedTestName)}`} className="font-bold underline">Take it now</Link>
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* ---- OVERVIEW STATS ---- */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Attempts', value: attempts.length, icon: Target, color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/30' },
                  { label: 'Latest Score', value: `${latestAttempt.score}%`, icon: Award, color: 'text-purple-600', bg: 'bg-purple-100 dark:bg-purple-900/30' },
                  { label: 'Best Score', value: `${bestAttempt!.score}%`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900/30' },
                  { label: 'Avg Score', value: `${avgScore}%`, icon: BarChart2, color: 'text-orange-600', bg: 'bg-orange-100 dark:bg-orange-900/30' },
                ].map(stat => (
                  <div key={stat.label} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 flex items-center gap-4">
                    <div className={`${stat.bg} p-2.5 rounded-xl shrink-0`}>
                      <stat.icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{stat.label}</p>
                      <p className="text-xl font-black dark:text-white">{stat.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* ---- SCORE TREND ---- */}
              <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-bold dark:text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-600" /> Score Trend
                  <span className="text-xs font-medium text-gray-400 ml-auto">{attempts.length} attempt{attempts.length > 1 ? 's' : ''}</span>
                </h2>
                <ScoreTrendChart attempts={attempts} />
              </section>

              {/* ---- SUBJECT BREAKDOWN ---- */}
              {subjectStats.length > 0 && (
                <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 space-y-5">
                  <h2 className="text-lg font-bold dark:text-white flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-purple-600" /> Subject-wise Performance
                    <span className="text-xs font-medium text-gray-400 ml-auto">Latest attempt</span>
                  </h2>

                  <div className="space-y-5">
                    {subjectStats.map((stat, idx) => (
                      <div key={stat.section.subject} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <TrendIcon trend={stat.trend} />
                            <span className="font-bold text-sm dark:text-white">{stat.section.subject}</span>
                            <span className="text-xs text-gray-400">
                              Q{stat.section.fromQuestion}–Q{stat.section.toQuestion}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {stat.marksInLatest}/{stat.totalMarks} marks
                            </span>
                            <ScoreBadge score={stat.scorePercent} />
                          </div>
                        </div>
                        <ScoreBar
                          value={stat.scorePercent}
                          color={subjectBarColors[idx % subjectBarColors.length]}
                        />
                        {stat.trend !== 'stable' && (
                          <p className={`text-[11px] ${stat.trend === 'up' ? 'text-green-600' : 'text-red-500'}`}>
                            {stat.trend === 'up' ? '↑ Improved from last attempt' : '↓ Declined from last attempt'} &bull; Avg: {stat.totalMarks > 0 ? Math.round((stat.avgMarks / stat.totalMarks) * 100) : 0}%
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Heatmap-style grid */}
                  <div className="pt-4 border-t border-gray-50 dark:border-gray-800">
                    <p className="text-[10px] uppercase font-bold tracking-widest text-gray-400 mb-3">Performance Map</p>
                    <div className="flex flex-wrap gap-1.5">
                      {subjectStats.map((stat) => {
                        const pct = stat.scorePercent;
                        const bg = pct >= 80 ? 'bg-green-400' : pct >= 50 ? 'bg-yellow-400' : 'bg-red-400';
                        return (
                          <div key={stat.section.subject} className="text-center">
                            <div className={`${bg} text-white text-[10px] font-bold rounded-lg px-3 py-2`}>
                              {stat.section.subject.slice(0, 12)}
                            </div>
                            <div className="text-[10px] text-gray-400 mt-0.5">{pct}%</div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-4 mt-3 text-[10px] text-gray-400">
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-400 inline-block" /> ≥ 80%</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-400 inline-block" /> 50–79%</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" /> &lt; 50%</span>
                    </div>
                  </div>
                </section>
              )}

              {/* ---- LATEST ATTEMPT DETAIL ---- */}
              <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-bold dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" /> Latest Attempt Breakdown
                </h2>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl text-center">
                    <p className="text-2xl font-black text-green-600">{latestAttempt.correctAnswers}</p>
                    <p className="text-xs text-gray-500 mt-1">Correct</p>
                  </div>
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-2xl text-center">
                    <p className="text-2xl font-black text-red-600">{latestAttempt.incorrectAnswers}</p>
                    <p className="text-xs text-gray-500 mt-1">Incorrect</p>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-center">
                    <p className="text-2xl font-black dark:text-white">
                      {Math.floor(latestAttempt.timeTakenInSeconds / 60)}m {latestAttempt.timeTakenInSeconds % 60}s
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Time Taken</p>
                  </div>
                </div>

                {/* All attempts history table */}
                {attempts.length > 1 && (
                  <div className="overflow-x-auto mt-2">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-gray-800">
                          <th className="text-left py-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Date</th>
                          <th className="text-center py-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Score</th>
                          <th className="text-center py-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Correct</th>
                          <th className="text-center py-2 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                        {attempts.map((a, i) => (
                          <tr key={a.id} className={i === 0 ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}>
                            <td className="py-2.5 px-3 text-gray-600 dark:text-gray-400">
                              {new Date(a.timestamp).toLocaleDateString()} {i === 0 && <span className="ml-1 text-[10px] font-bold text-blue-600 bg-blue-100 dark:bg-blue-900/30 px-1.5 py-0.5 rounded-full">Latest</span>}
                            </td>
                            <td className="py-2.5 px-3 text-center"><ScoreBadge score={a.score} /></td>
                            <td className="py-2.5 px-3 text-center text-gray-600 dark:text-gray-400">{a.correctAnswers}/{a.totalQuestions}</td>
                            <td className="py-2.5 px-3 text-center text-gray-600 dark:text-gray-400">
                              {Math.floor(a.timeTakenInSeconds / 60)}m {a.timeTakenInSeconds % 60}s
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* ---- WRONG ANSWERS REPORT ---- */}
              {latestAttempt.incorrectAnswers > 0 && selectedTest && (
                <section className="bg-red-50/50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/50 rounded-3xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <h2 className="text-lg font-bold text-red-900 dark:text-red-400 flex items-center gap-2">
                      <XCircle className="h-5 w-5" /> Incorrect Answers Review
                    </h2>
                    <button
                      onClick={handleDownloadCSV}
                      className="flex items-center gap-2 text-sm font-bold bg-white dark:bg-gray-900 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50 px-4 py-2.5 rounded-xl transition-all shadow-sm"
                    >
                      <Download className="h-4 w-4" /> Export CSV
                    </button>
                  </div>
                  
                  <div className="space-y-3 pt-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {selectedTest.questions.filter(q => latestAttempt.answers[q.id] !== q.correctAnswer).map((q, idx) => {
                      const userAnswerKey = latestAttempt.answers[q.id];
                      const userAnswerText = userAnswerKey ? q[userAnswerKey as keyof typeof q] as string : 'Not Answered';
                      const correctAnswerText = q[q.correctAnswer as keyof typeof q] as string;

                      return (
                        <div key={q.id} className="bg-white dark:bg-gray-800/50 p-5 rounded-2xl border border-red-100 dark:border-red-900/30 flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-4">
                            <p className="font-bold text-sm dark:text-white leading-snug">
                              <span className="text-red-400 mr-2">{idx + 1}.</span>{q.question}
                            </p>
                            <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-md">
                              {q.subjectName}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 mt-1 text-xs">
                            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-800/50">
                              <p className="text-red-500 font-bold uppercase text-[9px] tracking-wider mb-1.5 flex items-center gap-1">
                                <XCircle className="h-3 w-3" /> Your Answer
                              </p>
                              <p className="font-semibold text-red-700 dark:text-red-300">{userAnswerText}</p>
                            </div>
                            <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-xl border border-green-100 dark:border-green-800/50">
                              <p className="text-green-600 font-bold uppercase text-[9px] tracking-wider mb-1.5 flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" /> Correct Answer
                              </p>
                              <p className="font-semibold text-green-700 dark:text-green-300">{correctAnswerText}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ---- IMPROVEMENT TIPS ---- */}
              <section className="bg-linear-to-br from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 border border-blue-100 dark:border-blue-900/50 rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-bold dark:text-white flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-yellow-500" /> Where to Improve
                </h2>
                <div className="space-y-3">
                  {improvementTips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-3 bg-white/70 dark:bg-gray-900/50 rounded-xl p-4">
                      <span className="w-6 h-6 rounded-full bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: tip.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <Link
                    href={`/test/${encodeURIComponent(selectedTestName)}`}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow shadow-blue-500/20 transition-all"
                  >
                    Retake Test <TrendingUp className="h-4 w-4" />
                  </Link>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
