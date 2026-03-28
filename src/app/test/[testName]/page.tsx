'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getTestByName } from '@/lib/storage';
import { Test } from '@/types';
import TestRunner from '@/components/TestRunner';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TestPage() {
  const params = useParams();
  const testName = decodeURIComponent(params.testName as string);
  
  const [test, setTest] = useState<Test | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const foundTest = getTestByName(testName);
    setTest(foundTest || null);
    setLoading(false);
  }, [testName]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-100">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
    </div>
  );

  if (!test) return (
    <div className="max-w-md mx-auto mt-20 text-center space-y-6">
      <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-3xl border border-red-100 dark:border-red-800">
        <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-red-800 dark:text-red-400">Test Not Found</h2>
        <p className="text-red-600 dark:text-red-400/80 mt-2">The test &quot;{testName}&quot; could not be found. It may have been deleted or the URL is incorrect.</p>
      </div>
      <Link href="/" className="inline-flex items-center gap-2 text-blue-600 font-bold hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>
    </div>
  );

  return (
    <div className="py-4">
      <TestRunner test={test} />
    </div>
  );
}
