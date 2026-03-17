import { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiCheckCircle, FiAlertCircle, FiClock, FiSend, FiX } from 'react-icons/fi';
import { useNotifications } from '@/hooks/useNotifications';
import type { Notification } from '@/api/notificationService';

const typeConfig: Record<Notification['type'], { icon: React.ElementType; color: string; bg: string }> = {
  review_started: { icon: FiClock, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/30' },
  review_complete: { icon: FiCheckCircle, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-950/30' },
  verdict_received: { icon: FiAlertCircle, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/30' },
  new_submission: { icon: FiSend, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-950/30' },
};

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const NotificationDropdown = () => {
  const { notifications, unreadCount, loading, isOpen, toast, setOpen, markAsRead, clearAll, dismissToast } =
    useNotifications();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handler);
    }
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen, setOpen]);

  const handleItemClick = async (n: Notification) => {
    if (!n.read) {
      await markAsRead(n.id);
    }
    setOpen(false);
    if (n.linkUrl) {
      navigate(n.linkUrl);
    }
  };

  const handleToastClick = (n: Notification) => {
    dismissToast();
    markAsRead(n.id);
    if (n.linkUrl) {
      navigate(n.linkUrl);
    }
  };

  return (
    <>
      {/* Toast notification - top right */}
      {toast && (
        <div className="fixed top-4 right-4 z-[9999] animate-in fade-in slide-in-from-top-2 duration-300">
          <div
            className={`flex items-start gap-3 w-80 rounded-lg border shadow-lg p-4 cursor-pointer bg-card ${typeConfig[toast.type]?.bg || ''}`}
            onClick={() => handleToastClick(toast)}
          >
            {(() => {
              const config = typeConfig[toast.type] || typeConfig.review_started;
              const Icon = config.icon;
              return (
                <div className={`mt-0.5 shrink-0 ${config.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              );
            })()}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.title}</p>
              <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{toast.message}</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                dismissToast();
              }}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bell icon + dropdown */}
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen(!isOpen)}
          className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <FiBell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-80 rounded-lg border bg-card shadow-lg z-50">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h3 className="text-sm font-semibold">Notifications</h3>
              {notifications.length > 0 && (
                <button
                  onClick={clearAll}
                  className="text-xs text-red-500 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No notifications yet
                </div>
              ) : (
                notifications.map((n) => {
                  const config = typeConfig[n.type] || typeConfig.review_started;
                  const Icon = config.icon;
                  return (
                    <button
                      key={n.id}
                      onClick={() => handleItemClick(n)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-accent/50 transition-colors border-b last:border-b-0 ${
                        !n.read ? 'bg-accent/20' : ''
                      }`}
                    >
                      <div className={`mt-0.5 shrink-0 ${config.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-sm truncate ${!n.read ? 'font-semibold' : 'font-medium'}`}>
                            {n.title}
                          </p>
                          {!n.read && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                          {n.message}
                        </p>
                        <p className="text-[10px] text-muted-foreground/70 mt-1">
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
