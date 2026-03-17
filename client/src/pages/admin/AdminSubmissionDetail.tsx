import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiGithub, FiExternalLink, FiCheck, FiRotateCw, FiChevronDown, FiChevronRight, FiFolder, FiFile, FiAlertOctagon, FiAlertTriangle, FiInfo, FiStar, FiCalendar, FiPaperclip, FiDownload } from 'react-icons/fi';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { taskService } from '@/api/taskService';
import { TechStackChip } from '@/components/common/TechStackChip';
import { formatDateTime } from '@/utils/formatDate';
import { Task, Submission, BackendReview } from '@/types';
import { useDemoStore } from '@/store/demoStore';
import { dummyReview, dummyPreviousAttempts } from '@/data/dummyData';
import { safeFixed, openDataUrl } from '@/lib/utils';

const scoreColor = (score: number) => {
  if (score >= 7) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 4) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const scoreBg = (score: number) => {
  if (score >= 7) return 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800';
  if (score >= 4) return 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800';
  return 'bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800';
};

const statusLabel = (status: string) => {
  switch (status) {
    case 'pending': return 'Pending';
    case 'reviewing': return 'Reviewing';
    case 'reviewed': return 'Reviewed';
    case 'accepted': return 'Accepted';
    case 'changes_requested': return 'Changes Requested';
    case 'failed': return 'Failed';
    default: return status;
  }
};

const statusColor = (status: string) => {
  switch (status) {
    case 'reviewed':
    case 'accepted':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400';
    case 'pending':
    case 'reviewing':
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400';
    case 'changes_requested':
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400';
    case 'failed':
      return 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

const severityColors: Record<string, string> = {
  critical: 'border-l-red-500',
  warning: 'border-l-amber-500',
  suggestion: 'border-l-blue-500',
  praise: 'border-l-emerald-500',
};

const severityIcons: Record<string, JSX.Element> = {
  critical: <FiAlertOctagon className="h-4 w-4 text-red-500" />,
  warning: <FiAlertTriangle className="h-4 w-4 text-amber-500" />,
  suggestion: <FiInfo className="h-4 w-4 text-blue-500" />,
  praise: <FiStar className="h-4 w-4 text-emerald-500" />,
};

const severityLabels: Record<string, string> = {
  critical: 'Critical',
  warning: 'Warning',
  suggestion: 'Suggestion',
  praise: 'Praise',
};

const severityPriority: Record<string, number> = {
  critical: 0, warning: 1, suggestion: 2, praise: 3,
};

const severityDotColors: Record<string, string> = {
  critical: 'bg-red-500', warning: 'bg-amber-500',
  suggestion: 'bg-blue-500', praise: 'bg-emerald-500',
};

interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  children: TreeNode[];
  commentCount: number;
  worstSeverity: string;
}

function buildFileTree(commentsByFile: Record<string, any[]>): TreeNode[] {
  const root: TreeNode[] = [];

  for (const [filepath, comments] of Object.entries(commentsByFile)) {
    const parts = filepath.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const currentPath = parts.slice(0, i + 1).join('/');

      let existing = current.find(n => n.name === part);
      if (!existing) {
        existing = { name: part, path: currentPath, isDir: !isLast, children: [], commentCount: 0, worstSeverity: '' };
        current.push(existing);
      }

      if (isLast) {
        existing.commentCount = comments.length;
        existing.worstSeverity = comments.reduce((worst: string, c: any) => {
          if (!worst) return c.severity;
          return (severityPriority[c.severity] ?? 99) < (severityPriority[worst] ?? 99) ? c.severity : worst;
        }, '');
      }

      current = existing.children;
    }
  }

  function propagate(nodes: TreeNode[]): { count: number; worst: string } {
    let totalCount = 0;
    let worstSev = '';
    for (const node of nodes) {
      if (node.isDir) {
        const { count, worst } = propagate(node.children);
        node.commentCount = count;
        node.worstSeverity = worst;
        totalCount += count;
      } else {
        totalCount += node.commentCount;
      }
      if (node.worstSeverity && (!worstSev || (severityPriority[node.worstSeverity] ?? 99) < (severityPriority[worstSev] ?? 99))) {
        worstSev = node.worstSeverity;
      }
    }
    return { count: totalCount, worst: worstSev };
  }
  propagate(root);

  function sortTree(nodes: TreeNode[]) {
    nodes.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach(n => sortTree(n.children));
  }
  sortTree(root);

  return root;
}

const AdminSubmissionDetail = () => {
  const { taskId, submissionId } = useParams();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();

  const [task, setTask] = useState<Task | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [review, setReview] = useState<BackendReview | null>(null);
  const [previousAttempts, setPreviousAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Verdict state
  const [verdictNote, setVerdictNote] = useState('');
  const [verdictSubmitting, setVerdictSubmitting] = useState(false);
  const [confirmVerdict, setConfirmVerdict] = useState<'accepted' | 'changes_requested' | null>(null);
  const [scoreOverride, setScoreOverride] = useState('');

  // Collapsible state
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>({});
  const [attemptsOpen, setAttemptsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [collapsedDirs, setCollapsedDirs] = useState<Record<string, boolean>>({});

  // Polling ref
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!taskId || !submissionId) return;
      try {
        const [taskResult, subResult] = await Promise.all([
          taskService.getById(taskId),
          taskService.getSubmission(submissionId),
        ]);
        setTask(taskResult.task);
        setSubmission(subResult.submission);
        setReview(subResult.review);
        setPreviousAttempts(subResult.previousAttempts || []);
      } catch {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [taskId, submissionId]);

  // Poll for review completion when status is pending/reviewing
  useEffect(() => {
    const needsPolling =
      submission &&
      !review &&
      (submission.status === 'pending' || submission.status === 'reviewing');

    if (!needsPolling || !submissionId) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }

    pollingRef.current = setInterval(async () => {
      try {
        const result = await taskService.getSubmission(submissionId);
        setSubmission(result.submission);
        if (result.review) {
          setReview(result.review);
        }
      } catch {
        // ignore polling errors
      }
    }, 5000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [submissionId, submission?.status, review]);

  const handleSetVerdict = async (type: 'accepted' | 'changes_requested') => {
    if (!submissionId) return;
    setVerdictSubmitting(true);
    try {
      const parsedScore = scoreOverride ? parseFloat(scoreOverride) : undefined;
      const validScore = parsedScore != null && !isNaN(parsedScore) && parsedScore >= 0 && parsedScore <= 10 ? parsedScore : undefined;
      await taskService.setVerdict(submissionId, type, verdictNote || undefined, validScore);
      setSubmission((prev) =>
        prev ? { ...prev, mentorVerdict: type, mentorNote: verdictNote || null } : prev
      );
      setConfirmVerdict(null);
      setVerdictNote('');
      setScoreOverride('');
    } catch {
      // handle error
    } finally {
      setVerdictSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Back button */}
        <div className="h-8 w-28 bg-muted-foreground/10 rounded animate-pulse -ml-2" />

        {/* Submission Header Card */}
        <Card className="overflow-hidden">
          <CardContent className="px-6 pt-5 pb-0 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-6 w-64 bg-muted-foreground/15 rounded animate-pulse" />
                <div className="h-4 w-[400px] max-w-full bg-muted-foreground/10 rounded animate-pulse" />
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="rounded-xl border px-5 py-3 w-24 h-[72px] bg-muted-foreground/8 animate-pulse" />
                <div className="h-7 w-24 bg-muted-foreground/10 rounded-full animate-pulse" />
              </div>
            </div>
            <div className="flex items-center gap-4 flex-wrap bg-muted/40 -mx-6 px-6 py-3 border-t">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 bg-muted-foreground/10 rounded-full animate-pulse" />
                <div className="space-y-1">
                  <div className="h-3.5 w-24 bg-muted-foreground/10 rounded animate-pulse" />
                  <div className="h-2.5 w-16 bg-muted-foreground/8 rounded animate-pulse" />
                </div>
              </div>
              <div className="h-3.5 w-36 bg-muted-foreground/10 rounded animate-pulse" />
              <div className="h-3.5 w-44 bg-muted-foreground/10 rounded animate-pulse" />
              <div className="flex gap-1.5 ml-auto">
                <div className="h-5 w-16 bg-muted-foreground/10 rounded-md animate-pulse" />
                <div className="h-5 w-14 bg-muted-foreground/10 rounded-md animate-pulse" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Review Summary skeleton */}
        <Card>
          <CardContent className="px-6 py-5 space-y-5">
            <div>
              <div className="h-5 w-40 bg-muted-foreground/15 rounded animate-pulse mb-3" />
              <div className="space-y-2">
                <div className="h-4 w-full bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-4 w-5/6 bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-4 w-3/4 bg-muted-foreground/10 rounded animate-pulse" />
              </div>
            </div>
            <div>
              <div className="h-4 w-32 bg-muted-foreground/15 rounded animate-pulse mb-3" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-lg border p-4 animate-pulse">
                    <div className="h-3 w-20 bg-muted-foreground/10 rounded mb-2" />
                    <div className="h-6 w-12 bg-muted-foreground/15 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!task || !submission) {
    return (
      <div className="text-center py-12">
        <p className="text-[15px] text-muted-foreground">Submission not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    );
  }

  const effectiveReview = review || (isDemoMode ? dummyReview : null);
  const effectiveAttempts = previousAttempts.length > 0 ? previousAttempts : (isDemoMode ? dummyPreviousAttempts : []);

  const toggleFile = (filename: string) => {
    setExpandedFiles((prev) => ({ ...prev, [filename]: !prev[filename] }));
  };

  const isFileExpanded = (filename: string) => {
    return expandedFiles[filename] === true; // default collapsed
  };

  const reviewReady = !!effectiveReview || submission.status === 'reviewed' || submission.status === 'failed';

  const commentsByFile = effectiveReview?.comments?.reduce((acc, comment) => {
    const file = comment.filename || 'Unknown File';
    if (!acc[file]) acc[file] = [];
    acc[file].push(comment);
    return acc;
  }, {} as Record<string, typeof effectiveReview.comments>) || {};

  const severityCounts = effectiveReview?.comments?.reduce((acc, c) => {
    acc[c.severity] = (acc[c.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 text-[15px] text-muted-foreground -ml-2"
        onClick={() => navigate(`/admin/tasks/${taskId}`)}
      >
        <FiArrowLeft className="h-4 w-4" /> Back to Task
      </Button>

      {/* Submission Header Card */}
      <Card className="overflow-hidden">
        <CardContent className="px-6 pt-5 pb-0 space-y-3">
          {/* Top row: title + status + score */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="text-[20px] font-bold tracking-tight">{task.title}</h1>
              {task.description && (
                <p className="text-[14px] text-muted-foreground leading-relaxed line-clamp-2">
                  {task.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {effectiveReview && (
                <div className="flex items-center gap-2">
                  {submission.mentorScoreOverride != null && (
                    <div className={`rounded-xl border px-4 py-3 text-center ${scoreBg(submission.mentorScoreOverride)}`}>
                      <p className={`text-3xl font-bold tabular-nums ${scoreColor(submission.mentorScoreOverride)}`}>
                        {safeFixed(submission.mentorScoreOverride)}
                      </p>
                      <p className="text-[12px] text-muted-foreground font-medium">Final Score</p>
                    </div>
                  )}
                  <div className={`rounded-xl border px-4 py-3 text-center ${submission.mentorScoreOverride != null ? 'opacity-50' : ''} ${scoreBg(effectiveReview.overallScore)}`}>
                    <p className={`text-3xl font-bold tabular-nums ${scoreColor(effectiveReview.overallScore)}`}>
                      {safeFixed(effectiveReview.overallScore)}
                    </p>
                    <p className="text-[12px] text-muted-foreground font-medium">{submission.mentorScoreOverride != null ? 'AI Score' : 'Overall Score'}</p>
                  </div>
                </div>
              )}
              {!effectiveReview && (
                submission.mentorVerdict ? (
                  <Badge className={`text-[13px] border-0 px-3 py-1 ${statusColor(submission.mentorVerdict)}`}>
                    {submission.mentorVerdict === 'accepted' ? 'Accepted' : 'Changes Requested'}
                  </Badge>
                ) : (
                  <Badge className={`text-[13px] border-0 px-3 py-1 ${statusColor(submission.status)}`}>
                    {statusLabel(submission.status)}
                  </Badge>
                )
              )}
              {effectiveReview && (
                submission.mentorVerdict ? (
                  <Badge className={`text-[13px] border-0 px-3 py-1 ${statusColor(submission.mentorVerdict)}`}>
                    {submission.mentorVerdict === 'accepted' ? 'Accepted' : 'Changes Requested'}
                  </Badge>
                ) : (
                  <Badge className={`text-[13px] border-0 px-3 py-1 ${statusColor(submission.status)}`}>
                    {statusLabel(submission.status)}
                  </Badge>
                )
              )}
            </div>
          </div>

          {/* Info bar */}
          <div className="flex items-center gap-4 flex-wrap bg-muted/40 -mx-6 px-6 py-3 border-t">
            <div className="flex items-center gap-2">
              <Avatar className="h-7 w-7">
                <AvatarImage src={submission.internAvatarUrl} />
                <AvatarFallback className="text-[11px] bg-muted">
                  {(submission.internName || submission.internLogin || '?').charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="leading-tight">
                <p className="text-[13px] font-medium text-foreground">
                  {submission.internName || submission.internLogin || 'Unknown'}
                </p>
                <p className="text-[11px] text-muted-foreground">Attempt #{submission.attempt}</p>
              </div>
            </div>
            {submission.submittedAt && (
              <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <FiCalendar className="h-3.5 w-3.5" />
                {formatDateTime(submission.submittedAt)}
              </div>
            )}
            <a
              href={submission.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <FiGithub className="h-3.5 w-3.5" />
              <span className="truncate max-w-[240px]">{submission.repoUrl.replace('https://github.com/', '')}</span>
              <FiExternalLink className="h-3 w-3" />
            </a>
            {task.techStacks.length > 0 && (
              <div className="flex gap-1.5 flex-wrap ml-auto">
                {task.techStacks.map((tech) => (
                  <TechStackChip key={tech} tech={tech} />
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Task Attachments */}
      {task.attachments && task.attachments.length > 0 && (
        <Card>
          <CardContent className="px-6 py-4">
            <div className="flex items-center gap-2 mb-3">
              <FiPaperclip className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-[15px] font-semibold">Task Attachments</h3>
              <Badge variant="secondary" className="text-xs text-muted-foreground">{task.attachments.length}</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {task.attachments.map((file, i) => (
                <div
                  key={i}
                  onClick={() => openDataUrl(file.url, file.name)}
                  className="group relative border rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-muted/20 cursor-pointer"
                >
                  {file.type.startsWith('image/') ? (
                    <img src={file.url} alt={file.name} className="w-full h-28 object-cover" />
                  ) : (
                    <div className="w-full h-28 flex items-center justify-center bg-muted/40">
                      <FiPaperclip className="h-8 w-8 text-muted-foreground/50" />
                    </div>
                  )}
                  <div className="px-2 py-1.5 flex items-center gap-1.5">
                    <p className="text-[12px] truncate flex-1">{file.name}</p>
                    <FiDownload className="h-3 w-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Submission Media */}
      {submission.media && submission.media.length > 0 && (
        <Card>
          <CardContent className="px-6 py-4">
            <div className="flex items-center gap-2 mb-3">
              <FiPaperclip className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-[15px] font-semibold">Submission Attachments</h3>
              <Badge variant="secondary" className="text-xs text-muted-foreground">{submission.media.length}</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {submission.media.map((file, i) => (
                <div
                  key={i}
                  onClick={() => openDataUrl(file.url, file.name)}
                  className="group relative border rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-muted/20 cursor-pointer"
                >
                  {file.type.startsWith('image/') ? (
                    <img src={file.url} alt={file.name} className="w-full h-28 object-cover" />
                  ) : (
                    <div className="w-full h-28 flex items-center justify-center bg-muted/40">
                      <FiPaperclip className="h-8 w-8 text-muted-foreground/50" />
                    </div>
                  )}
                  <div className="px-2 py-1.5 flex items-center gap-1.5">
                    <p className="text-[12px] truncate flex-1">{file.name}</p>
                    <FiDownload className="h-3 w-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Verdict Actions */}
      {reviewReady && !submission.mentorVerdict && (
        <Card>
          <CardContent className="px-6 py-4 space-y-3">
            <div className="flex items-center gap-3">
              {!confirmVerdict && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmVerdict('accepted')}
                    className="gap-1.5 h-8 text-[13px]"
                  >
                    <FiCheck className="h-3.5 w-3.5 text-emerald-600" /> Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmVerdict('changes_requested')}
                    className="gap-1.5 h-8 text-[13px]"
                  >
                    <FiRotateCw className="h-3.5 w-3.5 text-amber-600" /> Request Changes
                  </Button>
                </>
              )}
              {confirmVerdict && (
                <>
                  <span className="text-[13px] text-muted-foreground">
                    {confirmVerdict === 'accepted' ? 'Accept this submission?' : 'Request changes?'}
                  </span>
                  <div className="flex items-center gap-2 ml-auto">
                    <Button size="sm" variant="ghost" onClick={() => setConfirmVerdict(null)} disabled={verdictSubmitting} className="h-7 text-[13px]">
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant={confirmVerdict === 'accepted' ? 'default' : 'destructive'}
                      onClick={() => handleSetVerdict(confirmVerdict)}
                      disabled={verdictSubmitting}
                      className="gap-1.5 h-7 text-[13px]"
                    >
                      {verdictSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      Confirm
                    </Button>
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <label className="text-[13px] font-medium text-muted-foreground whitespace-nowrap">Override Score</label>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  placeholder="0-10"
                  value={scoreOverride}
                  onChange={(e) => setScoreOverride(e.target.value)}
                  className="w-20 h-8 text-[13px]"
                />
              </div>
              <Textarea
                placeholder="Add a note for the intern (optional)..."
                value={verdictNote}
                onChange={(e) => setVerdictNote(e.target.value)}
                rows={2}
                className="text-[13px] resize-none flex-1"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mentor note display */}
      {submission.mentorNote && (
        <Card>
          <CardContent className="px-6 py-3">
            <p className="text-[13px] text-muted-foreground">
              <span className="font-medium">Note:</span> {submission.mentorNote}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Review Content */}
      {effectiveReview ? (
        <div className="space-y-6">
          {/* AI Summary */}
          <Card>
            <CardContent className="px-6 py-5 space-y-5">
              <div>
                <h3 className="text-[16px] font-semibold mb-2">AI Review Summary</h3>
                <p className="text-[15px] text-muted-foreground leading-relaxed">{effectiveReview.summary}</p>
              </div>

              {/* Category Scores */}
              {effectiveReview.categoryScores && (
                <div>
                  <h4 className="text-[14px] font-semibold mb-3">Category Scores</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(effectiveReview.categoryScores).map(([cat, data]) => (
                      <div key={cat} className={`rounded-lg border p-4 ${scoreBg(data.score)}`}>
                        <p className="text-[13px] text-muted-foreground capitalize mb-1">
                          {cat.replace(/_/g, ' ')}
                        </p>
                        <p className={`text-xl font-bold tabular-nums ${scoreColor(data.score)}`}>
                          {data.score}/10
                        </p>
                        {data.remarks && (
                          <p className="text-[12px] text-muted-foreground mt-1 line-clamp-2">{data.remarks}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Findings */}
              {effectiveReview.keyFindings && effectiveReview.keyFindings.length > 0 && (
                <div>
                  <h4 className="text-[14px] font-semibold mb-2">Key Findings</h4>
                  <ul className="space-y-1.5">
                    {effectiveReview.keyFindings.map((finding, i) => (
                      <li key={i} className="text-[15px] text-muted-foreground flex gap-2">
                        <span className="shrink-0 text-foreground">&bull;</span>
                        <span>{finding}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Inline Code Comments */}
          {effectiveReview.comments && effectiveReview.comments.length > 0 && (() => {
            const tree = buildFileTree(commentsByFile);
            const fileList = Object.keys(commentsByFile);
            const activeFile = selectedFile && commentsByFile[selectedFile] ? selectedFile : fileList[0] || null;
            const activeComments = activeFile ? commentsByFile[activeFile] || [] : [];

            const renderTreeNode = (node: TreeNode, depth: number = 0): JSX.Element => {
              if (node.isDir) {
                const isCollapsed = collapsedDirs[node.path] === true;
                return (
                  <div key={node.path}>
                    <div
                      className="flex items-center gap-1.5 py-1.5 px-2 cursor-pointer hover:bg-muted/60 rounded text-[13px] select-none"
                      style={{ paddingLeft: `${depth * 12 + 8}px` }}
                      onClick={() => setCollapsedDirs(prev => ({ ...prev, [node.path]: !isCollapsed }))}
                    >
                      {isCollapsed
                        ? <FiChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        : <FiChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      }
                      <FiFolder className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span className="truncate font-medium">{node.name}</span>
                      <span className="ml-auto text-[11px] text-muted-foreground shrink-0">{node.commentCount}</span>
                    </div>
                    {!isCollapsed && node.children.map(child => renderTreeNode(child, depth + 1))}
                  </div>
                );
              }

              const isActive = activeFile === node.path;
              return (
                <div
                  key={node.path}
                  className={`flex items-center gap-1.5 py-1.5 px-2 cursor-pointer rounded text-[13px] select-none transition-colors ${
                    isActive ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted/60'
                  }`}
                  style={{ paddingLeft: `${depth * 12 + 8}px` }}
                  onClick={() => setSelectedFile(node.path)}
                >
                  <span className="w-3.5 shrink-0" />
                  <FiFile className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{node.name}</span>
                  <div className="ml-auto flex items-center gap-1.5 shrink-0">
                    {node.worstSeverity && (
                      <span className={`h-2 w-2 rounded-full ${severityDotColors[node.worstSeverity] || 'bg-muted'}`} />
                    )}
                    <span className="text-[11px] text-muted-foreground">{node.commentCount}</span>
                  </div>
                </div>
              );
            };

            return (
              <Card>
                <CardContent className="px-6 py-5 space-y-0">
                  {/* Section header */}
                  <div
                    className="flex items-center justify-between cursor-pointer select-none py-1"
                    onClick={() => setCommentsOpen(!commentsOpen)}
                  >
                    <div className="flex items-center gap-2">
                      {commentsOpen
                        ? <FiChevronDown className="h-5 w-5 text-muted-foreground" />
                        : <FiChevronRight className="h-5 w-5 text-muted-foreground" />
                      }
                      <h3 className="text-[16px] font-semibold">
                        Inline Code Comments
                        <Badge variant="secondary" className="ml-2 text-xs text-muted-foreground">
                          {effectiveReview.comments.length}
                        </Badge>
                      </h3>
                    </div>
                    <div className="flex items-center gap-3">
                      {Object.entries(severityCounts).map(([severity, count]) => (
                        <div key={severity} className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                          <span>{severityIcons[severity]}</span>
                          <span>{count} {severityLabels[severity]}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Two-panel layout */}
                  {commentsOpen && (
                    <div className="flex border rounded-lg mt-4 overflow-hidden" style={{ minHeight: '400px' }}>
                      {/* File tree sidebar */}
                      <div className="w-64 shrink-0 border-r bg-muted/20 overflow-y-auto py-2">
                        {tree.map(node => renderTreeNode(node))}
                      </div>

                      {/* Comments panel */}
                      <div className="flex-1 overflow-y-auto p-4 space-y-2">
                        {activeFile && (
                          <div className="mb-3">
                            <span className="text-[14px] font-mono font-medium text-foreground">{activeFile}</span>
                          </div>
                        )}
                        {activeComments.map((comment, i) => (
                          <div
                            key={i}
                            className={`rounded-lg border border-l-4 ${severityColors[comment.severity] || 'border-l-muted'} p-4`}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-[14px]">{severityIcons[comment.severity]}</span>
                              <Badge variant="outline" className="text-[11px] font-normal capitalize">
                                {comment.severity}
                              </Badge>
                              <span className="text-[13px] font-mono text-muted-foreground">
                                Line {comment.line}
                              </span>
                              {comment.category && (
                                <Badge variant="secondary" className="text-[11px] font-normal">
                                  {comment.category}
                                </Badge>
                              )}
                            </div>

                            {comment.codeSnippet && comment.codeSnippet.length > 0 && (
                              <div className="bg-muted/50 rounded-md p-3 mb-2 font-mono text-[13px] overflow-x-auto">
                                {comment.codeSnippet.map((line, j) => (
                                  <div
                                    key={j}
                                    className={`flex gap-3 ${
                                      line.isTarget ? 'bg-amber-100/50 dark:bg-amber-950/30 -mx-3 px-3 py-0.5' : ''
                                    }`}
                                  >
                                    <span className="text-muted-foreground/50 select-none w-8 text-right shrink-0">
                                      {line.lineNumber}
                                    </span>
                                    <span className="whitespace-pre">{line.text}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            <p className="text-[14px] text-foreground leading-relaxed">
                              {comment.comment}
                            </p>
                          </div>
                        ))}
                        {!activeFile && (
                          <p className="text-[14px] text-muted-foreground text-center py-8">Select a file to view comments</p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })()}

          {/* Summary file link */}
          {effectiveReview.summaryFileUrl && (
            <a
              href={review.summaryFileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-[14px] text-foreground hover:underline"
            >
              View full review on GitHub
              <FiExternalLink className="h-4 w-4 text-muted-foreground" />
            </a>
          )}
        </div>
      ) : submission.status === 'pending' || submission.status === 'reviewing' ? (
        <Card className="bg-gray-50/80 dark:bg-gray-900/40 border-gray-200/80 dark:border-gray-700/40">
          <CardContent className="px-6 py-16 flex flex-col items-center justify-center">
            {/* Animated AI analysis indicator */}
            <div className="relative h-24 w-24 mb-6">
              {/* Outer ring */}
              <div className="absolute inset-0 rounded-full border-2 border-gray-200 dark:border-gray-700" />
              {/* Middle ring */}
              <div className="absolute inset-2 rounded-full border-2 border-gray-200/60 dark:border-gray-700/60" />
              {/* Core circle */}
              <div className="absolute inset-5 rounded-full bg-blue-200/60 dark:bg-blue-800/40" />
              {/* Orbiting dots */}
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
                <div className="absolute top-1/2 left-1 h-3 w-3 -translate-y-1/2 rounded-full bg-blue-400 dark:bg-blue-500" />
              </div>
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s', animationDirection: 'reverse' }}>
                <div className="absolute bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-blue-500 dark:bg-blue-400" />
              </div>
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '5s' }}>
                <div className="absolute top-0 right-3 h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-300" />
              </div>
            </div>
            <p className="text-[16px] font-semibold text-foreground">AI is analysing Task</p>
            <p className="text-[14px] text-muted-foreground mt-1">Analysis will appear here once complete</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="px-6 py-8 text-center">
            <p className="text-[15px] text-muted-foreground">No review data available for this submission.</p>
          </CardContent>
        </Card>
      )}

      {/* Previous Attempts */}
      {effectiveAttempts.length > 0 && (
        <Card>
          <CardContent className="px-6 py-4 space-y-0">
            <div
              className="flex items-center gap-2 cursor-pointer select-none py-1"
              onClick={() => setAttemptsOpen(!attemptsOpen)}
            >
              {attemptsOpen ? (
                <FiChevronDown className="h-5 w-5 text-muted-foreground" />
              ) : (
                <FiChevronRight className="h-5 w-5 text-muted-foreground" />
              )}
              <h3 className="text-[16px] font-semibold">
                Previous Attempts
                <Badge variant="secondary" className="ml-2 text-xs text-muted-foreground">
                  {effectiveAttempts.length}
                </Badge>
              </h3>
            </div>

            {attemptsOpen && (
              <div className="space-y-1.5 pt-3">
                {effectiveAttempts.map((attempt, i) => {
                  const sub = attempt.submission;
                  const rev = attempt.review;
                  const score = rev?.overallScore;
                  const status = sub?.mentorVerdict || sub?.status || 'unknown';
                  return (
                    <div
                      key={sub?.id || i}
                      className="flex items-center gap-4 px-4 py-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => {
                        if (sub?.id && taskId) {
                          navigate(`/admin/tasks/${taskId}/submissions/${sub.id}`);
                        }
                      }}
                    >
                      <span className="text-[14px] font-medium text-muted-foreground shrink-0">
                        Attempt #{sub?.attempt || i + 1}
                      </span>
                      {score != null && (
                        <span className={`text-[15px] font-bold tabular-nums ${scoreColor(score)}`}>
                          {safeFixed(score)}/10
                        </span>
                      )}
                      <Badge className={`text-[12px] border-0 ${statusColor(status)}`}>
                        {statusLabel(status)}
                      </Badge>
                      {sub?.submittedAt && (
                        <span className="text-[13px] text-muted-foreground ml-auto">
                          {formatDateTime(sub.submittedAt)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

    </div>
  );
};

export default AdminSubmissionDetail;
