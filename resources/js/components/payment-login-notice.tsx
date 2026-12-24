import { Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useTranslation } from '@/hooks/use-translation';

/** Tells a visitor on the way to payment why an account is needed. */
export default function PaymentLoginNotice() {
    const { t } = useTranslation();

    return (
        <Alert className="mb-6 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
            <Info />
            <AlertTitle className="line-clamp-none">
                {t('auth.payment_notice.title')}
            </AlertTitle>
            <AlertDescription className="text-current">
                {t('auth.payment_notice.description')}
            </AlertDescription>
        </Alert>
    );
}
