import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

/** A normal link, not an Inertia one, because the answer is a PDF file. */
export default function SlipDownload({
    href,
    className,
}: {
    href: string;
    className?: string;
}) {
    const { t } = useTranslation();

    return (
        <Button asChild variant="outline" size="sm" className={className}>
            <a href={href} download>
                <Download />
                {t('messages.common.download_slip')}
            </a>
        </Button>
    );
}
