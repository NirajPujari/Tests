'use client';

import { useState } from 'react';
import { Test, SubjectSection } from '@/types';
import { Plus, Trash2, Clock, BookMarked, Save, X } from 'lucide-react';

interface TestSettingsEditorProps {
  test: Test;
  onSave: (updated: Test) => void;
  onCancel: () => void;
}

export default function TestSettingsEditor({ test, onSave, onCancel }: TestSettingsEditorProps) {
  const [testName, setTestName] = useState(test.name);
  const [duration, setDuration] = useState(test.durationInMinutes);
  const [sections, setSections] = useState<SubjectSection[]>(
    test.subjectSections ? [...test.subjectSections] : []
  );
  const [errors, setErrors] = useState<string[]>([]);

  const addSection = () => {
    // Default: suggest the next logical range
    const lastTo = sections.length > 0 ? sections[sections.length - 1].toQuestion : 0;
    setSections(prev => [
      ...prev,
      {
        subject: '',
        fromQuestion: Math.min(lastTo + 1, test.totalQuestions),
        toQuestion: Math.min(lastTo + 10, test.totalQuestions),
      }
    ]);
  };

  const updateSection = (index: number, field: keyof SubjectSection, value: string | number) => {
    setSections(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const removeSection = (index: number) => {
    setSections(prev => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const errs: string[] = [];
    if (!testName.trim()) errs.push('Test Name is required.');
    if (duration < 1 || duration > 600) errs.push('Duration must be between 1 and 600 minutes.');
    sections.forEach((s, i) => {
      if (!s.subject.trim()) errs.push(`Section ${i + 1}: Subject name is required.`);
      if (s.fromQuestion < 1 || s.fromQuestion > test.totalQuestions)
        errs.push(`Section ${i + 1}: "From" must be 1–${test.totalQuestions}.`);
      if (s.toQuestion < s.fromQuestion || s.toQuestion > test.totalQuestions)
        errs.push(`Section ${i + 1}: "To" must be ≥ "From" and ≤ ${test.totalQuestions}.`);
    });
    setErrors(errs);
    return errs.length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({
      ...test,
      name: testName.trim(),
      durationInMinutes: duration,
      subjectSections: sections.length > 0 ? sections : undefined,
    });
  };

  return (
    <div className="space-y-8">
      {/* Header / Test Name */}
      <div className="flex items-start justify-between">
        <div className="w-full max-w-md">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Test Name</label>
          <input 
            type="text" 
            placeholder="e.g. Midterm Examination 2026"
            value={testName}
            onChange={e => setTestName(e.target.value)}
            className="w-full text-2xl font-extrabold bg-transparent border-b-2 border-dashed border-gray-300 dark:border-gray-700 focus:border-blue-500 outline-none pb-1 dark:text-white placeholder:text-gray-300 dark:placeholder:text-gray-700 transition-colors"
          />
          <p className="text-sm text-gray-500 mt-2">{test.totalQuestions} Questions</p>
        </div>
        <button onClick={onCancel} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Errors */}
      {errors.length > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-400 space-y-1">
          {errors.map((e, i) => <p key={i}>• {e}</p>)}
        </div>
      )}

      {/* Duration */}
      <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
            <Clock className="h-5 w-5 text-blue-600" />
          </div>
          <h3 className="text-lg font-bold dark:text-white">Test Duration</h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-slate-50 dark:bg-gray-800 rounded-xl px-4 py-3 border border-gray-100 dark:border-gray-700">
            <input
              type="number"
              min={1}
              max={600}
              value={duration}
              onChange={e => setDuration(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-20 bg-transparent text-2xl font-black text-blue-600 dark:text-blue-400 text-center outline-none"
            />
            <span className="text-gray-500 font-medium">minutes</span>
          </div>
          <div className="flex gap-2 flex-wrap">
            {[15, 30, 45, 60, 90, 120].map(d => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                  duration === d
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {d}m
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Subject Sections */}
      <section className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg">
              <BookMarked className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold dark:text-white">Subject-wise Sections</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Define which questions belong to which subject. These show as labels during the test.
              </p>
            </div>
          </div>
          <button
            onClick={addSection}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-xl transition-all shadow shadow-purple-500/20"
          >
            <Plus className="h-4 w-4" /> Add Section
          </button>
        </div>

        {/* Visual question map */}
        {sections.length > 0 && (
          <div className="py-3 px-4 bg-slate-50 dark:bg-gray-800/50 rounded-xl">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Question Map</p>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: test.totalQuestions }, (_, i) => {
                const qNum = i + 1;
                const section = sections.find(s => qNum >= s.fromQuestion && qNum <= s.toQuestion);
                const sIdx = sections.indexOf(section!);
                const colors = [
                  'bg-blue-400', 'bg-green-400', 'bg-purple-400', 'bg-orange-400',
                  'bg-pink-400', 'bg-teal-400', 'bg-yellow-400', 'bg-red-400'
                ];
                return (
                  <div
                    key={qNum}
                    title={section ? `Q${qNum}: ${section.subject}` : `Q${qNum}: Unassigned`}
                    className={`w-5 h-5 rounded text-[9px] flex items-center justify-center text-white font-bold cursor-default ${
                      section ? colors[sIdx % colors.length] : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    {qNum}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {sections.map((s, i) => {
                const colorClasses = [
                  'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
                  'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                  'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
                  'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
                  'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
                  'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
                  'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
                  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
                ];
                return s.subject ? (
                  <span key={i} className={`px-2 py-1 rounded-lg text-xs font-semibold ${colorClasses[i % colorClasses.length]}`}>
                    {s.subject} (Q{s.fromQuestion}–Q{s.toQuestion})
                  </span>
                ) : null;
              })}
            </div>
          </div>
        )}

        {sections.length === 0 ? (
          <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-sm">
            No sections defined. The test will run all questions in one block.
          </div>
        ) : (
          <div className="space-y-3">
            {sections.map((section, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-3 items-center bg-slate-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700"
              >
                {/* Section number badge */}
                <div className="col-span-1 flex items-center justify-center">
                  <span className="w-7 h-7 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 text-xs font-black flex items-center justify-center">
                    {idx + 1}
                  </span>
                </div>

                {/* Subject name */}
                <div className="col-span-5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={section.subject}
                    onChange={e => updateSection(idx, 'subject', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                {/* From */}
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">From Q</label>
                  <input
                    type="number"
                    min={1}
                    max={test.totalQuestions}
                    value={section.fromQuestion}
                    onChange={e => updateSection(idx, 'fromQuestion', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                {/* To */}
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">To Q</label>
                  <input
                    type="number"
                    min={1}
                    max={test.totalQuestions}
                    value={section.toQuestion}
                    onChange={e => updateSection(idx, 'toQuestion', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-white outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                {/* Remove */}
                <div className="col-span-2 flex justify-end">
                  <button
                    onClick={() => removeSection(idx)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer actions */}
      <div className="flex items-center justify-end gap-3">
        <button
          onClick={onCancel}
          className="px-6 py-3 font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all"
        >
          <Save className="h-4 w-4" /> Save Settings
        </button>
      </div>
    </div>
  );
}
