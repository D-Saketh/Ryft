export const ROLES = {
  ADMIN: 'admin' as const,
  EMPLOYEE: 'employee' as const,
};

export const TASK_STATUSES = {
  PENDING_ANALYSIS: 'pending-analysis' as const,
  UNDER_REVIEW: 'under-review' as const,
  COMPLETED: 'completed' as const,
  REJECTED: 'rejected' as const,
};

export const TECH_STACKS = [
  'react',
  'angular',
  'vue',
  'nodejs',
  'express',
  'python',
  'django',
  'java',
  'spring',
  'typescript',
  'sql',
  'mongodb',
  'docker',
  'aws',
  'graphql',
  'nextjs',
  'tailwind',
  'csharp',
] as const;

export const TECH_STACK_LABELS: Record<string, string> = {
  react: 'React',
  angular: 'Angular',
  vue: 'Vue.js',
  nodejs: 'Node.js',
  express: 'Express',
  python: 'Python',
  django: 'Django',
  java: 'Java',
  spring: 'Spring Boot',
  typescript: 'TypeScript',
  sql: 'SQL',
  mongodb: 'MongoDB',
  docker: 'Docker',
  aws: 'AWS',
  graphql: 'GraphQL',
  nextjs: 'Next.js',
  tailwind: 'Tailwind CSS',
  csharp: 'C#',
};

export const TECH_STACK_COLORS: Record<string, { bg: string; text: string; border: string; darkBg: string; darkText: string; darkBorder: string }> = {
  react: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', darkBg: 'dark:bg-cyan-950/40', darkText: 'dark:text-cyan-400', darkBorder: 'dark:border-cyan-800' },
  angular: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', darkBg: 'dark:bg-red-950/40', darkText: 'dark:text-red-400', darkBorder: 'dark:border-red-800' },
  vue: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', darkBg: 'dark:bg-emerald-950/40', darkText: 'dark:text-emerald-400', darkBorder: 'dark:border-emerald-800' },
  nodejs: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', darkBg: 'dark:bg-green-950/40', darkText: 'dark:text-green-400', darkBorder: 'dark:border-green-800' },
  express: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-300', darkBg: 'dark:bg-gray-800/40', darkText: 'dark:text-gray-300', darkBorder: 'dark:border-gray-600' },
  python: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', darkBg: 'dark:bg-yellow-950/40', darkText: 'dark:text-yellow-400', darkBorder: 'dark:border-yellow-800' },
  django: { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-300', darkBg: 'dark:bg-green-950/40', darkText: 'dark:text-green-400', darkBorder: 'dark:border-green-700' },
  java: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', darkBg: 'dark:bg-orange-950/40', darkText: 'dark:text-orange-400', darkBorder: 'dark:border-orange-800' },
  spring: { bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-200', darkBg: 'dark:bg-lime-950/40', darkText: 'dark:text-lime-400', darkBorder: 'dark:border-lime-800' },
  typescript: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', darkBg: 'dark:bg-blue-950/40', darkText: 'dark:text-blue-400', darkBorder: 'dark:border-blue-800' },
  sql: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', darkBg: 'dark:bg-indigo-950/40', darkText: 'dark:text-indigo-400', darkBorder: 'dark:border-indigo-800' },
  mongodb: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', darkBg: 'dark:bg-green-950/40', darkText: 'dark:text-green-400', darkBorder: 'dark:border-green-800' },
  docker: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', darkBg: 'dark:bg-sky-950/40', darkText: 'dark:text-sky-400', darkBorder: 'dark:border-sky-800' },
  aws: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', darkBg: 'dark:bg-amber-950/40', darkText: 'dark:text-amber-400', darkBorder: 'dark:border-amber-800' },
  graphql: { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200', darkBg: 'dark:bg-pink-950/40', darkText: 'dark:text-pink-400', darkBorder: 'dark:border-pink-800' },
  nextjs: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-300', darkBg: 'dark:bg-slate-800/40', darkText: 'dark:text-slate-300', darkBorder: 'dark:border-slate-600' },
  tailwind: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', darkBg: 'dark:bg-teal-950/40', darkText: 'dark:text-teal-400', darkBorder: 'dark:border-teal-800' },
  csharp: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', darkBg: 'dark:bg-purple-950/40', darkText: 'dark:text-purple-400', darkBorder: 'dark:border-purple-800' },
};

export const STATUS_LABELS: Record<string, string> = {
  'pending-analysis': 'Pending Analysis',
  'under-review': 'Under Review',
  completed: 'Completed',
  rejected: 'Rejected',
};
