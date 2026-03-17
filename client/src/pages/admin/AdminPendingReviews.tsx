import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PageHeader } from '@/components/common/PageHeader';
import { employeeService } from '@/api/employeeService';
import { timeAgo } from '@/utils/formatDate';
import { FiChevronRight, FiInbox } from 'react-icons/fi';
import { useDemoStore } from '@/store/demoStore';
import { dummyAdminSubmissions } from '@/data/dummyData';

let cachedPendingSubs: any[] | null = null;

const AdminPendingReviews = () => {
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [submissions, setSubmissions] = useState<any[]>(cachedPendingSubs || []);
  const [loading, setLoading] = useState(cachedPendingSubs == null);

  useEffect(() => {
    if (cachedPendingSubs) return;
    employeeService.getTeamSubmissions(50)
      .then((subs) => {
        const filtered = subs.filter((s: any) => s.status === 'reviewed' && !s.mentorVerdict);
        cachedPendingSubs = filtered;
        setSubmissions(filtered);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Pending Reviews" description="Loading..." />
        <Card>
          <div className="divide-y">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
                <div className="h-9 w-9 rounded-full bg-muted-foreground/15" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-2/5 bg-muted-foreground/15 rounded" />
                  <div className="h-3 w-1/4 bg-muted-foreground/10 rounded" />
                </div>
                <div className="h-4 w-8 bg-muted-foreground/10 rounded" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  const dummyPending = dummyAdminSubmissions.filter(s => s.status === 'reviewed' && !s.mentorVerdict);
  const effectiveSubs = isDemoMode ? [...submissions, ...dummyPending] : submissions;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Reviews"
        description={`${effectiveSubs.length} submission${effectiveSubs.length !== 1 ? 's' : ''} awaiting your verdict`}
      />

      {effectiveSubs.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="h-12 w-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiInbox className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-medium mb-1">All caught up!</p>
            <p className="text-sm text-muted-foreground">No submissions need your review right now.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="divide-y">
            {effectiveSubs.map((sub) => {
              const submitted = sub.submittedAt?._seconds
                ? new Date(sub.submittedAt._seconds * 1000).toISOString()
                : sub.submittedAt;

              return (
                <div
                  key={sub.id}
                  className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-muted/40 transition-colors"
                  onClick={() => navigate(`/admin/tasks/${sub.taskId}/submissions/${sub.id}`)}
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={sub.internAvatarUrl} />
                    <AvatarFallback className="text-sm bg-muted">
                      {(sub.internName || '?')[0]}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium truncate">{sub.taskTitle}</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5">
                      {sub.internName} · Attempt {sub.attempt}
                    </p>
                  </div>

                  {sub.reviewScore != null && (
                    <div className="text-center shrink-0">
                      <p className="text-[16px] font-bold tabular-nums">{sub.reviewScore}</p>
                      <p className="text-[11px] text-muted-foreground">Score</p>
                    </div>
                  )}

                  <span className="text-[12px] text-muted-foreground shrink-0">
                    {submitted ? timeAgo(submitted) : ''}
                  </span>

                  <FiChevronRight className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};

export default AdminPendingReviews;
