import { useState } from 'react';
import { FiSearch, FiChevronDown } from 'react-icons/fi';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQCategory {
  title: string;
  items: FAQItem[];
}

const sharedFAQs: FAQCategory[] = [
  {
    title: 'Getting Started',
    items: [
      {
        question: 'What is Ryft Code Review?',
        answer:
          'Ryft Code Review is an AI-powered platform that helps teams manage coding tasks, submit code for review, and receive automated feedback. It combines AI analysis with manual reviews from team leads to help developers improve their code quality.',
      },
      {
        question: 'How does the AI review process work?',
        answer:
          'When you submit a GitHub repository link, the system fetches your code and diffs, then sends them to an AI model (Google Gemini) for analysis. The AI reviews your code for bugs, best practices, security issues, and style — then returns inline comments with severity ratings and an overall score.',
      },
    ],
  },
  {
    title: 'Submissions & Reviews',
    items: [
      {
        question: 'How is the review score calculated?',
        answer:
          'The AI assigns a score from 1 to 10 based on code quality, correctness, readability, and adherence to best practices. Critical issues lower the score significantly, while warnings and suggestions have a smaller impact. Praise comments highlight things done well.',
      },
      {
        question: 'What do the severity levels (critical, warning, suggestion, praise) mean?',
        answer:
          'Critical (🚨) flags bugs, security vulnerabilities, or logic errors that must be fixed. Warning (⚠️) highlights potential problems or anti-patterns. Suggestion (💡) recommends improvements for readability or performance. Praise (⭐) recognizes well-written code.',
      },
      {
        question: 'Can I resubmit a task after review?',
        answer:
          'Yes. If your submission receives "changes requested," you can fix the issues and resubmit. The new submission will go through the same AI review process and be available for admin review.',
      },
    ],
  },
  {
    title: 'Scoring & Feedback',
    items: [
      {
        question: 'How do task deadlines work?',
        answer:
          'Each task has a deadline set by the admin. You can see upcoming deadlines on the Calendar page. Submitting before the deadline is recommended — late submissions may still be accepted but could affect your standing.',
      },
      {
        question: 'How does the leaderboard ranking work?',
        answer:
          'The leaderboard ranks employees by their average review score across all accepted submissions. Higher scores and more completed tasks improve your ranking. Only accepted submissions count toward your leaderboard position.',
      },
    ],
  },
];

const employeeFAQs: FAQCategory[] = [
  {
    title: 'Submissions & Reviews',
    items: [
      {
        question: 'How do I submit a task?',
        answer:
          'Navigate to "Submit Task" in the sidebar, select the task you want to submit for, paste your GitHub repository URL, and click Submit. The AI will automatically review your code and provide feedback.',
      },
      {
        question: 'Where can I see my feedback and scores?',
        answer:
          'Go to the "Feedback" page to see all review comments and scores across your submissions. You can also view detailed feedback for individual submissions from "My Tasks."',
      },
      {
        question: 'What happens after I submit my code?',
        answer:
          'After submission, the AI reviews your code within a few minutes and posts inline comments. Your submission then moves to "pending review" status, where an admin can accept it or request changes.',
      },
    ],
  },
];

const adminFAQs: FAQCategory[] = [
  {
    title: 'Managing Tasks & Teams',
    items: [
      {
        question: 'How do I create a new task?',
        answer:
          'From the Dashboard or Tasks page, click the "Create Task" button. Fill in the task title, description, deadline, and assign it to specific teams or tech stacks. The task will immediately become visible to assigned employees.',
      },
      {
        question: 'How do I accept or request changes on a submission?',
        answer:
          'Open a submission from the Tasks page and review the AI feedback and code. You can then click "Accept" to approve it or "Request Changes" to send it back for revisions with your comments.',
      },
      {
        question: 'How do I view team performance and analytics?',
        answer:
          'The Analytics page provides charts and metrics on team performance, submission rates, average scores, and trends over time. You can also view individual employee details from the Employees page.',
      },
      {
        question: 'What is the Skill Matrix?',
        answer:
          'The Skill Matrix (Tech Stack page) shows which technologies each team member is proficient in. It helps you assign tasks to the right people and identify skill gaps across your team.',
      },
    ],
  },
];

function buildFAQData(role: 'admin' | 'employee'): FAQCategory[] {
  const roleFAQs = role === 'admin' ? adminFAQs : employeeFAQs;
  const merged: FAQCategory[] = [];

  for (const category of sharedFAQs) {
    const roleCategory = roleFAQs.find((c) => c.title === category.title);
    if (roleCategory) {
      merged.push({
        title: category.title,
        items: [...category.items, ...roleCategory.items],
      });
    } else {
      merged.push(category);
    }
  }

  for (const category of roleFAQs) {
    if (!sharedFAQs.find((c) => c.title === category.title)) {
      merged.push(category);
    }
  }

  return merged;
}

function FAQItem({ item }: { item: FAQItem }) {
  const [open, setOpen] = useState(false);

  return (
    <button
      onClick={() => setOpen(!open)}
      className="w-full text-left border-b last:border-b-0 border-border/50"
    >
      <div className="flex items-center justify-between gap-3 py-4 px-1">
        <span className="text-[14px] font-medium">{item.question}</span>
        <FiChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </div>
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          <p className="text-[13px] text-muted-foreground leading-relaxed pb-4 px-1">
            {item.answer}
          </p>
        </div>
      </div>
    </button>
  );
}

interface FAQSectionProps {
  role: 'admin' | 'employee';
}

export const FAQSection = ({ role }: FAQSectionProps) => {
  const [search, setSearch] = useState('');
  const allCategories = buildFAQData(role);

  const filtered = allCategories
    .map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.question.toLowerCase().includes(search.toLowerCase()) ||
          item.answer.toLowerCase().includes(search.toLowerCase())
      ),
    }))
    .filter((category) => category.items.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="FAQ"
        description="Frequently asked questions about the Ryft Code Review platform"
      />

      <div className="relative max-w-md">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search questions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No questions match your search.
        </p>
      ) : (
        <div className="space-y-6">
          {filtered.map((category) => (
            <Card key={category.title}>
              <CardContent className="pt-2">
                <h2 className="text-[15px] font-semibold mb-1">{category.title}</h2>
                <div>
                  {category.items.map((item) => (
                    <FAQItem key={item.question} item={item} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
