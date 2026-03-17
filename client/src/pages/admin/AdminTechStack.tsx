import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { PageHeader } from '@/components/common/PageHeader';
import { employeeService } from '@/api/employeeService';
import { TECH_STACK_LABELS } from '@/utils/constants';
import { Loader2 } from 'lucide-react';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, LabelList } from 'recharts';
import { useDemoStore } from '@/store/demoStore';
import { dummyTechStacks, dummyTechStackMembers } from '@/data/dummyData';
import { safeFixed } from '@/lib/utils';

interface TechStackData {
  techStack: string;
  memberCount: number;
  avgScore: number;
  expertCount: number;
}

const AdminTechStack = () => {
  const { isDemoMode } = useDemoStore();
  const [rawTechStacks, setRawTechStacks] = useState<TechStackData[]>([]);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [rawSelectedMembers, setRawSelectedMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await employeeService.getTechStacks();
        setRawTechStacks(Array.isArray(data) ? data : []);
      } catch {
        setRawTechStacks([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const techStacks = isDemoMode
    ? [...rawTechStacks, ...dummyTechStacks.filter(dt => !rawTechStacks.some(rt => rt.techStack === dt.techStack))]
    : rawTechStacks;

  const handleSelectTech = async (tech: string) => {
    if (selectedTech === tech) {
      setSelectedTech(null);
      setRawSelectedMembers([]);
      return;
    }
    setSelectedTech(tech);
    setMembersLoading(true);
    try {
      const members = await employeeService.getTechStackMembers(tech);
      setRawSelectedMembers(Array.isArray(members) ? members : []);
    } catch {
      setRawSelectedMembers([]);
    } finally {
      setMembersLoading(false);
    }
  };

  const selectedMembers = isDemoMode
    ? [...rawSelectedMembers, ...(dummyTechStackMembers[selectedTech || ''] || []).filter((dm: any) => !rawSelectedMembers.some((rm: any) => rm.employeeId === dm.employeeId))]
    : rawSelectedMembers;

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-emerald-600';
    if (score >= 5) return 'text-amber-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 8) return 'bg-emerald-100 text-emerald-800';
    if (score >= 5) return 'bg-amber-100 text-amber-800';
    return 'bg-red-100 text-red-800';
  };

  const barData = techStacks.map((ts) => ({
    tech: TECH_STACK_LABELS[ts.techStack] || ts.techStack,
    average: ts.avgScore || 0,
    count: ts.memberCount || 0,
    experts: ts.expertCount || 0,
  })).sort((a, b) => b.average - a.average);

  const barConfig = {
    average: { label: 'Avg Score', color: 'hsl(221 83% 53%)' },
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
      <PageHeader title="Tech Stack" description="Technology performance insights and team expertise distribution" />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">{techStacks.length}</p>
            <p className="text-sm text-muted-foreground">Tech Stacks</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">
              {techStacks.reduce((acc, ts) => acc + (ts.memberCount || 0), 0)}
            </p>
            <p className="text-sm text-muted-foreground">Total Assessments</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-amber-600">
              {techStacks.reduce((acc, ts) => acc + (ts.expertCount || 0), 0)}
            </p>
            <p className="text-sm text-muted-foreground">Expert Members (8+)</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">
              {techStacks.length > 0
                ? (techStacks.reduce((acc, ts) => acc + (ts.avgScore || 0), 0) / techStacks.length).toFixed(1)
                : '0'
              }
            </p>
            <p className="text-sm text-muted-foreground">Average Score</p>
          </div>
        </Card>
      </div>

      {techStacks.length === 0 && !isDemoMode ? (
        <div className="text-center py-16">
          <p className="text-lg font-medium text-muted-foreground mb-1">No tech stack data available yet</p>
          <p className="text-sm text-muted-foreground">Data will appear once submissions are reviewed.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tech Stack Performance Chart */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-0">
              <CardTitle className="text-lg font-semibold">Tech Stack Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={barConfig} className="min-h-[280px] w-full">
                <BarChart accessibilityLayer data={barData} layout="vertical" margin={{ left: 10, right: 40, top: 10, bottom: 10 }}>
                  <YAxis dataKey="tech" type="category" hide />
                  <XAxis dataKey="average" type="number" domain={[0, 10]} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Bar dataKey="average" fill="var(--color-average)" radius={6} barSize={32}>
                    <LabelList dataKey="tech" position="insideLeft" offset={10} className="fill-white" fontSize={13} fontWeight={500} />
                    <LabelList dataKey="average" position="right" offset={8} className="fill-foreground" fontSize={13} fontWeight={600} />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Expertise Distribution */}
          <Card>
            <CardHeader className="pb-0">
              <CardTitle className="text-lg font-semibold">Expertise Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {barData.slice(0, 6).map((tech) => {
                  const expertPercentage = tech.count > 0 ? Math.round((tech.experts / tech.count) * 100) : 0;
                  const rawTech = techStacks.find(
                    (ts) => (TECH_STACK_LABELS[ts.techStack] || ts.techStack) === tech.tech
                  );
                  return (
                    <div
                      key={tech.tech}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedTech === rawTech?.techStack ? 'bg-blue-50 border-blue-200' : 'hover:bg-muted/50'
                      }`}
                      onClick={() => rawTech && handleSelectTech(rawTech.techStack)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{tech.tech}</span>
                          <Badge variant="secondary" className="text-xs">{tech.count} members</Badge>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold">{safeFixed(tech.average)}</div>
                          <div className="text-xs text-muted-foreground">{tech.experts} experts</div>
                        </div>
                      </div>
                      <div className="mt-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-muted rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full transition-all"
                              style={{ width: `${expertPercentage}%` }}
                            ></div>
                          </div>
                          <span className="text-xs text-muted-foreground">{expertPercentage}% expert level</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Selected Tech Stack Members */}
      {selectedTech && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                {TECH_STACK_LABELS[selectedTech] || selectedTech} - Members
              </CardTitle>
              <Badge variant="outline" className="text-sm">
                {selectedMembers.length} members
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {membersLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : selectedMembers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No members found for this technology.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedMembers.map((member: any, idx: number) => (
                  <div key={member.employeeId || idx} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="flex flex-col items-center">
                      <span className={`text-lg font-bold w-6 shrink-0 tabular-nums ${
                        idx === 0 ? 'text-amber-500' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-orange-400' : 'text-muted-foreground/40'
                      }`}>
                        {idx + 1}
                      </span>
                      <Avatar className="h-8 w-8 mt-1">
                        <AvatarImage src={member.avatarUrl || member.avatar} />
                        <AvatarFallback className="text-xs font-medium bg-muted">
                          {(member.name || '?').charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{member.name || 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{member.designation || member.login || ''}</p>
                      <p className="text-xs text-muted-foreground">
                        {member.totalTasks || 0} task{(member.totalTasks || 0) !== 1 ? 's' : ''} completed
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-lg font-bold tabular-nums ${getScoreColor(member.average || 0)}`}>
                        {(member.average || 0).toFixed(1)}
                      </span>
                      <Badge className={`text-xs ${getScoreBgColor(member.average || 0)}`}>
                        {(member.average || 0) >= 8 ? 'Expert' : (member.average || 0) >= 5 ? 'Proficient' : 'Developing'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdminTechStack;
