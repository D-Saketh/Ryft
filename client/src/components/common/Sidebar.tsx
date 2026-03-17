import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  FiHome, FiList, FiUsers, FiLayers, FiGrid, FiUpload, FiClock, FiMessageSquare, FiUser,
  FiPieChart, FiAward, FiHelpCircle, FiCompass
} from 'react-icons/fi';
import { TOUR_TRIGGER_EVENT } from '@/components/common/HomeTour';

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  description?: string;
  submenu?: NavItem[];
  tourId?: string;
}

const adminNav: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: FiHome,
    description: 'Overview and analytics',
    tourId: 'sidebar-dashboard',
  },
  {
    label: 'Tasks',
    path: '/admin/tasks',
    icon: FiList,
    description: 'Manage all task submissions',
    tourId: 'sidebar-tasks',
  },
  {
    label: 'Employees',
    path: '/admin/employees',
    icon: FiUsers,
    description: 'Team member management',
    tourId: 'sidebar-employees',
  },
  {
    label: 'Teams',
    path: '/admin/teams',
    icon: FiLayers,
    description: 'Team organization',
  },
  {
    label: 'Tech Stack',
    path: '/admin/tech-stack-members',
    icon: FiGrid,
    description: 'Technology expertise',
  },
  {
    label: 'Analytics',
    path: '/admin/analytics',
    icon: FiPieChart,
    description: 'Team analytics',
    tourId: 'sidebar-analytics',
  },
  {
    label: 'Leaderboard',
    path: '/admin/leaderboard',
    icon: FiAward,
    description: 'Employee rankings',
    tourId: 'sidebar-leaderboard',
  },
  {
    label: 'FAQ',
    path: '/admin/faq',
    icon: FiHelpCircle,
    description: 'Help & common questions',
    tourId: 'sidebar-faq',
  },
];

const employeeNav: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/employee/dashboard',
    icon: FiHome,
    description: 'Your personal overview',
    tourId: 'sidebar-dashboard',
  },
  {
    label: 'Submit Task',
    path: '/employee/submit',
    icon: FiUpload,
    description: 'Upload your work',
    tourId: 'sidebar-submit',
  },
  {
    label: 'My Tasks',
    path: '/employee/tasks',
    icon: FiClock,
    description: 'Tasks and submission history',
    tourId: 'sidebar-my-tasks',
  },
  {
    label: 'Feedback',
    path: '/employee/feedback',
    icon: FiMessageSquare,
    description: 'Review and comments',
    tourId: 'sidebar-feedback',
  },
  {
    label: 'Leaderboard',
    path: '/employee/leaderboard',
    icon: FiAward,
    description: 'Team rankings',
    tourId: 'sidebar-leaderboard',
  },
  {
    label: 'FAQ',
    path: '/employee/faq',
    icon: FiHelpCircle,
    description: 'Help & common questions',
    tourId: 'sidebar-faq',
  },
  {
    label: 'Profile',
    path: '/employee/profile',
    icon: FiUser,
    description: 'Account settings',
  },
];

interface SidebarProps {
  role: 'admin' | 'employee';
}

export const Sidebar = ({ role }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = role === 'admin' ? adminNav : employeeNav;

  return (
    <nav className="w-[280px] min-h-[calc(100vh-64px)] border-r bg-sidebar">
      {/* Navigation */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-2">
          
          {/* Navigation Items */}
          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path ||
                (item.path !== `/${role}/dashboard` && location.pathname.startsWith(item.path));
              
              return (
                <div key={item.path}>
                  {item.submenu ? (
                    // Parent with submenu
                    <div>
                      <button
                        onClick={() => navigate(item.path)}
                        className={cn(
                          'w-full flex items-center justify-between p-3 rounded-lg text-[14px] font-medium transition-colors group',
                          isActive
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-lg'
                            : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-3">
                            <item.icon className="h-[18px] w-[18px]" />
                            <div className="text-left">
                              <p className="font-semibold">{item.label}</p>
                              {item.description && (
                                <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        <FiList className="h-4 w-4 text-muted-foreground group-hover:text-sidebar-accent-foreground" />
                      </button>
                      
                      {/* Submenu items */}
                      {isActive && item.submenu && (
                        <div className="mt-2 pl-6 space-y-1">
                          {item.submenu.map((subItem) => (
                            <button
                              key={subItem.path}
                              onClick={() => navigate(subItem.path)}
                              className={cn(
                                'w-full flex items-center gap-3 p-2 rounded-md text-[13px] transition-colors',
                                location.pathname === subItem.path
                                  ? 'bg-sidebar-accent/30 text-sidebar-accent-foreground'
                                  : 'text-muted-foreground hover:bg-sidebar-accent/20 hover:text-sidebar-accent-foreground'
                              )}
                            >
                              <subItem.icon className="h-4 w-4" />
                              <div className="text-left">
                                <p className="font-medium">{subItem.label}</p>
                                {subItem.description && (
                                  <p className="text-xs text-muted-foreground">{subItem.description}</p>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Regular item */
                    <button
                      key={item.path}
                      onClick={() => navigate(item.path)}
                      data-tour={item.tourId}
                      className={cn(
                        'w-full flex items-center gap-3 p-3 rounded-lg text-[14px] font-medium transition-colors group',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-lg'
                          : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground'
                      )}
                    >
                      <item.icon className="h-4.5 w-4.5" />
                      <div className="flex-1 text-left">
                        <p className="font-semibold">{item.label}</p>
                        {item.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                        )}
                      </div>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border mt-auto space-y-3">
        <button
          onClick={() => window.dispatchEvent(new CustomEvent(TOUR_TRIGGER_EVENT))}
          className="w-full flex items-center gap-2 p-2 rounded-lg text-[13px] font-medium text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors"
        >
          <FiCompass className="h-4 w-4" />
          Take a Tour
        </button>
      </div>
    </nav>
  );
};
