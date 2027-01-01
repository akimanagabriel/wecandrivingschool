import { LanguageSwitcher } from '@/components/language-switcher';
import { Breadcrumbs } from '@/components/breadcrumbs';
import LogoutButton from '@/components/logout-button';
import NotificationBell from '@/components/notification-bell';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex min-w-0 items-center gap-2 overflow-hidden">
                <SidebarTrigger className="-ml-1" />
                {/* Phones show only the current page, on one line */}
                <div className="min-w-0 max-sm:[&_li]:block max-sm:[&_li]:truncate max-sm:[&_li:not(:last-child)]:hidden max-sm:[&_ol]:flex-nowrap">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
                <NotificationBell />
                <LanguageSwitcher />
                <LogoutButton />
            </div>
        </header>
    );
}
