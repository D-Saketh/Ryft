import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { employeeService } from '@/api/employeeService';
import { EmployeeScore } from '@/types';
import { StatCard } from '@/components/metrics/StatCard';
import { FiSearch, FiUsers, FiTrendingUp, FiAward, FiStar, FiCheckCircle, FiPercent } from 'react-icons/fi';
import { useDemoStore } from '@/store/demoStore';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';
import { dummySkillScores } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';

interface LeaderboardProps {
  role: 'admin' | 'employee';
}

const scoreColor = (score: number) => {
  if (score >= 8) return {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    border: 'border-emerald-200 dark:border-emerald-700',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    label: 'Expert'
  };
  if (score >= 5) return {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    border: 'border-amber-200 dark:border-amber-700',
    badge: 'bg-amber-100 text-amber-700 border-amber-200',
    label: 'Proficient'
  };
  return {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-100 dark:bg-red-900/30',
    border: 'border-red-200 dark:border-red-700',
    badge: 'bg-red-100 text-red-700 border-red-200',
    label: 'Developing'
  };
};

let cachedScores: EmployeeScore[] | null = null;

const Leaderboard = ({ role }: LeaderboardProps) => {
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const { currentUser } = useAuthStore();
  const { activeTeamId } = useTeamStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTech, setSelectedTech] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'tasks' | 'name'>('score');
  const [loading, setLoading] = useState(cachedScores == null);
  const [rawScores, setRawScores] = useState<EmployeeScore[]>(cachedScores || []);
  const fetchedRef = useRef(false);

  // Clear cache when active team changes
  useEffect(() => {
    cachedScores = null;
    fetchedRef.current = false;
    setLoading(true);
    setRawScores([]);
  }, [activeTeamId]);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    if (cachedScores) return;
    const load = async () => {
      try {
        const scores = await employeeService.getSkillMatrix();
        const data = Array.isArray(scores) ? scores : [];
        cachedScores = data;
        setRawScores(data);
      } catch {
        setRawScores([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const effectiveScores = isDemoMode
    ? [...rawScores, ...dummySkillScores.filter(ds => !rawScores.some(rs => rs.employeeId === ds.employeeId))]
    : rawScores;

  const allTechStacks = useMemo(() => {
    const techs = new Set<string>();
    effectiveScores.forEach((es) => {
      Object.entries(es.scores || {}).forEach(([tech, data]) => {
        if (data.count > 0) techs.add(tech);
      });
    });
    return Array.from(techs);
  }, [effectiveScores]);

  const rankedList = useMemo(() => {
    const filtered = effectiveScores
      .filter((es) => es.overallAverage > 0)
      .map((es) => ({
        ...es,
        name: es.name || 'Unknown',
        avatar: es.avatar || '',
        techCount: Object.values(es.scores || {}).filter(d => d.count > 0).length,
        acceptRate: es.totalTasksCompleted + es.totalTasksRejected > 0
          ? Math.round((es.totalTasksCompleted / (es.totalTasksCompleted + es.totalTasksRejected)) * 100)
          : 0,
      }))
      .filter(emp => emp.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .filter(emp => {
        if (selectedTech === 'all') return true;
        const techData = emp.scores[selectedTech];
        return techData && techData.count > 0;
      });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name': return a.name.localeCompare(b.name);
        case 'score': return b.overallAverage - a.overallAverage;
        case 'tasks': return b.totalTasksCompleted - a.totalTasksCompleted;
        default: return 0;
      }
    });
  }, [effectiveScores, searchTerm, selectedTech, sortBy]);

  const stats = useMemo(() => {
    const all = effectiveScores.filter(es => es.overallAverage > 0);
    const totalParticipants = all.length;
    const teamAverage = all.reduce((sum, e) => sum + e.overallAverage, 0) / totalParticipants || 0;
    const topScore = all.reduce((max, e) => Math.max(max, e.overallAverage), 0);
    const expertCount = all.filter(e => e.overallAverage >= 8).length;
    return { totalParticipants, teamAverage, topScore, expertCount };
  }, [effectiveScores]);

  const top3 = useMemo(() => {
    return [...effectiveScores]
      .filter(es => es.overallAverage > 0)
      .sort((a, b) => b.overallAverage - a.overallAverage)
      .slice(0, 3)
      .map(es => ({ ...es, name: es.name || 'Unknown', avatar: es.avatar || '' }));
  }, [effectiveScores]);

  const handleRowClick = (employeeId: string) => {
    if (role === 'admin') {
      navigate(`/admin/employees/${employeeId}`);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Leaderboard" description="Team rankings and performance standings" />
        <Card className="p-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl px-4 py-4 bg-muted/60 animate-pulse">
                <div className="space-y-2">
                  <div className="h-7 w-12 bg-muted-foreground/15 rounded" />
                  <div className="h-3 w-24 bg-muted-foreground/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardContent className="px-6 py-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-muted-foreground/15 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-1/4 bg-muted-foreground/15 rounded" />
                  <div className="h-3 w-1/6 bg-muted-foreground/10 rounded" />
                </div>
                <div className="h-5 w-10 bg-muted-foreground/10 rounded" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (effectiveScores.filter(es => es.overallAverage > 0).length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Leaderboard" description="Team rankings and performance standings" />
        <div className="text-center py-20">
          <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <FiAward className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="text-lg font-medium text-muted-foreground mb-1">No rankings available yet</p>
          <p className="text-sm text-muted-foreground">Leaderboard data will appear once submissions are reviewed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Leaderboard" description="Team rankings and performance standings" />

      {/* Quick Stats */}
      <Card className="p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Participants" value={stats.totalParticipants} color="blue" icon={FiUsers} />
          <StatCard label="Team Average" value={safeFixed(stats.teamAverage)} color="green" icon={FiTrendingUp} />
          <StatCard label="Top Score" value={safeFixed(stats.topScore)} color="yellow" icon={FiStar} />
          <StatCard label="Expert Count" value={stats.expertCount} color="purple" icon={FiAward} />
        </div>
      </Card>

      {/* Top 3 Podium */}
      {top3.length >= 1 && (
        <Card className="overflow-hidden relative">
          {/* Background decorations */}
          <div className="absolute inset-0 bg-gradient-to-b from-yellow-50/80 via-amber-50/40 to-transparent dark:from-yellow-950/30 dark:via-amber-950/15 dark:to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-yellow-200/20 via-transparent to-transparent dark:from-yellow-800/10" />

          {/* Floating decorative elements */}
          <div className="absolute top-4 left-[8%] h-2 w-2 rounded-full bg-yellow-300/60 dark:bg-yellow-500/30 animate-pulse" />
          <div className="absolute top-12 left-[15%] h-1.5 w-1.5 rounded-full bg-amber-300/50 dark:bg-amber-500/25" style={{ animation: 'pulse 3s ease-in-out infinite 0.5s' }} />
          <div className="absolute top-6 right-[10%] h-2.5 w-2.5 rounded-full bg-yellow-400/50 dark:bg-yellow-600/25 animate-pulse" />
          <div className="absolute top-16 right-[18%] h-1.5 w-1.5 rounded-full bg-orange-300/40 dark:bg-orange-500/20" style={{ animation: 'pulse 2.5s ease-in-out infinite 1s' }} />
          <div className="absolute top-8 left-[35%] h-1 w-1 rounded-full bg-yellow-400/50 dark:bg-yellow-600/25" style={{ animation: 'pulse 4s ease-in-out infinite 0.3s' }} />
          <div className="absolute top-20 right-[35%] h-1 w-1 rounded-full bg-amber-400/40 dark:bg-amber-600/20" style={{ animation: 'pulse 3.5s ease-in-out infinite 1.5s' }} />
          <div className="absolute bottom-24 left-[5%] h-1.5 w-1.5 rounded-full bg-gray-300/50 dark:bg-gray-500/25 animate-pulse" />
          <div className="absolute bottom-32 right-[7%] h-2 w-2 rounded-full bg-amber-200/40 dark:bg-amber-700/20" style={{ animation: 'pulse 3s ease-in-out infinite 0.8s' }} />

          {/* Sparkle SVGs */}
          <svg className="absolute top-6 left-[22%] h-4 w-4 text-yellow-400/50 dark:text-yellow-500/30" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41Z" />
          </svg>
          <svg className="absolute top-10 right-[25%] h-3 w-3 text-amber-400/40 dark:text-amber-500/25" viewBox="0 0 24 24" fill="currentColor" style={{ animation: 'pulse 4s ease-in-out infinite 0.7s' }}>
            <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41Z" />
          </svg>
          <svg className="absolute bottom-28 left-[12%] h-3.5 w-3.5 text-yellow-300/35 dark:text-yellow-600/20" viewBox="0 0 24 24" fill="currentColor" style={{ animation: 'pulse 3s ease-in-out infinite 1.2s' }}>
            <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41Z" />
          </svg>
          <svg className="absolute top-14 left-[45%] h-2.5 w-2.5 text-orange-300/30 dark:text-orange-500/15" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41Z" />
          </svg>
          <svg className="absolute bottom-20 right-[15%] h-3 w-3 text-yellow-400/30 dark:text-yellow-600/15" viewBox="0 0 24 24" fill="currentColor" style={{ animation: 'pulse 3.5s ease-in-out infinite 0.4s' }}>
            <path d="M12 0L14.59 8.41L23 11L14.59 13.59L12 22L9.41 13.59L1 11L9.41 8.41Z" />
          </svg>

          {/* Soft ring decorations */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/3 w-[500px] h-[500px] rounded-full border border-yellow-200/20 dark:border-yellow-700/10 pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/3 w-[350px] h-[350px] rounded-full border border-amber-200/15 dark:border-amber-700/8 pointer-events-none" />

          <CardContent className="p-8 relative z-10">
            <div className="flex items-end justify-center gap-4 md:gap-8">
              {/* 2nd Place - Left */}
              {top3[1] && (
              <div className="flex flex-col items-center">
                <div className="relative mb-3">
                  <div className="ring-4 ring-gray-300 dark:ring-gray-500 rounded-full p-1 bg-white/50 dark:bg-gray-900/50 shadow-lg shadow-gray-200/50 dark:shadow-gray-900/50">
                    <Avatar className="h-16 w-16 md:h-20 md:w-20">
                      <AvatarImage src={top3[1].avatar} />
                      <AvatarFallback className="text-lg font-bold bg-gray-100 dark:bg-gray-800">
                        {top3[1].name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="absolute -top-1 -right-1 h-7 w-7 bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-400 dark:to-gray-600 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md">
                    2
                  </div>
                </div>
                <p className="font-semibold text-sm md:text-base text-center truncate max-w-[100px] md:max-w-[120px]">{top3[1].name}</p>
                <p className={`text-lg font-bold tabular-nums ${scoreColor(top3[1].overallAverage).text}`}>
                  {safeFixed(top3[1].overallAverage)}
                </p>
                <p className="text-xs text-muted-foreground">{top3[1].totalTasksCompleted} tasks</p>
                <div className="mt-2 w-24 md:w-28 h-20 bg-gradient-to-t from-gray-300 to-gray-200 dark:from-gray-600 dark:to-gray-700 rounded-t-lg flex items-center justify-center shadow-inner">
                  <span className="text-2xl font-bold text-gray-400 dark:text-gray-500 drop-shadow-sm">2</span>
                </div>
              </div>
              )}

              {/* 1st Place - Center */}
              <div className="flex flex-col items-center -mb-0">
                <div className="text-3xl mb-1 drop-shadow-lg" style={{ filter: 'drop-shadow(0 0 8px rgba(234, 179, 8, 0.4))' }}>👑</div>
                <div className="relative mb-3">
                  <div className="ring-4 ring-yellow-400 dark:ring-yellow-500 rounded-full p-1 bg-white/50 dark:bg-yellow-950/50 shadow-lg shadow-yellow-200/60 dark:shadow-yellow-900/40">
                    <Avatar className="h-20 w-20 md:h-24 md:w-24">
                      <AvatarImage src={top3[0].avatar} />
                      <AvatarFallback className="text-xl font-bold bg-yellow-50 dark:bg-yellow-900/30">
                        {top3[0].name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="absolute -top-1 -right-1 h-7 w-7 bg-gradient-to-br from-yellow-300 to-yellow-500 dark:from-yellow-400 dark:to-yellow-600 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md shadow-yellow-300/50">
                    1
                  </div>
                </div>
                <p className="font-bold text-base md:text-lg text-center truncate max-w-[120px] md:max-w-[140px]">{top3[0].name}</p>
                <p className={`text-xl font-bold tabular-nums ${scoreColor(top3[0].overallAverage).text}`}>
                  {safeFixed(top3[0].overallAverage)}
                </p>
                <p className="text-xs text-muted-foreground">{top3[0].totalTasksCompleted} tasks</p>
                <div className="mt-2 w-28 md:w-32 h-28 bg-gradient-to-t from-yellow-300 to-yellow-100 dark:from-yellow-700/40 dark:to-yellow-900/20 rounded-t-lg flex items-center justify-center border-2 border-yellow-300 dark:border-yellow-700 shadow-inner shadow-yellow-200/50">
                  <span className="text-3xl font-bold text-yellow-500 drop-shadow-sm">1</span>
                </div>
              </div>

              {/* 3rd Place - Right */}
              {top3[2] && (
              <div className="flex flex-col items-center">
                <div className="relative mb-3">
                  <div className="ring-4 ring-amber-600 dark:ring-amber-700 rounded-full p-1 bg-white/50 dark:bg-amber-950/50 shadow-lg shadow-amber-200/50 dark:shadow-amber-900/30">
                    <Avatar className="h-14 w-14 md:h-18 md:w-18">
                      <AvatarImage src={top3[2].avatar} />
                      <AvatarFallback className="text-base font-bold bg-amber-50 dark:bg-amber-900/30">
                        {top3[2].name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="absolute -top-1 -right-1 h-7 w-7 bg-gradient-to-br from-amber-500 to-amber-700 dark:from-amber-600 dark:to-amber-800 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md">
                    3
                  </div>
                </div>
                <p className="font-semibold text-sm md:text-base text-center truncate max-w-[100px] md:max-w-[120px]">{top3[2].name}</p>
                <p className={`text-lg font-bold tabular-nums ${scoreColor(top3[2].overallAverage).text}`}>
                  {safeFixed(top3[2].overallAverage)}
                </p>
                <p className="text-xs text-muted-foreground">{top3[2].totalTasksCompleted} tasks</p>
                <div className="mt-2 w-22 md:w-26 h-14 bg-gradient-to-t from-amber-300 to-amber-100 dark:from-amber-700/30 dark:to-amber-900/15 rounded-t-lg flex items-center justify-center shadow-inner">
                  <span className="text-2xl font-bold text-amber-500 drop-shadow-sm">3</span>
                </div>
              </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="px-6 py-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedTech} onValueChange={setSelectedTech}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Tech stack" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tech Stacks</SelectItem>
                {allTechStacks.map((tech) => (
                  <SelectItem key={tech} value={tech}>
                    {TECH_STACK_LABELS[tech] || tech}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: 'score' | 'tasks' | 'name') => setSortBy(v)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="score">Sort by Score</SelectItem>
                <SelectItem value="tasks">Sort by Tasks</SelectItem>
                <SelectItem value="name">Sort by Name</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Full Ranked List */}
      <div className="space-y-2">
        {rankedList.map((emp, idx) => {
          const si = scoreColor(emp.overallAverage);
          const isCurrentUser = role === 'employee' && currentUser?.id === emp.employeeId;
          const rank = idx + 1;

          return (
            <Card
              key={emp.employeeId}
              className={`transition-all ${
                isCurrentUser
                  ? 'border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/20'
                  : 'hover:shadow-sm'
              } ${role === 'admin' ? 'cursor-pointer hover:shadow-md' : ''}`}
              onClick={() => handleRowClick(emp.employeeId)}
            >
              <CardContent className="px-6 py-4">
                <div className="flex items-center gap-3">
                  {/* Rank */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 ${
                    rank === 1 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                    rank === 2 ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' :
                    rank === 3 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {rank}
                  </div>

                  {/* Avatar + Name */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage src={emp.avatar} />
                      <AvatarFallback className="text-sm font-bold bg-muted">
                        {emp.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-[15px] font-semibold truncate">{emp.name}</p>
                        {isCurrentUser && (
                          <Badge className="bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-700 text-xs shrink-0">
                            You
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge className={`text-xs ${si.bg} ${si.border} ${si.text}`}>{si.label}</Badge>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="hidden md:flex items-center gap-6 shrink-0">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Stacks</p>
                      <p className="text-sm font-semibold tabular-nums">{emp.techCount}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Tasks</p>
                      <p className="text-sm font-semibold tabular-nums">{emp.totalTasksCompleted}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Accept</p>
                      <p className="text-sm font-semibold tabular-nums">{emp.acceptRate}%</p>
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right shrink-0">
                    <div className={`text-lg font-bold tabular-nums ${si.text}`}>
                      {safeFixed(emp.overallAverage)}
                    </div>
                    <div className={`text-xs px-2 py-0.5 rounded-full font-medium ${si.badge} inline-block`}>
                      #{rank}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {rankedList.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No members match your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
