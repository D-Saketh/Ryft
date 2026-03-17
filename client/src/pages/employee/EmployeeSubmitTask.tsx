import { useState, useEffect, useRef, DragEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useTaskStore } from '@/store/taskStore';
import { analysisService } from '@/api/analysisService';
import { PageHeader } from '@/components/common/PageHeader';
import { isValidGitHubUrl } from '@/utils/validators';
import { Loader2, X, Upload, FileText } from 'lucide-react';
import { FiGithub } from 'react-icons/fi';

const EmployeeSubmitTask = () => {
  const { currentUser } = useAuth();
  const { tasks, isLoading: tasksLoading, fetchTasks, submitRepo } = useTaskStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [selectedTaskId, setSelectedTaskId] = useState(searchParams.get('taskId') || '');
  const [repoUrl, setRepoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<{ name: string; url: string; type: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!selectedTaskId) newErrors.taskId = 'Please select a task';
    if (!repoUrl.trim()) newErrors.repoUrl = 'GitHub repo URL is required';
    else if (!isValidGitHubUrl(repoUrl)) newErrors.repoUrl = 'Enter a valid GitHub URL';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddFiles = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files).slice(0, 5 - mediaFiles.length);
    if (newFiles.length === 0) return;
    setMediaFiles((prev) => [...prev, ...newFiles]);
    newFiles.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        setMediaPreviews((prev) => [...prev, {
          name: f.name,
          url: reader.result as string,
          type: f.type,
        }]);
      };
      reader.readAsDataURL(f);
    });
  };

  const handleRemoveFile = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
    setMediaPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleAddFiles(e.dataTransfer.files);
  };

  const handleSubmit = async () => {
    if (!validate() || !currentUser) return;
    setIsSubmitting(true);
    setAnalyzeError(null);
    let submissionCreated = false;
    try {
      const mediaAttachments = mediaPreviews.length > 0
        ? mediaPreviews.map(p => ({ name: p.name, type: p.type, url: p.url }))
        : undefined;
      const submission = await submitRepo(selectedTaskId, repoUrl, notes, mediaAttachments);
      submissionCreated = true;
      setIsSubmitting(false);
      setIsAnalyzing(true);
      await analysisService.pollSubmission(submission.id);
      setIsAnalyzing(false);
      navigate(`/employee/tasks/${selectedTaskId}`);
    } catch (err: any) {
      if (submissionCreated) {
        setIsSubmitting(false);
        setIsAnalyzing(false);
        setAnalyzeError(err?.message || 'Analysis failed or timed out. Check your task history for results.');
      } else {
        setIsSubmitting(false);
        setAnalyzeError(err?.response?.data?.error || err?.message || 'Failed to submit. Please try again.');
      }
    }
  };

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-foreground" />
        <div className="text-center">
          <p className="text-[17px] font-semibold">Analyzing your code...</p>
          <p className="text-[15px] text-muted-foreground mt-1">
            The AI is reviewing your repository. This may take a minute.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Submit Task" description="Submit your GitHub repository for review" />

      <Card>
        <CardHeader>
          <CardTitle className="text-[17px] font-semibold">Task Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Task Selection */}
          <div>
            <label className="text-[15px] font-medium mb-1.5 block">
              Title <span className="text-destructive">*</span>
            </label>
            {tasksLoading ? (
              <div className="flex items-center gap-2 text-[15px] text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading tasks...
              </div>
            ) : (
              <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                <SelectTrigger className="w-full h-10 text-[15px]">
                  <SelectValue placeholder="Select a task..." />
                </SelectTrigger>
                <SelectContent>
                  {tasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                  {tasks.length === 0 && (
                    <SelectItem value="__none" disabled>
                      No tasks available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
            {errors.taskId && <p className="text-[13px] text-destructive mt-1">{errors.taskId}</p>}
          </div>

          {/* Description / Notes */}
          <div>
            <label className="text-[15px] font-medium mb-1.5 block">
              Description <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder="Describe what you built, the approach, and any challenges..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="text-[15px] min-h-[120px] resize-y"
            />
          </div>

          {/* Repository Link */}
          <div>
            <label className="text-[15px] font-medium mb-1.5 block">
              <FiGithub className="inline h-[16px] w-[16px] mr-1.5 -mt-0.5" />
              Repository Link <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="https://github.com/username/repo"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              className="text-[15px] h-10"
            />
            {errors.repoUrl && <p className="text-[13px] text-destructive mt-1">{errors.repoUrl}</p>}
          </div>

          {/* Attach Files */}
          <div>
            <label className="text-[15px] font-medium mb-1.5 block">
              <FileText className="inline h-[16px] w-[16px] mr-1.5 -mt-0.5" />
              Attach Files
              <span className="text-muted-foreground font-normal ml-2 text-[13px]">(Optional)</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={(e) => { handleAddFiles(e.target.files); e.target.value = ''; }}
            />

            {/* Dropzone */}
            <div
              onClick={() => mediaFiles.length < 5 && fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`
                relative rounded-lg border-2 border-dashed cursor-pointer transition-colors
                ${isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-muted-foreground/40'
                }
                ${mediaFiles.length >= 5 ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              <div className="flex flex-col items-center justify-center py-10 px-4">
                <Upload className="h-8 w-8 text-muted-foreground/60 mb-3" />
                <p className="text-[15px] font-medium text-foreground">Click to upload files</p>
                <p className="text-[13px] text-muted-foreground mt-0.5">or drag and drop</p>
                <p className="text-[12px] text-muted-foreground/70 mt-1.5">
                  Images, PDF, or text files (max 10MB each)
                </p>
              </div>
            </div>

            {/* File Previews */}
            {mediaPreviews.length > 0 && (
              <div className="mt-3 space-y-2">
                {mediaPreviews.map((preview, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-2.5"
                  >
                    {preview.type.startsWith('image/') ? (
                      <img
                        src={preview.url}
                        alt={preview.name}
                        className="h-10 w-10 rounded object-cover shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium truncate">{preview.name}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {(mediaFiles[i]?.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleRemoveFile(i); }}
                      className="h-7 w-7 rounded-full hover:bg-muted flex items-center justify-center shrink-0 transition-colors"
                    >
                      <X className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {analyzeError && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
              <p className="text-[13px] text-destructive">{analyzeError}</p>
            </div>
          )}

          <div className="flex gap-2.5 justify-end pt-2">
            <Button variant="outline" onClick={() => navigate('/employee/dashboard')}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                'Submit for Review'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeeSubmitTask;
