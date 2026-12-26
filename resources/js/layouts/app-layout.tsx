import ConfirmDialogHost from '@/components/confirm-dialog';
import { ToastProvider } from '@/components/toast-provider';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import type { AppLayoutProps } from '@/types';

export default ({ children, breadcrumbs, ...props }: AppLayoutProps) => (
    <AppLayoutTemplate breadcrumbs={breadcrumbs} {...props}>
        {children}
        <ToastProvider />
        <ConfirmDialogHost />
    </AppLayoutTemplate>
);
