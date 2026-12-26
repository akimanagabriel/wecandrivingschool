// resources/js/pages/admin/shared-links/stats.tsx
import { useExamRules } from '@/components/exam-rules';
import { useTranslation } from '@/hooks/use-translation';
import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Copy,
    CheckCircle,
    Users,
    Calendar,
    TrendingUp,
    MapPin,
    Award,
    Eye,
    Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';
import { toast } from 'sonner';

interface Session {
    accessed_at: string;
    ip_address: string;
    score: number | null;
    is_passed: boolean;
}

interface Props {
    link: {
        created_at: string | number | Date;
        id: number;
        name: string;
        token: string;
        max_uses: number;
        used_count: number;
        remaining_uses: number;
        expires_at: string | null;
        url: string;
    };
    sessions: Session[];
    total_attempts: number;
    average_score: number;
    pass_rate: number;
}

export default function SharedLinksStats({
    link,
    sessions,
    total_attempts,
    average_score,
    pass_rate,
}: Props) {
    const { t, formatDate } = useTranslation();
    const { passScore } = useExamRules();
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('billing.admin'), href: '/admin' },
        { title: t('billing.links.breadcrumb'), href: '/admin/shared-links' },
        { title: t('billing.stats.breadcrumb'), href: '#' },
    ];
    const [copied, setCopied] = useState(false);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(link.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success(t('billing.stats.copied'));
    };

    const getScoreColor = (score: number | null) => {
        if (!score) return 'text-gray-400';
        if (score >= passScore) return 'text-green-600';
        return 'text-red-600';
    };

    const getScoreBadge = (score: number | null) => {
        if (!score) return null;
        if (score >= passScore) {
            return (
                <Badge variant="default" className="bg-green-500">
                    {t('billing.stats.passed')}
                </Badge>
            );
        }
        return <Badge variant="destructive">{t('billing.stats.failed')}</Badge>;
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('billing.stats.head', { name: link.name })} />
            <div className="flex flex-col gap-6 p-4 md:p-6">
                {/* Header with back button */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.get('/admin/shared-links')}
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />{' '}
                            {t('billing.stats.back')}
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold">
                                {t('billing.stats.title')}
                            </h1>
                            <p className="text-muted-foreground">
                                {t('billing.stats.overview', {
                                    name: link.name,
                                })}
                            </p>
                        </div>
                    </div>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        window.open(link.url, '_blank')
                                    }
                                >
                                    <Eye className="mr-2 h-4 w-4" />{' '}
                                    {t('billing.stats.preview')}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                {t('billing.stats.open_new_tab')}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>

                {/* Link Info Card */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('billing.stats.information')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">
                                    {t('billing.stats.name')}
                                </div>
                                <div className="mt-1 font-medium">
                                    {link.name}
                                </div>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">
                                    {t('billing.stats.token')}
                                </div>
                                <code className="mt-1 block rounded bg-muted px-2 py-1 text-xs">
                                    {link.token}
                                </code>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">
                                    {t('billing.stats.url')}
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                    <code className="flex-1 truncate rounded bg-muted px-2 py-1 text-xs">
                                        {link.url}
                                    </code>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={copyToClipboard}
                                    >
                                        {copied ? (
                                            <CheckCircle className="h-4 w-4" />
                                        ) : (
                                            <Copy className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">
                                    {t('billing.stats.expiration')}
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>
                                        {link.expires_at
                                            ? formatDate(
                                                  link.expires_at,
                                                  'datetime',
                                              )
                                            : t('billing.stats.never_expires')}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">
                                    {t('billing.stats.usage')}
                                </div>
                                <div className="mt-2">
                                    <div className="mb-1 flex justify-between text-sm">
                                        <span>
                                            {t('billing.stats.used', {
                                                used: link.used_count,
                                                max: link.max_uses,
                                            })}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {t('billing.stats.remaining', {
                                                count: link.remaining_uses,
                                            })}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-muted">
                                        <div
                                            className="h-2 rounded-full bg-primary transition-all"
                                            style={{
                                                width: `${(link.used_count / link.max_uses) * 100}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div>
                                <div className="text-sm font-medium text-muted-foreground">
                                    {t('billing.stats.created')}
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <span>
                                        {formatDate(
                                            link.created_at,
                                            'datetime',
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Stats Cards */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {t('billing.stats.total_attempts')}
                            </CardTitle>
                            <Users className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {total_attempts}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {t('billing.stats.total_clicks', {
                                    count: link.used_count,
                                })}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {t('billing.stats.average_score')}
                            </CardTitle>
                            <TrendingUp className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {average_score}%
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {t('billing.stats.across_attempts')}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {t('billing.stats.pass_rate')}
                            </CardTitle>
                            <Award className="h-4 w-4 text-yellow-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {pass_rate}%
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {t('billing.stats.passed_of', {
                                    passed: Math.round(
                                        (pass_rate / 100) * total_attempts,
                                    ),
                                    total: total_attempts,
                                })}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Sessions Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('billing.stats.sessions')}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                            {t('billing.stats.sessions_description')}
                        </p>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>
                                        {t('billing.stats.access_time')}
                                    </TableHead>
                                    <TableHead>
                                        {t('billing.stats.ip')}
                                    </TableHead>
                                    <TableHead>
                                        {t('billing.stats.score')}
                                    </TableHead>
                                    <TableHead>
                                        {t('billing.stats.result')}
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sessions.length == 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={4}
                                            className="py-8 text-center text-muted-foreground"
                                        >
                                            {t('billing.stats.empty')}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    sessions.map((session, idx) => (
                                        <TableRow key={idx}>
                                            <TableCell className="whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="h-3 w-3 text-muted-foreground" />
                                                    <span>
                                                        {formatDate(
                                                            session.accessed_at,
                                                            'datetime',
                                                        )}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="h-3 w-3 text-muted-foreground" />
                                                    <code className="text-xs">
                                                        {session.ip_address ||
                                                            t(
                                                                'billing.stats.unknown',
                                                            )}
                                                    </code>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {session.score !== null ? (
                                                    <span
                                                        className={`font-medium ${getScoreColor(session.score)}`}
                                                    >
                                                        {session.score}%
                                                    </span>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {session.score !== null &&
                                                    getScoreBadge(
                                                        session.score,
                                                    )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
