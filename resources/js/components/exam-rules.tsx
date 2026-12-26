import { usePage } from '@inertiajs/react';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import type { ExamRules } from '@/types/wecan';

export function useExamRules(): ExamRules {
    return usePage<{ rules: ExamRules }>().props.rules;
}

/** "Pass mark: 12/20 (60%)" */
export function PassMark({ className }: { className?: string }) {
    const { t } = useTranslation();
    const rules = useExamRules();

    return (
        <span className={cn('text-xs text-muted-foreground', className)}>
            {t('messages.rules.pass_mark', {
                marks: rules.passMarks,
                questions: rules.questions,
                percent: rules.passScore,
            })}
        </span>
    );
}

export function PasswordRule() {
    const { t } = useTranslation();
    const rules = useExamRules();

    return (
        <p className="text-xs text-muted-foreground">
            {t('messages.rules.password', { count: rules.passwordMin })}
        </p>
    );
}
