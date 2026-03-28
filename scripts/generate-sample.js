const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const data = [
  {
    question: "What is the capital of France?",
    optionA: "Berlin",
    optionB: "London",
    optionC: "Paris",
    optionD: "Madrid",
    correctAnswer: "optionC",
    testName: "General Knowledge"
  },
  {
    question: "Which planet is known as the Red Planet?",
    optionA: "Venus",
    optionB: "Mars",
    optionC: "Jupiter",
    optionD: "Saturn",
    correctAnswer: "optionB",
    testName: "General Knowledge"
  },
  {
    question: "What is 5 + 7?",
    optionA: "10",
    optionB: "11",
    optionC: "12",
    optionD: "13",
    correctAnswer: "optionC",
    testName: "General Knowledge"
  },
  {
    question: "Who wrote 'Romeo and Juliet'?",
    optionA: "Charles Dickens",
    optionB: "William Shakespeare",
    optionC: "Mark Twain",
    optionD: "Jane Austen",
    correctAnswer: "optionB",
    testName: "General Knowledge"
  }
];

const ws = XLSX.utils.json_to_sheet(data);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Questions");

const filePath = path.join(process.cwd(), 'public', 'sample-test.xlsx');
XLSX.writeFile(wb, filePath);

console.log(`Sample Excel file created at: ${filePath}`);
