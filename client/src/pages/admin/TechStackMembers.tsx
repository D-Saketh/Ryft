import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { employeeService } from '@/api/employeeService';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { EmployeeScore } from '@/types';
import { useDemoStore } from '@/store/demoStore';
import { dummySkillScores } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { FiSearch, FiGrid, FiUsers, FiStar, FiBarChart2 } from 'react-icons/fi';
import { Loader2 } from 'lucide-react';

const scoreColor = (score: number) => {
  if (score >= 8) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

const rankStyle = (idx: number) => {
  if (idx === 0) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400';
  if (idx === 1) return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
  if (idx === 2) return 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400';
  return 'bg-muted text-muted-foreground';
};

const PIE_COLORS = [
  '#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#6366f1', '#14b8a6',
  '#e11d48', '#84cc16', '#0ea5e9', '#a855f7', '#d946ef',
];

let cachedScores: EmployeeScore[] | null = null;

const TechStackMembers = () => {
  const navigate = useNavigate();
  const { isDemoMode } = useDemoStore();
  const [loading, setLoading] = useState(cachedScores == null);
  const [rawScores, setRawScores] = useState<EmployeeScore[]>(cachedScores || []);
  const [selectedTech, setSelectedTech] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<string>('score');

  useEffect(() => {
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

  // Build per-tech data
  const { techCards, allMembers, pieData, uniqueMembers } = useMemo(() => {
    const techMap = new Map<string, { name: string; avatar: string; employeeId: string; score: number }[]>();

    for (const emp of effectiveScores) {
      for (const [tech, data] of Object.entries(emp.scores)) {
        if (data.count === 0) continue;
        if (!techMap.has(tech)) techMap.set(tech, []);
        techMap.get(tech)!.push({
          name: emp.name || 'Unknown',
          avatar: emp.avatar || '',
          employeeId: emp.employeeId,
          score: data.average,
          tasksCompleted: emp.totalTasksCompleted || 0,
        });
      }
    }

    const cards = Array.from(techMap.entries())
      .map(([tech, members]) => ({
        tech,
        label: TECH_STACK_LABELS[tech] || tech,
        avgScore: members.reduce((s, m) => s + m.score, 0) / members.length,
        members: members.sort((a, b) => b.score - a.score),
        memberCount: members.length,
      }))
      .sort((a, b) => b.memberCount - a.memberCount);

    const pie = cards.map((c, i) => ({
      name: c.label,
      value: c.memberCount,
      color: PIE_COLORS[i % PIE_COLORS.length],
    }));

    // Flatten all members across all techs
    const all = cards.flatMap(c =>
      c.members.map(m => ({ ...m, tech: c.tech, techLabel: c.label }))
    );

    const uniqueIds = new Set(effectiveScores.map(e => e.employeeId));

    return { techCards: cards, allMembers: all, pieData: pie, uniqueMembers: uniqueIds.size };
  }, [effectiveScores]);

  // Quick stats
  const totalTechStacks = techCards.length;
  const totalMembers = uniqueMembers;
  const topPerformers = effectiveScores.filter(e => {
    const scores = Object.values(e.scores).filter(s => s.count > 0);
    if (scores.length === 0) return false;
    const avg = scores.reduce((sum, s) => sum + s.average, 0) / scores.length;
    return avg >= 8;
  }).length;
  const avgScore = techCards.length > 0
    ? (techCards.reduce((sum, c) => sum + c.avgScore, 0) / techCards.length)
    : 0;

  // Filter members for "Top Performers by Tech Stack" section
  const filteredMembers = useMemo(() => {
    if (selectedTech === 'all') {
      // Compute overall average per employee across all tech stacks
      let overallMembers = effectiveScores.map(emp => {
        const entries = Object.values(emp.scores).filter(s => s.count > 0);
        if (entries.length === 0) return null;
        const overallAvg = entries.reduce((sum, s) => sum + s.average, 0) / entries.length;
        return {
          name: emp.name || 'Unknown',
          avatar: emp.avatar || '',
          employeeId: emp.employeeId,
          score: overallAvg,
          tech: 'all',
          techLabel: `${entries.length} tech stack${entries.length !== 1 ? 's' : ''}`,
          tasksCompleted: emp.totalTasksCompleted || 0,
        };
      }).filter(Boolean) as { name: string; avatar: string; employeeId: string; score: number; tech: string; techLabel: string; tasksCompleted: number }[];

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        overallMembers = overallMembers.filter(m => m.name.toLowerCase().includes(q));
      }

      if (sortBy === 'score') overallMembers.sort((a, b) => b.score - a.score);
      else if (sortBy === 'name') overallMembers.sort((a, b) => a.name.localeCompare(b.name));

      return overallMembers;
    }

    let members = allMembers.filter(m => m.tech === selectedTech);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      members = members.filter(m => m.name.toLowerCase().includes(q));
    }

    // Deduplicate by employeeId (keep best score)
    const bestByEmployee = new Map<string, typeof members[0]>();
    for (const m of members) {
      const existing = bestByEmployee.get(m.employeeId);
      if (!existing || m.score > existing.score) {
        bestByEmployee.set(m.employeeId, m);
      }
    }
    const unique = Array.from(bestByEmployee.values());

    if (sortBy === 'score') unique.sort((a, b) => b.score - a.score);
    else if (sortBy === 'name') unique.sort((a, b) => a.name.localeCompare(b.name));

    return unique;
  }, [allMembers, effectiveScores, selectedTech, searchQuery, sortBy]);

  // Top performers bar chart data (top 10 by score)
  const barData = useMemo(() => {
    return filteredMembers
      .slice(0, 10)
      .map(m => ({ name: m.name.split(' ')[0], score: m.score, fullName: m.name }));
  }, [filteredMembers]);

  const pieConfig = {
    value: { label: 'Members' },
  } satisfies ChartConfig;

  const barConfig = {
    score: { label: 'Score', color: 'hsl(221 83% 53%)' },
  } satisfies ChartConfig;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-bold tracking-tight">Tech Stack Analytics</h1>
        <p className="text-[14px] text-muted-foreground mt-0.5">Advanced technology performance insights and team expertise distribution</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl px-5 py-4 bg-blue-50/80 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-blue-600 dark:text-blue-400">Tech Stacks</p>
              <p className="text-[28px] font-bold tracking-tight mt-0.5">{totalTechStacks}</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
              <FiGrid className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
        <div className="rounded-xl px-5 py-4 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-emerald-600 dark:text-emerald-400">Total Members</p>
              <p className="text-[28px] font-bold tracking-tight mt-0.5">{totalMembers}</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
              <FiUsers className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </div>
        <div className="rounded-xl px-5 py-4 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">Top Performers</p>
              <p className="text-[28px] font-bold tracking-tight mt-0.5">{topPerformers}</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
              <FiStar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        <div className="rounded-xl px-5 py-4 bg-purple-50/80 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium text-purple-600 dark:text-purple-400">Average Score</p>
              <p className="text-[28px] font-bold tracking-tight mt-0.5">{avgScore > 0 ? avgScore.toFixed(1) : '0'}</p>
            </div>
            <div className="h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center">
              <FiBarChart2 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px] max-w-[260px]">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-[14px]"
              />
            </div>
            <Select value={selectedTech} onValueChange={setSelectedTech}>
              <SelectTrigger className="w-[200px] h-9 text-[14px]">
                <SelectValue placeholder="All Technologies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Technologies</SelectItem>
                {techCards.map(c => (
                  <SelectItem key={c.tech} value={c.tech}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[140px] h-9 text-[14px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="score">Score</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
            {selectedTech !== 'all' && (
              <Badge
                variant="secondary"
                className="text-[13px] gap-1 cursor-pointer hover:bg-muted"
                onClick={() => setSelectedTech('all')}
              >
                {TECH_STACK_LABELS[selectedTech] || selectedTech} x
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {techCards.length === 0 && !isDemoMode ? (
        <div className="text-center py-16">
          <p className="text-lg font-medium text-muted-foreground mb-1">No tech stack data available yet</p>
          <p className="text-sm text-muted-foreground">Data will appear once submissions are reviewed.</p>
        </div>
      ) : (
        <>
          {/* Charts: Pie + Bar side by side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Pie Chart - Tech Stack Distribution */}
            <Card>
              <CardHeader className="pb-0">
                <CardTitle className="text-[16px] font-semibold flex items-center gap-2">
                  <FiGrid className="h-4 w-4" /> Tech Stack Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                <ChartContainer config={pieConfig} className="mx-auto w-full h-[280px]">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      nameKey="name"
                      label={({ name, value }) => `${name}: ${value}`}
                      labelLine={{ strokeWidth: 1 }}
                      fontSize={12}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>

                {/* Legend */}
                <div className="mt-2 pt-3 border-t">
                  <p className="text-[13px] font-medium text-muted-foreground mb-2">All Tech Stacks:</p>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                    {pieData.map((entry) => (
                      <div key={entry.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                          <span className="text-[13px]">{entry.name}</span>
                        </div>
                        <span className="text-[13px] font-semibold tabular-nums">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bar Chart - Top Performance Scores */}
            <Card>
              <CardHeader className="pb-0">
                <CardTitle className="text-[16px] font-semibold flex items-center gap-2">
                  <FiBarChart2 className="h-4 w-4" /> Top Performance Scores
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                {barData.length > 0 ? (
                  <ChartContainer config={barConfig} className="mx-auto w-full h-[340px]">
                    <BarChart data={barData} margin={{ left: -10, right: 10, top: 10, bottom: 40 }}>
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12 }}
                        angle={-35}
                        textAnchor="end"
                        interval={0}
                      />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent />}
                      />
                      <Bar dataKey="score" fill="var(--color-score)" radius={[4, 4, 0, 0]} barSize={36} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <div className="flex items-center justify-center h-[340px] text-muted-foreground text-sm">
                    No performance data available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Top Performers by Tech Stack */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-[16px] font-semibold flex items-center gap-2">
                  <FiStar className="h-4 w-4" /> {selectedTech === 'all' ? 'Top Performers (Overall)' : `Top Performers — ${TECH_STACK_LABELS[selectedTech] || selectedTech}`}
                </CardTitle>
                <Badge variant="outline" className="text-[13px]">
                  {filteredMembers.length} member{filteredMembers.length !== 1 ? 's' : ''}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {filteredMembers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No members found.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredMembers.map((member, idx) => (
                    <div
                      key={member.employeeId}
                      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/30 cursor-pointer transition-colors"
                      onClick={() => navigate(`/admin/employees/${member.employeeId}`)}
                    >
                      <span className={`text-[11px] font-bold w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${rankStyle(idx)}`}>
                        {idx + 1}
                      </span>
                      <Avatar className="h-9 w-9 shrink-0">
                        <AvatarImage src={member.avatar} />
                        <AvatarFallback className="text-[12px] font-medium bg-muted">
                          {member.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold truncate">{member.name}</p>
                        <p className="text-[12px] text-muted-foreground">{member.techLabel} · {member.tasksCompleted} task{member.tasksCompleted !== 1 ? 's' : ''}</p>
                      </div>
                      <span className={`text-[17px] font-bold tabular-nums shrink-0 ${scoreColor(member.score)}`}>
                        {safeFixed(member.score)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default TechStackMembers;
