'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAnalytics, getTests } from '@/lib/storage';
import { Analytics, Test } from '@/types';
import DashboardStats from '@/components/DashboardStats';
import { Play, Plus, BookOpen, History as HistoryIcon } from 'lucide-react';

export default function Dashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [availableTests, setAvailableTests] = useState<Test[]>([]);

  useEffect(() => {
    setAnalytics(getAnalytics());
    setAvailableTests(getTests());
  }, []);

  if (!analytics) return null;

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Welcome back! Here&apos;s an overview of your test performance.</p>
      </header>

      <DashboardStats analytics={analytics} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              Available Tests
            </h2>
            <Link 
              href="/manage" 
              className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <Plus className="h-4 w-4" /> Manage
            </Link>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {availableTests.length > 0 ? (
              availableTests.map((test) => (
                <div 
                  key={test.name} 
                  className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-100 dark:border-gray-700 flex items-center justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    <h3 className="font-bold text-lg dark:text-white">{test.name}</h3>
                    <p className="text-sm text-gray-500">{test.totalQuestions} Questions • {test.durationInMinutes} mins</p>
                  </div>
                  <Link 
                    href={`/test/${encodeURIComponent(test.name)}`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
                  >
                    <Play className="h-4 w-4 fill-current" /> Start
                  </Link>
                </div>
              ))
            ) : (
              <div className="bg-gray-50 dark:bg-gray-800/50 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-10 text-center">
                <p className="text-gray-500 dark:text-gray-400">No tests available yet.</p>
                <Link 
                  href="/manage" 
                  className="mt-4 inline-flex items-center gap-2 text-blue-600 font-semibold hover:underline"
                >
                  <Plus className="h-4 w-4" /> Upload your first test
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <HistoryIcon className="h-5 w-5 text-gray-600" />
            Recent Attempts
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
            {analytics.recentAttempts.length > 0 ? (
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {analytics.recentAttempts.map((attempt) => (
                  <div key={attempt.id} className="p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">{attempt.testName}</h4>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Date(attempt.timestamp).toLocaleDateString()} • {Math.floor(attempt.timeTakenInSeconds / 60)}m {attempt.timeTakenInSeconds % 60}s
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-bold ${attempt.score >= 70 ? 'text-green-600' : attempt.score >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {attempt.score}%
                      </span>
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Score</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                You haven&apos;t taken any tests yet.
              </div>
            )}
          </div>

          {/* Simple SVG Score History Chart Placeholder */}
          {analytics.recentAttempts.length > 1 && (
            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 mt-4">
               <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Score History</h3>
               <div className="h-32 w-full flex items-end gap-2 px-2">
                 {analytics.recentAttempts.slice().reverse().map((a) => (
                   <div 
                    key={a.id} 
                    className="flex-1 bg-blue-100 dark:bg-blue-900/30 rounded-t-md relative group cursor-help transition-all hover:bg-blue-600 dark:hover:bg-blue-500"
                    style={{ height: `${a.score}%` }}
                   >
                     <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20">
                       {a.score}%
                     </div>
                   </div>
                 ))}
               </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
