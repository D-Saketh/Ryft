import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiGithub, FiExternalLink, FiChevronDown, FiChevronRight, FiFolder, FiFile, FiAlertOctagon, FiAlertTriangle, FiInfo, FiStar, FiCalendar, FiUpload, FiPaperclip, FiDownload } from 'react-icons/fi';
import { openDataUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { taskService } from '@/api/taskService';
import { TechStackChip } from '@/components/common/TechStackChip';
import { formatDateTime } from '@/utils/formatDate';
import { Task, Submission, BackendReview } from '@/types';
import { useDemoStore } from '@/store/demoStore';
import { dummyReview } from '@/data/dummyData';

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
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

interface SubmissionWithReview extends Submission {
  review?: BackendReview | null;
  previousAttempts?: any[];
}

const EmployeeTaskDetail = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [task, setTask] = useState<Task | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionWithReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSubmission, setExpandedSubmission] = useState<string | null>(null);
  const [commentsOpen, setCommentsOpen] = useState<Record<string, boolean>>({});
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>({});
  const [selectedFiles, setSelectedFiles] = useState<Record<string, string>>({});
  const [collapsedDirs, setCollapsedDirs] = useState<Record<string, boolean>>({});

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadData = async (isPolling = false) => {
    if (!taskId) return;
    try {
      const { task: t, submissions: subs } = await taskService.getById(taskId);
      setTask(t);

      const enriched = await Promise.all(
        subs.map(async (sub) => {
          if (sub.reviewId) {
            try {
              const detail = await taskService.getSubmission(sub.id);
              return { ...sub, review: detail.review, previousAttempts: detail.previousAttempts };
            } catch {
              return { ...sub, review: null };
            }
          }
          return { ...sub, review: null };
        })
      );

      setSubmissions(enriched.sort((a, b) => (b.attempt || 0) - (a.attempt || 0)));
      if (!isPolling && enriched.length > 0) {
        setExpandedSubmission(enriched[0].id);
      }
    } catch {
      // Task not found
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [taskId]);

  // 5s polling when any submission is pending/reviewing
  useEffect(() => {
    const hasPending = submissions.some(s => s.status === 'pending' || s.status === 'reviewing');
    if (!hasPending) {
      if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
      return;
    }
    pollingRef.current = setInterval(() => { loadData(true); }, 5000);
    return () => { if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; } };
  }, [submissions.map(s => s.status).join(',')]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-20 bg-muted-foreground/10 rounded animate-pulse" />
        {/* Task card skeleton */}
        <Card className="overflow-hidden">
          <CardContent className="px-6 pt-5 pb-0 space-y-3">
            <div className="space-y-2 animate-pulse">
              <div className="h-6 w-64 bg-muted-foreground/15 rounded" />
              <div className="h-4 w-full max-w-md bg-muted-foreground/10 rounded" />
            </div>
            <div className="flex items-center gap-4 bg-muted/40 -mx-6 px-6 py-3 border-t animate-pulse">
              <div className="h-3.5 w-36 bg-muted-foreground/10 rounded" />
              <div className="flex gap-1.5 ml-auto">
                <div className="h-5 w-16 bg-muted-foreground/10 rounded-full" />
                <div className="h-5 w-14 bg-muted-foreground/10 rounded-full" />
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Submission card skeletons */}
        <div className="space-y-3">
          <div className="h-5 w-28 bg-muted-foreground/15 rounded animate-pulse" />
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i} className="p-5 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-24 bg-muted-foreground/15 rounded" />
                  <div className="h-5 w-20 bg-muted-foreground/10 rounded-full" />
                </div>
                <div className="h-4 w-32 bg-muted-foreground/10 rounded" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="text-center py-12">
        <p className="text-[15px] text-muted-foreground">Task not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 text-[15px] text-muted-foreground -ml-2"
        onClick={() => navigate(-1)}
      >
        <FiArrowLeft className="h-4 w-4" /> Back
      </Button>

      {/* Task Info */}
      <Card className="overflow-hidden">
        <CardContent className="px-6 pt-5 pb-0 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <h2 className="text-[20px] font-bold tracking-tight">{task.title}</h2>
              {task.description && (
                <p className="text-[14px] text-muted-foreground leading-relaxed line-clamp-2">
                  {task.description}
                </p>
              )}
            </div>
          </div>

          {/* Info bar */}
          <div className="flex items-center gap-4 flex-wrap bg-muted/40 -mx-6 px-6 py-3 border-t">
            {task.createdAt && (
              <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <FiCalendar className="h-3.5 w-3.5" />
                {formatDateTime(typeof task.createdAt === 'string' ? task.createdAt : new Date(task.createdAt._seconds * 1000).toISOString())}
              </div>
            )}
            {task.deadline && (
              <span className="text-[13px] text-muted-foreground">
                Deadline: {new Date(task.deadline).toLocaleDateString()}
              </span>
            )}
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
              <h3 className="text-[15px] font-semibold">Attachments</h3>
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

      {/* Submissions */}
      <div className="space-y-3">
        <h3 className="text-[15px] font-semibold">
          Submissions
          {submissions.length > 0 && (
            <Badge variant="secondary" className="ml-2 text-xs text-muted-foreground">
              {submissions.length}
            </Badge>
          )}
        </h3>

        {submissions.length === 0 && (
          <Card>
            <CardContent className="py-8 flex flex-col items-center gap-3">
              <p className="text-[15px] text-muted-foreground text-center">
                No submissions yet. Submit your repository to get started.
              </p>
              <Button
                onClick={() => navigate(`/employee/submit?taskId=${taskId}`)}
                className="gap-2"
              >
                <FiUpload className="h-4 w-4" />
                Submit Repository
              </Button>
            </CardContent>
          </Card>
        )}

        {submissions.map((sub) => {
          const isExpanded = expandedSubmission === sub.id;
          const review = (sub.review || (isDemoMode ? dummyReview : null)) as BackendReview | null;

          return (
            <Card key={sub.id} className="overflow-hidden">
              <CardContent className="p-0">
                {/* Submission header - clickable */}
                <div
                  className="flex items-center justify-between gap-3 p-5 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedSubmission(isExpanded ? null : sub.id)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[14px] font-semibold text-foreground shrink-0">
                      Attempt #{sub.attempt}
                    </span>
                    {sub.mentorVerdict ? (
                      <Badge className={`text-[12px] border-0 ${
                        sub.mentorVerdict === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                      }`}>
                        {sub.mentorVerdict === 'accepted' ? 'Accepted' : 'Changes Requested'}
                      </Badge>
                    ) : (
                      <Badge className={`text-[12px] border-0 ${statusColor(sub.status)}`}>
                        {statusLabel(sub.status)}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {review && sub.mentorVerdict && review.overallScore != null && (
                      <span className={`text-[17px] font-bold tabular-nums ${scoreColor(review.overallScore)}`}>
                        {review.overallScore.toFixed(1)}
                      </span>
                    )}
                    {sub.submittedAt && (
                      <span className="text-[13px] text-muted-foreground">
                        {formatDateTime(sub.submittedAt)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Info bar with repo + date */}
                {isExpanded && (
                  <div className="flex items-center gap-4 flex-wrap bg-muted/40 px-5 py-3 border-t">
                    {sub.submittedAt && (
                      <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                        <FiCalendar className="h-3.5 w-3.5" />
                        {formatDateTime(sub.submittedAt)}
                      </div>
                    )}
                    <a
                      href={sub.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <FiGithub className="h-3.5 w-3.5" />
                      <span className="truncate max-w-[240px]">{sub.repoUrl.replace('https://github.com/', '')}</span>
                      <FiExternalLink className="h-3 w-3" />
                    </a>
                    {review && sub.mentorVerdict && sub.repoUrl && (
                      <a
                        href={`${sub.repoUrl.replace(/\/$/, '')}/tree/ryft-review`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FiGithub className="h-3.5 w-3.5" />
                        ryft-review branch
                        <FiExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Expanded details */}
                {isExpanded && (
                  <div className="px-5 pb-5 space-y-4 pt-4">

                    {/* Submission media */}
                    {sub.media && sub.media.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <FiPaperclip className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-[13px] font-medium">Attached Files</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {sub.media.map((file, i) => (
                            <div
                              key={i}
                              onClick={(e) => { e.stopPropagation(); openDataUrl(file.url, file.name); }}
                              className="group relative border rounded-lg overflow-hidden hover:shadow-sm transition-shadow bg-muted/20 cursor-pointer"
                            >
                              {file.type.startsWith('image/') ? (
                                <img src={file.url} alt={file.name} className="w-full h-24 object-cover" />
                              ) : (
                                <div className="w-full h-24 flex items-center justify-center bg-muted/40">
                                  <FiPaperclip className="h-6 w-6 text-muted-foreground/50" />
                                </div>
                              )}
                              <div className="px-2 py-1.5 flex items-center gap-1">
                                <p className="text-[11px] truncate flex-1">{file.name}</p>
                                <FiDownload className="h-3 w-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mentor note + resubmit */}
                    {sub.mentorNote && (
                      <div className="rounded-lg bg-muted/40 p-3">
                        <p className="text-[13px] font-medium mb-1">Mentor Note</p>
                        <p className="text-[15px] text-muted-foreground leading-relaxed">
                          {sub.mentorNote}
                        </p>
                      </div>
                    )}

                    {/* Resubmit button when changes requested */}
                    {sub.mentorVerdict === 'changes_requested' && sub.attempt === submissions[0]?.attempt && (
                      <Button
                        onClick={() => navigate(`/employee/submit?taskId=${taskId}`)}
                        className="gap-2"
                      >
                        <FiGithub className="h-4 w-4" />
                        Resubmit
                      </Button>
                    )}

                    {/* Review details - only visible after mentor verdict */}
                    {review && sub.mentorVerdict && (
                      <div className="space-y-4">
                        <Separator />

                        <div>
                          <h4 className="text-[15px] font-semibold mb-2">AI Review Summary</h4>
                          <p className="text-[15px] text-muted-foreground leading-relaxed">
                            {review.summary}
                          </p>
                        </div>

                        {/* Category scores */}
                        {review.categoryScores && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {Object.entries(review.categoryScores).map(([cat, data]) => (
                              <div key={cat} className="rounded-lg border p-3">
                                <p className="text-[13px] text-muted-foreground capitalize mb-0.5">
                                  {cat.replace(/_/g, ' ')}
                                </p>
                                <p className={`text-lg font-bold tabular-nums ${scoreColor(data.score)}`}>
                                  {data.score}/10
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Key findings */}
                        {review.keyFindings && review.keyFindings.length > 0 && (
                          <div>
                            <h4 className="text-[15px] font-semibold mb-2">Key Findings</h4>
                            <ul className="space-y-1.5">
                              {review.keyFindings.map((finding, i) => (
                                <li key={i} className="text-[15px] text-muted-foreground flex gap-2">
                                  <span className="shrink-0">&bull;</span>
                                  <span>{finding}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Inline comments - file tree */}
                        {review.comments && review.comments.length > 0 && (() => {
                          const isOpen = commentsOpen[sub.id] === true;
                          const fileGroups = review.comments.reduce((acc, c) => {
                            const file = c.filename || 'Unknown File';
                            if (!acc[file]) acc[file] = [];
                            acc[file].push(c);
                            return acc;
                          }, {} as Record<string, typeof review.comments>);
                          const sevCounts = review.comments.reduce((acc, c) => {
                            acc[c.severity] = (acc[c.severity] || 0) + 1;
                            return acc;
                          }, {} as Record<string, number>);
                          const sevIcons: Record<string, JSX.Element> = {
                            critical: <FiAlertOctagon className="h-3.5 w-3.5 text-red-500" />,
                            warning: <FiAlertTriangle className="h-3.5 w-3.5 text-amber-500" />,
                            suggestion: <FiInfo className="h-3.5 w-3.5 text-blue-500" />,
                            praise: <FiStar className="h-3.5 w-3.5 text-emerald-500" />,
                          };
                          const sevColors: Record<string, string> = {
                            critical: 'border-l-red-500', warning: 'border-l-amber-500',
                            suggestion: 'border-l-blue-500', praise: 'border-l-emerald-500',
                          };

                          const tree = buildFileTree(fileGroups);
                          const fileList = Object.keys(fileGroups);
                          const activeFile = selectedFiles[sub.id] && fileGroups[selectedFiles[sub.id]] ? selectedFiles[sub.id] : fileList[0] || null;
                          const activeComments = activeFile ? fileGroups[activeFile] || [] : [];

                          const renderTreeNode = (node: TreeNode, depth: number = 0): JSX.Element => {
                            if (node.isDir) {
                              const dirKey = `${sub.id}:${node.path}`;
                              const isCollapsed = collapsedDirs[dirKey] === true;
                              return (
                                <div key={node.path}>
                                  <div
                                    className="flex items-center gap-1.5 py-1.5 px-2 cursor-pointer hover:bg-muted/60 rounded text-[13px] select-none"
                                    style={{ paddingLeft: `${depth * 12 + 8}px` }}
                                    onClick={() => setCollapsedDirs(prev => ({ ...prev, [dirKey]: !isCollapsed }))}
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
                                onClick={() => setSelectedFiles(prev => ({ ...prev, [sub.id]: node.path }))}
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
                            <div>
                              {/* Section header - collapsible */}
                              <div
                                className="flex items-center justify-between cursor-pointer select-none py-1 mb-2"
                                onClick={() => setCommentsOpen((prev) => ({ ...prev, [sub.id]: !isOpen }))}
                              >
                                <div className="flex items-center gap-2">
                                  {isOpen
                                    ? <FiChevronDown className="h-4 w-4 text-muted-foreground" />
                                    : <FiChevronRight className="h-4 w-4 text-muted-foreground" />
                                  }
                                  <h4 className="text-[15px] font-semibold">
                                    Code Comments
                                    <Badge variant="secondary" className="ml-2 text-xs text-muted-foreground">
                                      {review.comments.length}
                                    </Badge>
                                  </h4>
                                </div>
                                <div className="flex items-center gap-2">
                                  {Object.entries(sevCounts).map(([sev, cnt]) => (
                                    <span key={sev} className="flex items-center gap-1 text-[12px] text-muted-foreground">
                                      {sevIcons[sev]} {cnt}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Two-panel layout */}
                              {isOpen && (
                                <div className="flex border rounded-lg overflow-hidden" style={{ minHeight: '360px' }}>
                                  {/* File tree sidebar */}
                                  <div className="w-56 shrink-0 border-r bg-muted/20 overflow-y-auto py-2">
                                    {tree.map(node => renderTreeNode(node))}
                                  </div>

                                  {/* Comments panel */}
                                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                                    {activeFile && (
                                      <div className="mb-2">
                                        <span className="text-[13px] font-mono font-medium text-foreground">{activeFile}</span>
                                      </div>
                                    )}
                                    {activeComments.map((comment, i) => (
                                      <div
                                        key={i}
                                        className={`rounded-lg border border-l-4 ${sevColors[comment.severity] || 'border-l-muted'} p-3`}
                                      >
                                        <div className="flex items-center gap-2 mb-2">
                                          <span className="text-[13px]">{sevIcons[comment.severity]}</span>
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
                                      <p className="text-[13px] text-muted-foreground text-center py-8">Select a file to view comments</p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Summary file link */}
                        {review.summaryFileUrl && (
                          <div>
                            <a
                              href={review.summaryFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 text-[15px] text-foreground hover:underline"
                            >
                              View full review summary
                              <FiExternalLink className="h-4 w-4 text-muted-foreground" />
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Waiting for mentor verdict */}
                    {review && !sub.mentorVerdict && (
                      <div className="rounded-lg bg-muted/40 p-4 mt-2">
                        <p className="text-[15px] text-muted-foreground">
                          AI review is complete. Waiting for your mentor to review and provide feedback.
                        </p>
                      </div>
                    )}

                    {/* Pending / reviewing state */}
                    {!review && (sub.status === 'pending' || sub.status === 'reviewing') && (
                      <div className="rounded-xl bg-gray-50/80 dark:bg-gray-900/40 border border-gray-200/80 dark:border-gray-700/40 py-14 flex flex-col items-center justify-center">
                        {/* Animated AI analysis indicator */}
                        <div className="relative h-20 w-20 mb-5">
                          <div className="absolute inset-0 rounded-full border-2 border-gray-200 dark:border-gray-700" />
                          <div className="absolute inset-2 rounded-full border-2 border-gray-200/60 dark:border-gray-700/60" />
                          <div className="absolute inset-5 rounded-full bg-blue-200/60 dark:bg-blue-800/40" />
                          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
                            <div className="absolute top-1/2 left-0.5 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-blue-400 dark:bg-blue-500" />
                          </div>
                          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s', animationDirection: 'reverse' }}>
                            <div className="absolute bottom-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-blue-500 dark:bg-blue-400" />
                          </div>
                          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '5s' }}>
                            <div className="absolute top-0 right-2.5 h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-300" />
                          </div>
                        </div>
                        <p className="text-[15px] font-semibold text-foreground">AI is analysing Task</p>
                        <p className="text-[13px] text-muted-foreground mt-1">Analysis will appear here once complete</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default EmployeeTaskDetail;
