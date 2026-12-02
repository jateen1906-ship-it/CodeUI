import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { projectApi } from "../../services/project/api";
import type { SubmissionRecord } from "../../services/project/types";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface SubmitWorkCardProps {
  projectId: string;
  projectTitle: string;
}

/** Lets the hired freelancer hand work to the owner for review, and shows the review outcome. */
export const SubmitWorkCard: React.FC<SubmitWorkCardProps> = ({ projectId, projectTitle }) => {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [files, setFiles] = useState("");
  const [commitSha, setCommitSha] = useState("");
  const [notes, setNotes] = useState("");

  const { data: submissions = [], isLoading } = useQuery<SubmissionRecord[]>({
    queryKey: ["submissions", projectId],
    queryFn: () => projectApi.getSubmissions(projectId),
    refetchInterval: 30_000,
  });
  const latest = submissions[0];
  const pending = latest?.status === "in_review";

  const submit = useMutation({
    mutationFn: () =>
      projectApi.submitProject(projectId, {
        title: title.trim() || `Delivery for ${projectTitle}`,
        summary: summary.trim(),
        filesModified: files,
        commitSha: commitSha.trim() || undefined,
        testResultStatus: "PASSED",
        reviewerNotes: notes.trim(),
      }),
    onSuccess: async () => {
      toast.success("Submitted. The project owner has been asked to review your work.");
      setTitle("");
      setSummary("");
      setFiles("");
      setCommitSha("");
      setNotes("");
      await queryClient.invalidateQueries({ queryKey: ["submissions", projectId] });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not submit your work."),
  });

  const canSubmit = summary.trim().length >= 5 && !submit.isPending;
  const field =
    "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <Card id="submit-work" className="rounded-2xl border-border bg-card shadow-sm">
      <CardHeader className="pb-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Send className="h-4 w-4" aria-hidden="true" /> Submit for review
        </h2>
        <p className="text-xs text-muted">
          When your work is ready, send it to the project owner. They review it and release payment on approval.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? null : latest ? (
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
                  ? "Approved by the owner"
                  : latest.status === "changes_requested"
                    ? "Owner requested changes. Update your work and submit again."
                    : "Waiting for the owner's review"}
              </p>
              <p className="text-xs text-muted">{latest.summary}</p>
            </div>
          </div>
        ) : null}

        {!pending && latest?.status !== "approved" && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) submit.mutate();
            }}
          >
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">Title</span>
              <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Delivery for ${projectTitle}`} maxLength={200} />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">What did you do? *</span>
              <textarea className={`${field} min-h-[84px]`} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Describe the fix and how you tested it" required minLength={5} maxLength={5000} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-foreground">Files changed (one per line)</span>
                <textarea className={`${field} min-h-[64px] font-mono text-xs`} value={files} onChange={(e) => setFiles(e.target.value)} placeholder="src/payments/webhook.ts" />
              </label>
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-foreground">Commit SHA</span>
                  <input className={`${field} font-mono text-xs`} value={commitSha} onChange={(e) => setCommitSha(e.target.value)} placeholder="optional" maxLength={64} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-foreground">Notes for the owner</span>
                  <input className={field} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="optional" />
                </label>
              </div>
            </div>
            <Button type="submit" variant="primary" disabled={!canSubmit} className="rounded-xl">
              <Send className="h-4 w-4" aria-hidden="true" />
              {submit.isPending ? "Submitting…" : "Submit for review"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
