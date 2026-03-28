import { Question } from "@/types";
import { Check, Trash2, ArrowRight } from "lucide-react";

interface QuestionFormPreviewProps {
  questions: Question[];
  testName: string;
  onSave: () => void;
  onCancel: () => void;
}

export default function QuestionFormPreview({
  questions,
  testName,
  onSave,
  onCancel,
}: QuestionFormPreviewProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold dark:text-white">
            {testName || "New Test (Unsaved)"}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {questions.length} Questions found in file
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" /> Cancel
          </button>
          <button
            onClick={onSave}
            className="px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2"
          >
            Continue to Settings <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 max-h-150 overflow-y-auto pr-2 custom-scrollbar">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-100 dark:border-gray-700 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded text-xs font-bold mt-1">
                  Q{idx + 1}
                </span>
                <h3 className="font-bold text-lg dark:text-white leading-tight">
                  {q.question}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                  {q.subjectName}
                </span>
                <span className="bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0">
                  {q.marks} Mark{q.marks !== 1 ? "s" : ""}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-10">
              {(["optionA", "optionB", "optionC", "optionD"] as const).map(
                (opt) => (
                  <div
                    key={opt}
                    className={`p-3 rounded-lg border text-sm flex items-center justify-between ${
                      q.correctAnswer === opt
                        ? "border-green-200 bg-green-50 dark:border-green-900/50 dark:bg-green-900/20 text-green-700 dark:text-green-400 font-bold"
                        : "border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 flex items-center justify-center rounded-full bg-white/50 dark:bg-black/20 text-[10px] uppercase font-bold">
                        {opt.replace("option", "")}
                      </span>
                      {q[opt]}
                    </span>
                    {q.correctAnswer === opt && <Check className="h-4 w-4" />}
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
