import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiGithub, FiExternalLink, FiCalendar, FiPaperclip, FiDownload } from 'react-icons/fi';
import { Loader2 } from 'lucide-react';
import { openDataUrl } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { taskService } from '@/api/taskService';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { formatDateTime, timeAgo } from '@/utils/formatDate';
import { Task, Submission } from '@/types';
import { useDemoStore } from '@/store/demoStore';
import { dummyAdminSubmissions } from '@/data/dummyData';

const scoreColor = (score: number) => {
  if (score >= 7) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 4) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const statusBadge = (status: string) => {
  switch (status) {
    case 'accepted':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Accepted</Badge>;
    case 'changes_requested':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200">Changes Requested</Badge>;
    case 'reviewed':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Reviewed</Badge>;
    case 'reviewing':
      return <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200">Reviewing</Badge>;
    case 'pending':
      return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Pending</Badge>;
    case 'failed':
      return <Badge className="bg-red-100 text-red-700 border-red-200">Failed</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
};

const AdminTaskReview = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();

  const [task, setTask] = useState<Task | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!taskId) return;
      try {
        const result = await taskService.getById(taskId);
        setTask(result.task);
        setSubmissions(result.submissions || []);
      } catch {
        // handle error
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [taskId]);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Back button */}
        <div className="h-8 w-16 bg-muted-foreground/10 rounded animate-pulse -ml-2" />

        {/* Title & description */}
        <div className="space-y-2">
          <div className="h-7 w-72 bg-muted-foreground/15 rounded animate-pulse" />
          <div className="h-4 w-[480px] max-w-full bg-muted-foreground/10 rounded animate-pulse" />
        </div>

        {/* Task info card */}
        <Card className="p-0">
          <CardContent className="px-6 py-4">
            <div className="flex items-center gap-8 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-4 w-44 bg-muted-foreground/10 rounded animate-pulse" />
              </div>
              <Separator orientation="vertical" className="h-8" />
              <div className="flex gap-1.5">
                <div className="h-5 w-16 bg-muted-foreground/10 rounded-full animate-pulse" />
                <div className="h-5 w-20 bg-muted-foreground/10 rounded-full animate-pulse" />
                <div className="h-5 w-14 bg-muted-foreground/10 rounded-full animate-pulse" />
              </div>
              <div className="ml-auto h-4 w-24 bg-muted-foreground/10 rounded animate-pulse" />
            </div>
          </CardContent>
        </Card>

        {/* Submissions table */}
        <Card>
          <CardHeader>
            <div className="h-5 w-28 bg-muted-foreground/15 rounded animate-pulse" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="border-t">
              {/* Table header */}
              <div className="flex items-center gap-4 px-6 py-3 bg-muted/30">
                <div className="h-3 w-20 bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-3 w-24 bg-muted-foreground/10 rounded animate-pulse flex-1" />
                <div className="h-3 w-16 bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-3 w-12 bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-3 w-20 bg-muted-foreground/10 rounded animate-pulse" />
                <div className="h-3 w-20 bg-muted-foreground/10 rounded animate-pulse" />
              </div>
              {/* Table rows */}
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-4 border-t">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 bg-muted-foreground/10 rounded-full animate-pulse" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 bg-muted-foreground/10 rounded animate-pulse" />
                      <div className="h-2.5 w-20 bg-muted-foreground/8 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="h-3.5 w-40 bg-muted-foreground/10 rounded animate-pulse flex-1" />
                  <div className="h-5 w-8 bg-muted-foreground/10 rounded-full animate-pulse" />
                  <div className="h-4 w-8 bg-muted-foreground/10 rounded animate-pulse" />
                  <div className="h-5 w-24 bg-muted-foreground/10 rounded-full animate-pulse" />
                  <div className="h-3.5 w-16 bg-muted-foreground/10 rounded animate-pulse" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!task) {
    return <p className="text-muted-foreground p-8">Task not found.</p>;
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="gap-1.5 text-[15px] text-muted-foreground -ml-2" onClick={() => navigate('/admin/tasks')}>
        <FiArrowLeft className="h-4 w-4" /> Back
      </Button>

      {/* Task Header */}
      <div className="space-y-1">
        <h1 className="text-[22px] font-semibold tracking-tight">{task.title}</h1>
        <p className="text-[15px] text-muted-foreground leading-relaxed max-w-2xl">{task.description}</p>
      </div>

      {/* Task Info */}
      <Card className="p-0">
        <CardContent className="px-6 py-4">
          <div className="flex items-center gap-8 flex-wrap">
            {task.deadline && (
              <>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <FiCalendar className="h-4 w-4" />
                  <span className="text-[14px]">Deadline: {formatDateTime(task.deadline)}</span>
                </div>
                <Separator orientation="vertical" className="h-8" />
              </>
            )}

            <div className="flex gap-1.5 flex-wrap">
              {task.techStacks.map((tech) => (
                <Badge key={tech} variant="secondary" className="text-xs font-normal text-muted-foreground">
                  {TECH_STACK_LABELS[tech] || tech}
                </Badge>
              ))}
            </div>

            <div className="ml-auto text-sm text-muted-foreground">
              {(isDemoMode ? [...submissions, ...dummyAdminSubmissions.filter(s => s.taskId === taskId)] : submissions).length} submission{(isDemoMode ? [...submissions, ...dummyAdminSubmissions.filter(s => s.taskId === taskId)] : submissions).length !== 1 ? 's' : ''}
            </div>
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

      {/* Submissions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Submissions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {(() => {
            const effectiveSubs: any[] = isDemoMode ? [...submissions, ...dummyAdminSubmissions.filter(s => s.taskId === taskId).map(s => ({
              ...s, internAvatarUrl: s.internAvatarUrl, internLogin: s.internLogin, reviewScore: s.reviewScore,
            }))] : submissions;
            return effectiveSubs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No submissions yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="font-semibold">Intern</TableHead>
                  <TableHead className="font-semibold">Repository</TableHead>
                  <TableHead className="font-semibold">Attempt</TableHead>
                  <TableHead className="font-semibold">Score</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="text-right font-semibold">Submitted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {effectiveSubs.map((sub) => (
                  <TableRow
                    key={sub.id}
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => navigate(`/admin/tasks/${taskId}/submissions/${sub.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={sub.internAvatarUrl} />
                          <AvatarFallback className="text-xs font-medium bg-muted">
                            {(sub.internName || sub.internLogin || '?').charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{sub.internName || sub.internLogin || 'Unknown'}</p>
                          {sub.internLogin && (
                            <p className="text-xs text-muted-foreground">@{sub.internLogin}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <a
                        href={sub.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 text-sm text-foreground hover:text-primary transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FiGithub className="h-3.5 w-3.5" />
                        <span className="truncate max-w-[200px]">
                          {sub.repoUrl.replace('https://github.com/', '')}
                        </span>
                        <FiExternalLink className="h-3 w-3 text-muted-foreground" />
                      </a>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">#{sub.attempt}</Badge>
                    </TableCell>
                    <TableCell>
                      {sub.reviewScore != null ? (
                        <span className={`font-bold tabular-nums ${scoreColor(sub.reviewScore)}`}>
                          {sub.reviewScore.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/40">--</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {sub.mentorVerdict
                        ? statusBadge(sub.mentorVerdict)
                        : statusBadge(sub.status)}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {sub.submittedAt ? timeAgo(sub.submittedAt) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          );
          })()}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminTaskReview;
