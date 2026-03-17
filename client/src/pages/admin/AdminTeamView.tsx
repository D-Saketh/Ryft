import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { employeeService } from '@/api/employeeService';
import { useAuth } from '@/hooks/useAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { useTeamStore } from '@/store/teamStore';
import { User, Team } from '@/types';
import { FiCopy, FiCheck, FiPlus, FiEdit2, FiTrash2, FiUsers } from 'react-icons/fi';
import { useDemoStore } from '@/store/demoStore';
import { dummyTeamMembers } from '@/data/dummyData';

interface TeamWithMembers extends Team {
  memberCount?: number;
  members?: User[];
}

const AdminTeamView = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { isDemoMode } = useDemoStore();
  const { teams, fetchTeams, activeTeamId } = useTeamStore();
  const [teamDetails, setTeamDetails] = useState<Map<string, TeamWithMembers>>(new Map());
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create dialog
  const [showCreate, setShowCreate] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit dialog
  const [editTeam, setEditTeam] = useState<Team | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Expanded team (show members)
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

  useEffect(() => {
    fetchTeams().then(() => setLoading(false));
  }, [fetchTeams]);

  // Load members for expanded team
  useEffect(() => {
    if (!expandedTeamId || teamDetails.get(expandedTeamId)?.members) return;
    const loadMembers = async () => {
      try {
        const result = await employeeService.getTeam(expandedTeamId);
        setTeamDetails((prev) => {
          const next = new Map(prev);
          next.set(expandedTeamId, { ...result.team, members: result.members });
          return next;
        });
      } catch {
        // ignore
      }
    };
    loadMembers();
  }, [expandedTeamId, teamDetails]);

  const handleCopyInviteCode = (teamId: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(teamId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreate = async () => {
    if (!newTeamName.trim()) return;
    setCreating(true);
    try {
      await employeeService.createTeam(newTeamName.trim());
      await fetchTeams();
      setNewTeamName('');
      setShowCreate(false);
    } catch {
      // handle error
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = async () => {
    if (!editTeam || !editName.trim()) return;
    setSaving(true);
    try {
      await employeeService.updateTeam(editTeam.id, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
      });
      await fetchTeams();
      setEditTeam(null);
    } catch {
      // handle error
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await employeeService.deleteTeam(deleteTarget.id);
      await fetchTeams();
      setDeleteTarget(null);
      setExpandedTeamId(null);
    } catch {
      // handle error
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader title="Teams" description="Manage your teams" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-3">
                <div className="h-5 w-40 bg-muted-foreground/15 rounded" />
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 w-24 bg-muted-foreground/10 rounded" />
                  <div className="h-4 w-32 bg-muted-foreground/10 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Teams"
        description="Create and manage your teams"
      />

      <div className="flex items-center gap-3">
        <Button size="sm" className="gap-2" onClick={() => setShowCreate(true)}>
          <FiPlus className="h-3.5 w-3.5" />
          Create Team
        </Button>
      </div>

      {teams.length === 0 ? (
        <div className="text-center py-20">
          <FiUsers className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-lg font-medium text-muted-foreground mb-1">No teams yet</p>
          <p className="text-sm text-muted-foreground">Create your first team to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teams.map((team) => {
            const isExpanded = expandedTeamId === team.id;
            const details = teamDetails.get(team.id);
            const members = details?.members;
            const effectiveMembers = isDemoMode && members
              ? [...members, ...dummyTeamMembers.filter(dm => !members.some(m => m.id === dm.id))]
              : members;

            return (
              <Card
                key={team.id}
                className={`cursor-pointer transition-all hover:shadow-md ${isExpanded ? 'col-span-1 md:col-span-2' : ''} ${team.id === activeTeamId ? 'ring-2 ring-primary/30' : ''}`}
                onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-[17px]">{team.name}</CardTitle>
                        {team.id === activeTeamId && (
                          <Badge variant="secondary" className="text-[10px]">Active</Badge>
                        )}
                      </div>
                      {team.description && (
                        <p className="text-[13px] text-muted-foreground mt-0.5">{team.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditTeam(team);
                          setEditName(team.name);
                          setEditDescription(team.description || '');
                        }}
                      >
                        <FiEdit2 className="h-3.5 w-3.5" />
                      </Button>
                      {teams.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(team)}
                        >
                          <FiTrash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-6 flex-wrap text-sm">
                    <div className="flex items-center gap-1.5">
                      <FiUsers className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium tabular-nums">{(team as any).memberCount ?? '—'}</span>
                      <span className="text-muted-foreground">members</span>
                    </div>
                    {team.inviteCode && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground text-[13px]">Code:</span>
                        <span className="font-mono font-bold text-[13px] tracking-wider">{team.inviteCode}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyInviteCode(team.id, team.inviteCode!);
                          }}
                          className="p-1 rounded hover:bg-muted transition-colors"
                        >
                          {copiedId === team.id ? (
                            <FiCheck className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <FiCopy className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Expanded: show members */}
                  {isExpanded && (
                    <>
                      <Separator />
                      {!effectiveMembers ? (
                        <div className="space-y-1 animate-pulse">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="flex items-center gap-2.5 py-2 px-2">
                              <div className="h-8 w-8 rounded-full bg-muted-foreground/15" />
                              <div className="flex-1 space-y-1">
                                <div className="h-3.5 w-1/3 bg-muted-foreground/15 rounded" />
                                <div className="h-3 w-1/5 bg-muted-foreground/10 rounded" />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : effectiveMembers.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">No members yet. Share the invite code to add members.</p>
                      ) : (
                        <div className="space-y-0.5">
                          <p className="text-[13px] font-medium text-muted-foreground mb-2">Members ({effectiveMembers.length})</p>
                          {effectiveMembers.map((member) => (
                            <div
                              key={member.id}
                              className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-accent/60 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/admin/employees/${member.id}`);
                              }}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={member.avatarUrl || member.avatar} />
                                  <AvatarFallback className="text-xs font-medium bg-muted">{member.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="text-[14px] font-medium truncate">{member.name}</p>
                                  <p className="text-[12px] text-muted-foreground">{member.designation || member.login || '—'}</p>
                                </div>
                              </div>
                              <Badge variant="secondary" className="text-xs capitalize shrink-0">{member.role}</Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Team Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Team</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Input
              placeholder="Team name"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating || !newTeamName.trim()}>
              {creating ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Team Dialog */}
      <Dialog open={!!editTeam} onOpenChange={(open) => !open && setEditTeam(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Team</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Name</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Description</label>
              <Input
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTeam(null)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={saving || !editName.trim()}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Team</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? All interns in this team will be unassigned.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminTeamView;
