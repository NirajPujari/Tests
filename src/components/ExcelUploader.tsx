"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { Question } from "@/types";

interface ExcelUploaderProps {
  onDataParsed: (questions: Question[], defaultTestName: string) => void;
}

export default function ExcelUploader({ onDataParsed }: ExcelUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>,
  ) => {
    setError(null);
    let file: File | undefined;

    const target = e.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      file = target.files[0];
    } else if ("dataTransfer" in e) {
      e.preventDefault();
      file = e.dataTransfer.files?.[0];
      setIsDragging(false);
    }

    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".csv")) {
      setError("Please upload a valid .xlsx or .csv file.");
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as Record<string, unknown>[];

        if (data.length === 0) {
          setError("The uploaded file is empty.");
          return;
        }

        // Validate format
        const firstRow = data[0];
        const requiredFields = [
          "question",
          "optionA",
          "optionB",
          "optionC",
          "optionD",
          "correctAnswer",
          "marks",
          "subjectName",
        ];
        const missingFields = requiredFields.filter((f) => !(f in firstRow));

        if (missingFields.length > 0) {
          setError(
            `Invalid format. Missing columns: ${missingFields.join(", ")}`,
          );
          return;
        }

        const questions: Question[] = data.map((row, index) => ({
          id: `q-${Date.now()}-${index}`,
          question: String(row.question),
          optionA: String(row.optionA),
          optionB: String(row.optionB),
          optionC: String(row.optionC),
          optionD: String(row.optionD),
          correctAnswer: row.correctAnswer as
            | "optionA"
            | "optionB"
            | "optionC"
            | "optionD",
          testName: "", // Will be set manually by the user later
          marks: Number(row.marks) || 1,
          subjectName: String(row.subjectName).trim(),
        }));
        const defaultTestName = file.name
          .replace(/\.[^/.]+$/, "")
          .split("_")
          .join(" ");
        onDataParsed(questions, defaultTestName);
      } catch {
        setError(
          "Failed to parse file. Ensure it follows the required format.",
        );
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="w-full">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleFileUpload}
        className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center transition-all ${
          isDragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/10"
            : "border-gray-300 dark:border-gray-700 hover:border-blue-400"
        }`}
      >
        <input
          type="file"
          accept=".xlsx,.csv"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-full mb-4">
          <Upload className="h-8 w-8 text-blue-600" />
        </div>

        <h3 className="text-lg font-bold dark:text-white">
          {fileName ? fileName : "Upload Excel or CSV File"}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Drag and drop your .xlsx or .csv file here or click to browse
        </p>

        <div className="mt-6 flex gap-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
          <div className="flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-green-500" /> .xlsx and .csv
            supported
          </div>
          <div className="flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-green-500" /> Multiple
            questions
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 text-red-700 dark:text-red-400">
          <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}
    </div>
  );
}
