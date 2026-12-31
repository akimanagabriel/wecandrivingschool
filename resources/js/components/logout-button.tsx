import { router } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { confirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { logout } from '@/routes';

/** Always in view, and asks first so a stray tap does not sign anyone out. */
export default function LogoutButton() {
    const { t } = useTranslation();

    const ask = async () => {
        const agreed = await confirmDialog({
            title: t('messages.logout.title'),
            message: t('messages.logout.message'),
            action: t('messages.nav.logout'),
        });

        if (agreed) {
            router.flushAll();
            router.post(logout().url);
        }
    };

    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={ask}
            aria-label={t('messages.nav.logout')}
            title={t('messages.nav.logout')}
            className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
            data-test="header-logout-button"
        >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">{t('messages.nav.logout')}</span>
        </Button>
    );
}
