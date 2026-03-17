export interface Team {
  id: string;
  name: string;
  leadId?: string;
  mentorId?: string;
  memberIds?: string[];
  project?: string;
  description?: string;
  inviteCode?: string;
}
