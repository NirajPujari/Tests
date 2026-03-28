"use client";

import { useState } from "react";
import ExcelUploader from "@/components/ExcelUploader";
import QuestionFormPreview from "@/components/QuestionFormPreview";
import TestSettingsEditor from "@/components/TestSettingsEditor";
import { Question, Test } from "@/types";
import { getTests, saveTests, deleteTest } from "@/lib/storage";
import { Trash2, Info, ArrowLeft, Settings2, Play } from "lucide-react";
import Link from "next/link";

type ManageView = "list" | "preview" | "settings";

export default function ManagePage() {
  const [existingTests, setExistingTests] = useState<Test[]>(getTests());
  const [parsedQuestions, setParsedQuestions] = useState<Question[]>([]);
  const [parsedTestName, setParsedTestName] = useState<string>("");
  const [view, setView] = useState<ManageView>("list");
  const [editingTest, setEditingTest] = useState<Test | null>(null);

  // ------- Excel upload flow -------
  const handleDataParsed = (questions: Question[], defaultTestName: string) => {
    setParsedQuestions(questions);
    setParsedTestName(defaultTestName);
    setView("preview");
  };

  /** Called from QuestionFormPreview: move on to settings before saving */
  const handlePreviewContinue = () => {
    // Auto-derive subject sections based on contiguous blocks of subjectName
    const derivedSections: import("@/types").SubjectSection[] = [];
    let currentSubject = "";
    let startIdx = 0;

    parsedQuestions.forEach((q, idx) => {
      if (q.subjectName !== currentSubject) {
        if (currentSubject !== "") {
          derivedSections.push({
            subject: currentSubject,
            fromQuestion: startIdx + 1,
            toQuestion: idx,
          });
        }
        currentSubject = q.subjectName;
        startIdx = idx;
      }
    });
    if (currentSubject !== "" && parsedQuestions.length > 0) {
      derivedSections.push({
        subject: currentSubject,
        fromQuestion: startIdx + 1,
        toQuestion: parsedQuestions.length,
      });
    }

    // Build a temporary draft test to pass into the settings editor
    const draft: Test = {
      name: parsedTestName || "",
      questions: parsedQuestions,
      totalQuestions: parsedQuestions.length,
      durationInMinutes: Math.max(1, Math.ceil(parsedQuestions.length / 2)),
      subjectSections: derivedSections,
    };
    setEditingTest(draft);
    setView("settings");
  };

  /** Final save from TestSettingsEditor (new test from Excel) */
  const handleSaveNewTest = (updatedTest: Test) => {
    const tests = getTests();
    const idx = tests.findIndex((t) => t.name === updatedTest.name);
    if (idx >= 0) {
      if (
        !confirm(
          `A test named "${updatedTest.name}" already exists. Overwrite?`,
        )
      )
        return;
      tests[idx] = updatedTest;
    } else {
      tests.push(updatedTest);
    }
    saveTests(tests);
    setExistingTests(tests);
    setView("list");
    setEditingTest(null);
    setParsedQuestions([]);
  };

  // ------- Edit existing test -------
  const handleEditSettings = (test: Test) => {
    setEditingTest({ ...test });
    setView("settings");
  };

  const handleSaveExistingTest = (updatedTest: Test) => {
    const tests = getTests().map((t) =>
      t.name === updatedTest.name ? updatedTest : t,
    );
    saveTests(tests);
    setExistingTests(tests);
    setView("list");
    setEditingTest(null);
  };

  const handleDelete = (name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    deleteTest(name);
    setExistingTests(getTests());
  };

  const handleCancel = () => {
    setView("list");
    setEditingTest(null);
    setParsedQuestions([]);
    setParsedTestName("");
  };

  // Which save handler to use depends on where we came from
  const isNewTest =
    editingTest && !existingTests.find((t) => t.name === editingTest.name);

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <header>
        <Link
          href="/"
          className="inline-flex items-center text-sm font-semibold text-blue-600 hover:text-blue-700 gap-1 mb-2"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
          Manage Questions
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Upload Excel files to create or update tests.
        </p>
      </header>

      {/* ---- LIST VIEW ---- */}
      {view === "list" && (
        <>
          <section className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
            <div className="mb-6 flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-blue-800 dark:text-blue-300">
              <Info className="h-5 w-5 mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-bold mb-1">Notice</p>
                <p>
                  Your Excel or CSV file should have the following columns:{" "}
                  <strong>
                    question, optionA, optionB, optionC, optionD, correctAnswer,
                    marks, subjectName
                  </strong>
                  .
                </p>
              </div>
            </div>
            <ExcelUploader onDataParsed={handleDataParsed} />
          </section>

          <section className="space-y-6">
            <h2 className="text-xl font-bold dark:text-white">
              Existing Tests
            </h2>
            {existingTests.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {existingTests.map((test) => (
                  <div
                    key={test.name}
                    className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 flex items-center justify-between"
                  >
                    <div>
                      <h3 className="font-bold text-lg dark:text-white">
                        {test.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {test.totalQuestions} Questions &bull;{" "}
                        {test.durationInMinutes} mins
                        {test.subjectSections &&
                          test.subjectSections.length > 0 && (
                            <span className="ml-2 inline-flex items-center gap-1 text-purple-600 dark:text-purple-400">
                              &bull; {test.subjectSections.length} section
                              {test.subjectSections.length > 1 ? "s" : ""}
                            </span>
                          )}
                      </p>
                      {test.subjectSections &&
                        test.subjectSections.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {test.subjectSections.map((s, i) => (
                              <span
                                key={i}
                                className="text-[11px] px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 font-semibold"
                              >
                                {s.subject} (Q{s.fromQuestion}–{s.toQuestion})
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/test/${encodeURIComponent(test.name)}`}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all"
                        title="Start Test"
                      >
                        <Play className="h-5 w-5" />
                      </Link>
                      <button
                        onClick={() => handleEditSettings(test)}
                        className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-all"
                        title="Edit Settings"
                      >
                        <Settings2 className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(test.name)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                        title="Delete Test"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl">
                No tests found. Upload an Excel file to get started.
              </div>
            )}
          </section>
        </>
      )}

      {/* ---- PREVIEW VIEW ---- */}
      {view === "preview" && (
        <section className="bg-slate-50 dark:bg-gray-950 min-h-100">
          <QuestionFormPreview
            questions={parsedQuestions}
            testName={parsedTestName}
            onSave={handlePreviewContinue}
            onCancel={handleCancel}
          />
        </section>
      )}

      {/* ---- SETTINGS VIEW ---- */}
      {view === "settings" && editingTest && (
        <section className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <TestSettingsEditor
            test={editingTest}
            onSave={isNewTest ? handleSaveNewTest : handleSaveExistingTest}
            onCancel={handleCancel}
          />
        </section>
      )}
    </div>
  );
}
