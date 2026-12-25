import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/use-translation';
import type { NoteSummary } from '@/types/notes';

/** FREE, PREMIUM, Purchased or Access granted. */
export default function NoteAccessBadge({ note }: { note: NoteSummary }) {
    const { t } = useTranslation();

    if (note.access === 'purchase') {
        return <Badge variant="success">{t('notes.badge.purchased')}</Badge>;
    }

    if (note.access === 'grant') {
        return <Badge variant="success">{t('notes.badge.granted')}</Badge>;
    }

    return note.locked_pages === 0 || note.access === 'free' ? (
        <Badge variant="secondary">{t('notes.badge.free')}</Badge>
    ) : (
        <Badge>{t('notes.badge.premium')}</Badge>
    );
}
