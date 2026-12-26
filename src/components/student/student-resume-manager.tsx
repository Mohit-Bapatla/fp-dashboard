"use client";

import {
  AlertTriangle,
  Download,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { useActionState, useEffect } from "react";

import {
  createStudentResumeSignedUrl,
  deleteStudentResume,
  parseStudentResume,
  uploadStudentResume,
  type ResumeActionState,
  type ResumeDownloadActionState,
} from "@/app/dashboard/student/resume/actions";
import { SubmitAction } from "@/components/dashboard/submit-action";
import { StudentResumeReviewPanel } from "@/components/student/student-resume-review-panel";
import {
  getResumeParseFailureMessage,
  isResumeProcessingStale,
  type PersistedResumeParseFailureReason,
} from "@/lib/student/resume-parse-state";
import type {
  ResumeOpportunityAlignment,
  ResumeReview,
} from "@/lib/student/resume-review";
import { formatResumeDate } from "@/lib/student/resume-date";
import type { StructuredResumeSections } from "@/lib/student/resume-structure";
import { cn } from "@/lib/utils";

type StudentResumeManagerProps = {
  hasProfile: boolean;
  resume: {
    alignments: ResumeOpportunityAlignment[];
    extractedSections: StructuredResumeSections | null;
    id: string;
    fileName: string;
    parseFailureReason: PersistedResumeParseFailureReason | null;
    parseStatus: string;
    review: ResumeReview | null;
    uploadedAt: Date;
    updatedAt: Date;
  } | null;
};

const initialResumeActionState: ResumeActionState = {
  error: null,
  success: null,
};

const initialDownloadState: ResumeDownloadActionState = {
  error: null,
  signedUrl: null,
};

export function StudentResumeManager({
  hasProfile,
  resume,
}: StudentResumeManagerProps) {
  const needsReview = resume ? getNeedsReview(resume) : false;
  const processingIsStale = Boolean(
    resume?.parseStatus === "PROCESSING" &&
    isResumeProcessingStale(resume.updatedAt),
  );
  const activelyProcessing = Boolean(
    resume?.parseStatus === "PROCESSING" && !processingIsStale,
  );
  const [uploadState, uploadAction, uploadPending] = useActionState(
    uploadStudentResume,
    initialResumeActionState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteStudentResume,
    initialResumeActionState,
  );
  const [downloadState, downloadAction, downloadPending] = useActionState(
    createStudentResumeSignedUrl,
    initialDownloadState,
  );
  const [parseState, parseAction, parsePending] = useActionState(
    parseStudentResume,
    initialResumeActionState,
  );

  useEffect(() => {
    if (downloadState.signedUrl) {
      window.location.href = downloadState.signedUrl;
    }
  }, [downloadState.signedUrl]);

  return (
    <article className="workspace-panel" id="resume">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="workspace-title">Resume review</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            A resume is required to apply to most opportunities. Upload one PDF
            or DOCX file. FP reads it to improve matching and provide feedback,
            but never modifies the original. It is stored privately and
            accessible only via temporary download links.
          </p>
        </div>
        <div
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium",
            resume
              ? "workspace-positive"
              : "border-border bg-muted/50 text-muted-foreground",
          )}
        >
          {resume ? "Resume on file" : "No resume"}
        </div>
      </div>

      {!hasProfile ? (
        <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/35 p-4 text-sm leading-6 text-muted-foreground">
          Complete student onboarding before uploading a resume.
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {resume ? (
            <div className="rounded-lg border border-border bg-muted/25 p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-foreground">
                    {resume.fileName}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Uploaded {formatResumeDate(resume.uploadedAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-medium",
                    getParseStatusClassName(
                      processingIsStale ? "FAILED" : resume.parseStatus,
                    ),
                  )}
                >
                  {processingIsStale
                    ? "Retry available"
                    : formatParseStatus(resume.parseStatus)}
                </span>
              </div>
              {needsReview ? (
                <div className="mt-4 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <p>
                    Resume analysis needs review. The file was saved, but only
                    limited structured resume sections were detected.
                  </p>
                </div>
              ) : null}
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <form action={downloadAction}>
                  <input name="resumeId" type="hidden" value={resume.id} />
                  <button
                    className="workspace-secondary w-full"
                    disabled={downloadPending}
                    type="submit"
                  >
                    <Download aria-hidden="true" className="h-4 w-4" />
                    {downloadPending ? "Preparing" : "View/download"}
                  </button>
                </form>
                <form action={deleteAction}>
                  <input name="resumeId" type="hidden" value={resume.id} />
                  <SubmitAction
                    className="workspace-secondary border-error/40 text-error hover:bg-error/10 w-full"
                    disabled={deletePending}
                    pendingLabel="Deleting…"
                    review={{
                      heading: "Delete your resume?",
                      subject: resume.fileName,
                      confirm: "Delete resume",
                      destructive: true,
                    }}
                  >
                    <Trash2 aria-hidden size={16} /> Delete
                  </SubmitAction>
                </form>
                <form action={parseAction}>
                  <input name="resumeId" type="hidden" value={resume.id} />
                  <button
                    className="workspace-secondary w-full"
                    disabled={parsePending || activelyProcessing}
                    type="submit"
                  >
                    <RefreshCw aria-hidden="true" className="h-4 w-4" />
                    {parsePending || activelyProcessing
                      ? "Analyzing"
                      : resume.parseStatus === "FAILED" || processingIsStale
                        ? "Retry analysis"
                        : resume.parseStatus === "COMPLETED"
                          ? "Re-analyze"
                          : "Analyze resume"}
                  </button>
                </form>
              </div>

              {resume.parseStatus === "FAILED" || processingIsStale ? (
                <p className="mt-4 text-sm leading-6 text-error">
                  {processingIsStale
                    ? "The previous analysis did not finish. Retry with the current file."
                    : getResumeParseFailureMessage(resume.parseFailureReason)}
                </p>
              ) : null}
            </div>
          ) : null}

          {resume?.review && resume.extractedSections ? (
            <StudentResumeReviewPanel
              alignments={resume.alignments}
              extractedSections={resume.extractedSections}
              review={resume.review}
            />
          ) : null}

          <form
            action={uploadAction}
            className="rounded-lg border border-dashed border-border bg-muted/20 p-4"
          >
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label className="block text-sm font-medium text-foreground">
                {resume ? "Replace resume" : "Upload resume"}
                <input
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="workspace-field mt-2 file:mr-4 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/80"
                  name="resume"
                  required
                  type="file"
                />
              </label>
              <button
                className="workspace-action w-full sm:w-auto"
                disabled={uploadPending}
                type="submit"
              >
                <Upload aria-hidden="true" className="h-4 w-4" />
                {uploadPending
                  ? "Uploading"
                  : resume
                    ? "Upload replacement"
                    : "Upload resume"}
              </button>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              PDF and DOCX files up to 5 MB are supported. Files are kept in
              private storage and checked for the expected file structure, but
              FP does not currently provide a malware-scanning guarantee. After
              uploading, use Analyze resume to refresh your private review and
              matching data.
            </p>
          </form>
        </div>
      )}

      {uploadState.error ||
      deleteState.error ||
      downloadState.error ||
      parseState.error ? (
        <div
          role="alert"
          className="mt-4 workspace-caution rounded-lg border px-4 py-3 text-sm"
        >
          {uploadState.error ??
            deleteState.error ??
            downloadState.error ??
            parseState.error}
        </div>
      ) : null}
      {uploadState.success || deleteState.success || parseState.success ? (
        <div
          role="status"
          className="mt-4 workspace-positive rounded-lg border px-4 py-3 text-sm"
        >
          {uploadState.success ?? deleteState.success ?? parseState.success}
        </div>
      ) : null}
    </article>
  );
}

function formatParseStatus(status: string) {
  if (status === "COMPLETED") return "Analysis complete";
  if (status === "PROCESSING") return "Analyzing";
  if (status === "NOT_STARTED") return "Ready to analyze";

  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getParseStatusClassName(status: string) {
  switch (status) {
    case "COMPLETED":
      return "workspace-positive";
    case "FAILED":
      return "workspace-caution";
    case "PROCESSING":
      return "workspace-flag";
    default:
      return "border-border bg-background text-muted-foreground";
  }
}

function getNeedsReview(
  resume: NonNullable<StudentResumeManagerProps["resume"]>,
) {
  if (resume.parseStatus !== "COMPLETED") {
    return false;
  }

  return (
    !resume.review ||
    !resume.extractedSections ||
    resume.review.sectionFeedback.length === 0
  );
}
