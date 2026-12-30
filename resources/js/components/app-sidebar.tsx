import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/types/translation-keys';
import { Link, router } from '@inertiajs/react';
import {
    BarChart3,
    BookOpen,
    CreditCard,
    HelpCircle,
    LayoutGrid,
    Link2Icon,
    NotebookText,
    Tag,
    Users,
} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useWeCanAuth } from '@/hooks/use-wecan-auth';
import type { NavItem } from '@/types';

type TranslatedNavItem = Omit<NavItem, 'title'> & {
    titleKey: TranslationKey;
};

const studentNavItems: TranslatedNavItem[] = [
    {
        titleKey: 'messages.nav.dashboard',
        href: '/student/dashboard',
        icon: LayoutGrid,
    },
    {
        titleKey: 'messages.nav.pricing_plans',
        href: '/student/payment',
        icon: CreditCard,
    },
    {
        titleKey: 'messages.nav.notes',
        href: '/student/notes',
        icon: NotebookText,
    },
];

const adminNavItems: TranslatedNavItem[] = [
    { titleKey: 'messages.nav.overview', href: '/admin', icon: BarChart3 },
    {
        titleKey: 'messages.nav.questions',
        href: '/admin/questions',
        icon: HelpCircle,
    },
    { titleKey: 'messages.nav.users', href: '/admin/users', icon: Users },
    {
        titleKey: 'messages.nav.premium_notes',
        href: '/admin/notes',
        icon: NotebookText,
    },
    {
        titleKey: 'messages.nav.payments',
        href: '/admin/payments',
        icon: CreditCard,
    },
    {
        titleKey: 'messages.nav.pricing_plans',
        href: '/admin/pricing-plans',
        icon: Tag,
    },
    {
        titleKey: 'messages.nav.links',
        href: '/admin/shared-links',
        icon: Link2Icon,
    },
];

export function AppSidebar() {
    const { t } = useTranslation();
    const { isAdmin } = useWeCanAuth();

    const mainNavItems: NavItem[] = (
        isAdmin ? adminNavItems : studentNavItems
    ).map(({ titleKey, ...item }) => ({ ...item, title: t(titleKey) }));

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton className="h-40" size="lg" asChild>
                            <Link
                                href={isAdmin ? '/admin' : '/student/dashboard'}
                                prefetch
                                className="flex"
                            >
                                <img
                                    className="h-full w-full object-contain"
                                    src="/logo.png"
                                    alt="We Can Driving School"
                                />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {/* Take Quiz shortcut for students */}
                {!isAdmin && (
                    <SidebarGroup className="px-2 pt-3 pb-0">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    tooltip={{
                                        children: t('messages.nav.start_quiz'),
                                    }}
                                    onClick={() => router.post('/quiz/start')}
                                    className="h-10 cursor-pointer bg-primary font-semibold text-primary-foreground group-data-[collapsible=icon]:justify-center hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/80 active:text-primary-foreground"
                                >
                                    <BookOpen />
                                    <span className="group-data-[collapsible=icon]:hidden">
                                        {t('messages.nav.start_quiz')}
                                    </span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroup>
                )}
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
