import React, { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, FileArchive, RotateCcw, Send, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { projectApi, type AiReview } from "../../services/project/api";
import type { SubmissionRecord } from "../../services/project/types";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const MAX_MB = 10;

interface SubmitWorkCardProps {
  projectId: string;
  projectTitle: string;
}

const REC_LABEL: Record<AiReview["recommendation"], string> = {
  APPROVED_FOR_RELEASE: "Looks ready",
  REVISION_REQUIRED: "Needs changes",
  SECURITY_ALERT: "Security concern",
};

export const AiReviewSummary: React.FC<{ review: AiReview }> = ({ review }) => (
  <div className="space-y-2 rounded-xl border border-border bg-background p-3 text-sm">
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        {review.engine === "gemini" ? "AI review" : "Automated check"}
      </span>
      <span className="text-xs tabular-nums text-muted">
        {review.score}/100 · {REC_LABEL[review.recommendation]}
      </span>
    </div>
    <p className="text-xs text-muted">{review.summary}</p>
    {review.security_issues.length > 0 && (
      <ul className="list-disc pl-5 text-xs text-danger">
        {review.security_issues.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    )}
    {review.findings.length > 0 && (
      <ul className="list-disc pl-5 text-xs text-muted">
        {review.findings.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    )}
  </div>
);

/** Hired freelancer uploads their code as a zip; it is AI-reviewed and sent to the owner. */
export const SubmitWorkCard: React.FC<SubmitWorkCardProps> = ({ projectId, projectTitle }) => {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [commitMessage, setCommitMessage] = useState("");

  const { data: submissions = [], isLoading } = useQuery<SubmissionRecord[]>({
    queryKey: ["submissions", projectId],
    queryFn: () => projectApi.getSubmissions(projectId),
    refetchInterval: 30_000,
  });
  const latest = submissions[0];
  const pending = latest?.status === "in_review";

  const { data: latestReview } = useQuery({
    queryKey: ["submission-review", latest?.id],
    queryFn: () => projectApi.getSubmissionReview(latest!.id),
    enabled: Boolean(latest?.id),
  });

  const upload = useMutation({
    mutationFn: () =>
      projectApi.uploadSubmissionZip(projectId, {
        file: file!,
        title: title.trim() || `Delivery for ${projectTitle}`,
        summary: summary.trim(),
        commitMessage: commitMessage.trim() || undefined,
      }),
    onSuccess: async () => {
      toast.success("Code submitted. The AI review is attached and the owner has been asked to review.");
      setFile(null);
      setTitle("");
      setSummary("");
      setCommitMessage("");
      await queryClient.invalidateQueries({ queryKey: ["submissions", projectId] });
      await queryClient.invalidateQueries({ queryKey: ["submission-review"] });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not upload your code."),
  });

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".zip")) return toast.error("Choose a .zip file.");
    if (f.size > MAX_MB * 1024 * 1024) return toast.error(`The zip must be ${MAX_MB} MB or smaller.`);
    setFile(f);
  };

  const canSubmit = Boolean(file) && summary.trim().length >= 5 && !upload.isPending;
  const field =
    "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <Card id="submit-work" className="rounded-2xl border-border bg-card shadow-sm">
      <CardHeader className="pb-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Send className="h-4 w-4" aria-hidden="true" /> Submit project
        </h2>
        <p className="text-xs text-muted">
          Upload your code as a .zip. It is reviewed by AI, then the owner opens and merges a pull request and
          approves your work. Payment is released to your dashboard on approval.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isLoading && latest && (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3 text-sm">
            {latest.status === "approved" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-success" aria-hidden="true" />
            ) : latest.status === "changes_requested" ? (
              <RotateCcw className="mt-0.5 h-4 w-4 text-warning" aria-hidden="true" />
            ) : (
              <Clock className="mt-0.5 h-4 w-4 text-muted" aria-hidden="true" />
            )}
            <div>
              <p className="font-medium text-foreground">
                {latest.status === "approved"
                  ? "Approved. Payment has been released to your dashboard."
                  : latest.status === "changes_requested"
                    ? "The owner requested changes. Upload a new zip."
                    : "Waiting for the owner's review"}
              </p>
              <p className="text-xs text-muted">
                {latestReview ? `${latestReview.filename} · ${latestReview.fileCount} files · ` : ""}
                {latest.summary}
              </p>
            </div>
          </div>
        )}
        {latestReview?.review && <AiReviewSummary review={latestReview.review} />}

        {!pending && latest?.status !== "approved" && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) upload.mutate();
            }}
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pick(e.dataTransfer.files?.[0]);
              }}
              className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-background px-4 py-6 text-center hover:border-ring"
              aria-label="Choose zip file"
            >
              {file ? (
                <>
                  <FileArchive className="h-6 w-6 text-foreground" aria-hidden="true" />
                  <span className="text-sm font-medium text-foreground">{file.name}</span>
                  <span className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB · click to change</span>
                </>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-muted" aria-hidden="true" />
                  <span className="text-sm font-medium text-foreground">Drop your project .zip here or click to choose</span>
                  <span className="text-xs text-muted">Up to {MAX_MB} MB. Leave out node_modules and build folders.</span>
                </>
              )}
              <input
                ref={inputRef}
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                onChange={(e) => pick(e.target.files?.[0])}
              />
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">Title</span>
              <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Delivery for ${projectTitle}`} maxLength={200} />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">What did you do? *</span>
              <textarea className={`${field} min-h-[72px]`} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Describe the fix and how you tested it" required minLength={5} maxLength={5000} />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">Commit message (optional)</span>
              <input className={field} value={commitMessage} onChange={(e) => setCommitMessage(e.target.value)} placeholder="Fix duplicate webhook retries" maxLength={500} />
            </label>
            <Button type="submit" variant="primary" disabled={!canSubmit} className="rounded-xl">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {upload.isPending ? "Uploading and reviewing…" : "Submit project"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
