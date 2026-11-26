import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  GraduationCap,
  UserCheck,
  Check,
  X,
  FileCheck2,
} from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import {
  downloadWordDocument,
  buildStudentReportHtml,
  buildTeacherExamHtml,
} from '../../utils/exportUtils';
import { useToast } from '../../context/ToastContext';
import './ExportModal.css';

export default function ExportModal({ isOpen, onClose, quizData }) {
  const [exportMode, setExportMode] = useState('student'); // 'student' | 'teacher'
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const toast = useToast();

  if (!isOpen || !quizData) return null;

  const topicName = quizData.topic || 'Quiz';
  const cleanFilename = topicName.replace(/[^a-zA-Z0-9_-]/g, '_');

  const handleDownloadDoc = () => {
    try {
      if (exportMode === 'student') {
        const html = buildStudentReportHtml(quizData);
        downloadWordDocument({
          filename: `${cleanFilename}_Student_Report.doc`,
          title: `${topicName} - Student Quiz Report`,
          htmlContent: html,
        });
        toast.success('Student Report downloaded as Word Document (.doc)!');
      } else {
        const html = buildTeacherExamHtml(quizData, includeAnswerKey);
        downloadWordDocument({
          filename: `${cleanFilename}_Teacher_Exam_Paper.doc`,
          title: `${topicName} - Teacher Exam Paper`,
          htmlContent: html,
        });
        toast.success('Teacher Exam Paper downloaded as Word Document (.doc)!');
      }
      onClose();
    } catch (err) {
      toast.error('Failed to generate Word document.');
    }
  };

  const handlePrintPdf = () => {
    try {
      const htmlContent =
        exportMode === 'student'
          ? buildStudentReportHtml(quizData)
          : buildTeacherExamHtml(quizData, includeAnswerKey);

      // Create an isolated printable iframe
      const printFrame = document.createElement('iframe');
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      document.body.appendChild(printFrame);

      const frameDoc = printFrame.contentWindow.document;
      frameDoc.open();
      frameDoc.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${topicName} - ${exportMode === 'student' ? 'Student Report' : 'Exam Paper'}</title>
          <style>
            @page { margin: 18mm; size: A4; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
              color: #111;
              background: #fff;
              font-size: 11pt;
              line-height: 1.5;
            }
            h1 { font-size: 18pt; margin-bottom: 4px; }
            h2 { font-size: 13pt; margin-top: 20px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
            .meta-box { border: 1px solid #ccc; padding: 10px; margin-bottom: 18px; background: #fafafa; }
            .meta-table { width: 100%; border-collapse: collapse; }
            .meta-table td { padding: 4px 6px; font-size: 9.5pt; }
            .meta-table .label { font-weight: bold; width: 25%; }
            .question-card { margin-bottom: 18px; page-break-inside: avoid; }
            .q-title { font-weight: 600; font-size: 10.5pt; margin-bottom: 6px; }
            .options-list { margin: 6px 0 10px 14px; list-style: none; padding-left: 0; }
            .option-item { margin-bottom: 4px; }
            .correct-tag { color: #1e7e34; font-weight: 600; }
            .incorrect-tag { color: #d93025; font-weight: 600; }
            .explanation-box { background: #f4f6f8; padding: 6px 10px; margin-top: 6px; font-size: 9pt; border-left: 3px solid #1a73e8; }
            .page-break { page-break-before: always; }
            table.answer-key-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            table.answer-key-table th, table.answer-key-table td { border: 1px solid #bbb; padding: 5px 8px; text-align: left; font-size: 9pt; }
            table.answer-key-table th { background-color: #f0f0f0; }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
        </html>
      `);
      frameDoc.close();

      setTimeout(() => {
        printFrame.contentWindow.focus();
        printFrame.contentWindow.print();
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1000);
      }, 350);

      toast.success('Print / PDF dialog opened.');
      onClose();
    } catch (err) {
      toast.error('Failed to trigger print preview.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Quiz & Reports"
      maxWidth="560px"
      showFooter={false}
    >
      <div className="export-modal-body">
        <p className="export-modal-subtitle">
          Download this quiz in your preferred format for offline study or classroom evaluation.
        </p>

        {/* Mode Selector */}
        <div className="export-mode-grid">
          <div
            className={`export-mode-card ${exportMode === 'student' ? 'active' : ''}`}
            onClick={() => setExportMode('student')}
          >
            <div className="mode-card-header">
              <div className="mode-icon-box">
                <UserCheck size={20} />
              </div>
              {exportMode === 'student' && <div className="mode-check-pill"><Check size={14} /></div>}
            </div>
            <h4 className="mode-title">Student Performance Report</h4>
            <p className="mode-desc">
              Complete review with your selected answers, correct answers, final score, and detailed explanations.
            </p>
          </div>

          <div
            className={`export-mode-card ${exportMode === 'teacher' ? 'active' : ''}`}
            onClick={() => setExportMode('teacher')}
          >
            <div className="mode-card-header">
              <div className="mode-icon-box">
                <GraduationCap size={20} />
              </div>
              {exportMode === 'teacher' && <div className="mode-check-pill"><Check size={14} /></div>}
            </div>
            <h4 className="mode-title">Teacher Exam Paper</h4>
            <p className="mode-desc">
              Clean worksheet for tests and exams with questions and checkboxes only, ready to print for students.
            </p>
          </div>
        </div>

        {/* Options for teacher mode */}
        {exportMode === 'teacher' && (
          <div className="teacher-options-bar animate-fade-in">
            <label className="checkbox-toggle-label">
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
              />
              <span className="checkbox-custom" />
              <span className="checkbox-text">
                Include detached Teacher Answer Key & Solutions on the final page
              </span>
            </label>
          </div>
        )}

        {/* Action Buttons */}
        <div className="export-actions-container">
          <Button
            variant="primary"
            size="md"
            icon={Printer}
            onClick={handlePrintPdf}
            className="export-action-btn"
          >
            Print / Save as PDF
          </Button>

          <Button
            variant="secondary"
            size="md"
            icon={Download}
            onClick={handleDownloadDoc}
            className="export-action-btn"
          >
            Download Word (.doc)
          </Button>
        </div>

        <div className="export-modal-footer-note">
          <FileCheck2 size={14} />
          <span>Word documents open seamlessly in Microsoft Word, Google Docs, and Apple Pages.</span>
        </div>
      </div>
    </Modal>
  );
}
