import { TECH_STACK_LABELS, TECH_STACK_COLORS } from '@/utils/constants';

interface TechStackChipProps {
  tech: string;
  size?: 'sm' | 'md';
  className?: string;
}

const defaultColor = {
  bg: 'bg-muted', text: 'text-muted-foreground', border: 'border-border',
  darkBg: '', darkText: '', darkBorder: '',
};

export const TechStackChip = ({ tech, size = 'sm', className = '' }: TechStackChipProps) => {
  const c = TECH_STACK_COLORS[tech] || defaultColor;
  const sizeClasses = size === 'sm'
    ? 'text-[11px] px-2 py-0.5'
    : 'text-[12px] px-2.5 py-0.5';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${c.bg} ${c.text} ${c.border} ${c.darkBg} ${c.darkText} ${c.darkBorder} ${sizeClasses} ${className}`}
    >
      {TECH_STACK_LABELS[tech] || tech}
    </span>
  );
};
