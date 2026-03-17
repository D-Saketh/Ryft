import { useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useTaskStore } from '@/store/taskStore';
import { TECH_STACK_LABELS, TECH_STACK_COLORS } from '@/utils/constants';
import { Loader2 } from 'lucide-react';
import { FiPaperclip, FiX, FiImage } from 'react-icons/fi';

interface MediaFile {
  id: string;
  name: string;
  type: string;
  url: string;
  size: number;
  file: File;
}

const AVAILABLE_TECH_STACKS = Object.keys(TECH_STACK_LABELS);

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateTaskDialog = ({ open, onOpenChange }: CreateTaskDialogProps) => {
  const { createTask } = useTaskStore();
  const [newTask, setNewTask] = useState({ title: '', description: '', deadline: '', techStacks: [] as string[] });
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreateTask = async () => {
    if (!newTask.title.trim() || !newTask.description.trim()) return;
    setIsCreating(true);
    try {
      // Convert files to base64 data URLs for Firestore storage
      const attachments = mediaFiles.map(f => ({
        name: f.name,
        type: f.type,
        url: f.url, // already a base64 data URL from FileReader
      }));
      await createTask({
        title: newTask.title.trim(),
        description: newTask.description.trim(),
        deadline: newTask.deadline || undefined,
        techStacks: newTask.techStacks.length > 0 ? newTask.techStacks : undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      setNewTask({ title: '', description: '', deadline: '', techStacks: [] });
      setMediaFiles([]);
      onOpenChange(false);
    } finally {
      setIsCreating(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((f) => {
      if (f.size > 5 * 1024 * 1024) return;
      const reader = new FileReader();
      reader.onload = () => {
        const newFile: MediaFile = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: f.name,
          type: f.type,
          url: reader.result as string,
          size: f.size,
          file: f,
        };
        setMediaFiles((prev) => [...prev, newFile]);
      };
      reader.readAsDataURL(f);
    });

    e.target.value = '';
  };

  const removeMediaFile = (id: string) => {
    setMediaFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const toggleTechStack = (tech: string) => {
    setNewTask((prev) => ({
      ...prev,
      techStacks: prev.techStacks.includes(tech)
        ? prev.techStacks.filter((t) => t !== tech)
        : [...prev.techStacks, tech],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle>Create New Task</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 flex-1 overflow-y-auto">
          <div className="space-y-2">
            <label className="text-sm font-medium">Title</label>
            <Input
              placeholder="Task title"
              value={newTask.title}
              onChange={(e) => setNewTask((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              placeholder="Describe the task requirements..."
              rows={4}
              value={newTask.description}
              onChange={(e) => setNewTask((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Deadline (optional)</label>
            <Input
              type="date"
              value={newTask.deadline}
              onChange={(e) => setNewTask((prev) => ({ ...prev, deadline: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tech Stacks</label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_TECH_STACKS.map((tech) => {
                const selected = newTask.techStacks.includes(tech);
                return (
                  (() => {
                    const c = TECH_STACK_COLORS[tech];
                    return (
                      <Badge
                        key={tech}
                        className={`cursor-pointer text-xs px-3 py-1.5 border transition-all ${
                          selected
                            ? (c ? `${c.bg} ${c.text} ${c.border} ${c.darkBg} ${c.darkText} ${c.darkBorder} ring-2 ring-offset-1 ring-primary/30` : 'bg-primary text-primary-foreground border-primary')
                            : 'bg-muted text-muted-foreground border-muted hover:bg-muted/80'
                        }`}
                        onClick={() => toggleTechStack(tech)}
                      >
                        {TECH_STACK_LABELS[tech] || tech}
                      </Badge>
                    );
                  })()
                );
              })}
            </div>
          </div>

          {/* Media Attachments */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Attachments (optional)</label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar"
              className="hidden"
              onChange={handleFileSelect}
            />
            <div
              className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/30"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-primary', 'bg-primary/5'); }}
              onDragLeave={(e) => { e.currentTarget.classList.remove('border-primary', 'bg-primary/5'); }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('border-primary', 'bg-primary/5');
                const dt = e.dataTransfer;
                if (dt.files.length > 0) {
                  const input = fileInputRef.current;
                  if (input) {
                    const dataTransfer = new DataTransfer();
                    Array.from(dt.files).forEach(f => dataTransfer.items.add(f));
                    input.files = dataTransfer.files;
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                  }
                }
              }}
            >
              <FiPaperclip className="h-5 w-5 mx-auto text-muted-foreground mb-1.5" />
              <p className="text-sm text-muted-foreground">
                Click or drag files here
              </p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">
                Images, videos, PDFs, docs up to 5MB each
              </p>
            </div>

            {mediaFiles.length > 0 && (
              <div className="space-y-2 mt-2">
                {mediaFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2.5"
                  >
                    {file.type.startsWith('image/') ? (
                      <img
                        src={file.url}
                        alt={file.name}
                        className="h-10 w-10 rounded object-cover shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0">
                        <FiPaperclip className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium truncate">{file.name}</p>
                      <p className="text-[12px] text-muted-foreground">{formatFileSize(file.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeMediaFile(file.id); }}
                      className="h-7 w-7 rounded-full hover:bg-muted flex items-center justify-center shrink-0 transition-colors"
                    >
                      <FiX className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={handleCreateTask}
            disabled={isCreating || !newTask.title.trim() || !newTask.description.trim()}
          >
            {isCreating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Create Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
