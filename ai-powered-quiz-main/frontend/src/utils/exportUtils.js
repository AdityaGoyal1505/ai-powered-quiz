/**
 * Export utilities for Student Quiz Reports and Teacher Exam Papers.
 * Supports download as .doc (Microsoft Word / Google Docs compatible)
 * and triggering print dialog for PDF saving.
 */

export function downloadWordDocument({ filename, title, htmlContent }) {
  const header = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${title}</title>
      <style>
        body {
          font-family: 'Calibri', 'Helvetica Neue', Arial, sans-serif;
          font-size: 11pt;
          line-height: 1.5;
          color: #222222;
          margin: 1in;
        }
        h1 { font-size: 20pt; color: #111111; margin-bottom: 4px; }
        h2 { font-size: 14pt; color: #333333; margin-top: 24px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
        .meta-box {
          border: 1px solid #ddd;
          padding: 12px;
          margin-bottom: 20px;
          background-color: #f9f9f9;
        }
        .meta-table { width: 100%; border-collapse: collapse; }
        .meta-table td { padding: 4px 8px; font-size: 10pt; }
        .meta-table .label { font-weight: bold; width: 25%; }
        .question-card {
          margin-bottom: 20px;
          page-break-inside: avoid;
          border-left: 3px solid #666;
          padding-left: 14px;
        }
        .q-title { font-weight: bold; font-size: 11pt; margin-bottom: 8px; }
        .options-list { margin: 8px 0 12px 20px; list-style-type: none; padding-left: 0; }
        .option-item { margin-bottom: 4px; }
        .correct-tag { color: #1e7e34; font-weight: bold; }
        .incorrect-tag { color: #d93025; font-weight: bold; }
        .explanation-box {
          background-color: #f1f3f4;
          padding: 8px 12px;
          margin-top: 6px;
          font-size: 9.5pt;
          border-left: 2px solid #1a73e8;
        }
        .page-break { page-break-before: always; }
        table.answer-key-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 14px;
        }
        table.answer-key-table th, table.answer-key-table td {
          border: 1px solid #bbb;
          padding: 6px 10px;
          text-align: left;
          font-size: 10pt;
        }
        table.answer-key-table th {
          background-color: #eeeeee;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
  `;

  const footer = `</body></html>`;
  const fullHtml = header + htmlContent + footer;

  const blob = new Blob(['\ufeff' + fullHtml], {
    type: 'application/msword;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates HTML string for a Student Quiz Report
 */
export function buildStudentReportHtml(result) {
  const { topic, difficulty, score, total_questions, percentage, completed_at, results } = result;

  const formattedDate = completed_at ? new Date(completed_at).toLocaleString() : new Date().toLocaleString();

  let questionsHtml = '';
  (results || []).forEach((item, index) => {
    const isCorrect = item.is_correct;
    const selectedLetter = item.selected || 'None';
    const statusClass = isCorrect ? 'correct-tag' : 'incorrect-tag';
    const statusText = isCorrect ? '✓ CORRECT' : '✗ INCORRECT';

    let optionsRows = '';
    if (item.options) {
      optionsRows = Object.entries(item.options)
        .map(([key, text]) => {
          let style = '';
          let marker = `(${key})`;
          if (key === item.correct_answer) {
            style = 'font-weight: bold; color: #1e7e34;';
            marker = `✓ [${key}]`;
          } else if (key === selectedLetter && !isCorrect) {
            style = 'color: #d93025; text-decoration: line-through;';
            marker = `✗ [${key}]`;
          }
          return `<div class="option-item" style="${style}">${marker} ${text}</div>`;
        })
        .join('');
    }

    questionsHtml += `
      <div class="question-card">
        <div class="q-title">Q${index + 1}. ${escapeHtml(item.question_text)}</div>
        <div class="options-list">${optionsRows}</div>
        <div style="font-size: 10pt; margin-top: 4px;">
          <span>Your Answer: <strong>${selectedLetter}</strong></span> &bull;
          <span>Correct Answer: <strong>${item.correct_answer}</strong></span> &bull;
          <span class="${statusClass}"><strong>${statusText}</strong></span>
        </div>
        ${
          item.explanation
            ? `<div class="explanation-box"><strong>Explanation:</strong> ${escapeHtml(item.explanation)}</div>`
            : ''
        }
      </div>
    `;
  });

  return `
    <h1>Quiz Performance Report</h1>
    <p style="color: #666; margin-top: 0;">Comprehensive Candidate Evaluation & Answer Analysis</p>

    <div class="meta-box">
      <table class="meta-table">
        <tr>
          <td class="label">Topic:</td>
          <td><strong>${escapeHtml(topic)}</strong></td>
          <td class="label">Score:</td>
          <td><strong>${score} / ${total_questions} (${percentage}%)</strong></td>
        </tr>
        <tr>
          <td class="label">Difficulty:</td>
          <td>${difficulty ? difficulty.toUpperCase() : 'STANDARD'}</td>
          <td class="label">Completion Date:</td>
          <td>${formattedDate}</td>
        </tr>
      </table>
    </div>

    <h2>Question Review & Diagnostic Feedback</h2>
    ${questionsHtml}
  `;
}

/**
 * Generates HTML string for a Teacher Exam Paper (Blank Worksheet format for students)
 * with an optional detached teacher answer key.
 */
export function buildTeacherExamHtml(quiz, includeAnswerKey = true) {
  const { topic, difficulty, total_questions, questions, results } = quiz;

  const items = questions || results || [];

  let questionsHtml = '';
  let answerKeyRows = '';

  items.forEach((item, index) => {
    const qText = item.question_text || item.question || '';
    const options = item.options || {};
    const correctLetter = item.correct_answer || '';
    const explanation = item.explanation || '';

    let optionsRows = '';
    Object.entries(options).forEach(([key, text]) => {
      optionsRows += `
        <div class="option-item" style="margin: 6px 0; font-size: 10.5pt;">
          <span style="display: inline-block; width: 18px; height: 18px; border: 1px solid #444; border-radius: 50%; margin-right: 8px; vertical-align: middle; text-align: center; line-height: 16px; font-size: 9pt;">&nbsp;</span>
          <strong>${key}.</strong> ${escapeHtml(text)}
        </div>
      `;
    });

    questionsHtml += `
      <div class="question-card" style="border-left: none; margin-bottom: 22px; page-break-inside: avoid;">
        <div class="q-title" style="font-size: 11pt; margin-bottom: 8px;">
          <strong>Question ${index + 1}.</strong> ${escapeHtml(qText)}
        </div>
        <div class="options-list" style="margin-left: 10px;">${optionsRows}</div>
      </div>
    `;

    answerKeyRows += `
      <tr>
        <td style="text-align: center; font-weight: bold;">${index + 1}</td>
        <td style="text-align: center; font-weight: bold; color: #1e7e34;">${correctLetter}</td>
        <td>${escapeHtml(explanation)}</td>
      </tr>
    `;
  });

  const answerKeySection = includeAnswerKey
    ? `
      <div class="page-break"></div>
      <h2 style="color: #111; margin-top: 20px; border-bottom: 2px solid #111;">Teacher Answer Key & Explanations (Internal Use Only)</h2>
      <p style="color: #666; font-size: 9.5pt;">Exam Topic: <strong>${escapeHtml(topic)}</strong> | Total Questions: ${items.length}</p>

      <table class="answer-key-table">
        <thead>
          <tr>
            <th style="width: 10%; text-align: center;">Q#</th>
            <th style="width: 15%; text-align: center;">Key</th>
            <th style="width: 75%;">Pedagogical Explanation</th>
          </tr>
        </thead>
        <tbody>
          ${answerKeyRows}
        </tbody>
      </table>
    `
    : '';

  return `
    <div style="text-align: center; border-bottom: 2px solid #222; padding-bottom: 12px; margin-bottom: 16px;">
      <h1 style="margin: 0; font-size: 18pt; letter-spacing: 0.5px;">EXAMINATION PAPER</h1>
      <div style="font-size: 13pt; font-weight: bold; color: #333; margin-top: 4px;">${escapeHtml(topic)}</div>
      <div style="font-size: 10pt; color: #666;">Level: ${difficulty ? difficulty.toUpperCase() : 'STANDARD'} | Time Allowed: ${items.length} Minutes</div>
    </div>

    <div style="border: 1px solid #999; padding: 12px 16px; margin-bottom: 24px; font-size: 10pt;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="width: 60%; padding-bottom: 10px;">
            <strong>Student Name:</strong> ___________________________________
          </td>
          <td style="width: 40%; padding-bottom: 10px;">
            <strong>Roll / ID Number:</strong> ___________________
          </td>
        </tr>
        <tr>
          <td>
            <strong>Date:</strong> ________________________
          </td>
          <td>
            <strong>Score / Marks:</strong> _______ / ${items.length}
          </td>
        </tr>
      </table>
      <div style="margin-top: 8px; font-size: 9pt; color: #555; border-top: 1px dashed #ccc; padding-top: 6px;">
        <em>Instructions: Mark exactly one correct option for each question. Ensure all questions are answered.</em>
      </div>
    </div>

    ${questionsHtml}

    ${answerKeySection}
  `;
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
