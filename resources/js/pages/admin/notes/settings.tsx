import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';

type Settings = {
    free_pages: number;
    currency: string;
    premium_enabled: boolean;
    purchases_enabled: boolean;
    preview_enabled: boolean;
};

export default function NoteSettings({ settings }: { settings: Settings }) {
    const { t } = useTranslation();
    const form = useForm({
        ...settings,
        free_pages: String(settings.free_pages),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put('/admin/notes/settings', { preserveScroll: true });
    };

    const toggles = [
        'premium_enabled',
        'purchases_enabled',
        'preview_enabled',
    ] as const;

    return (
        <AppLayout
            breadcrumbs={[
                { title: t('admin.common.admin'), href: '/admin' },
                { title: t('notes_admin.title'), href: '/admin/notes' },
                {
                    title: t('notes_admin.settings.title'),
                    href: '/admin/notes/settings',
                },
            ]}
        >
            <Head title={t('notes_admin.settings.title')} />
            <div className="mx-auto w-full max-w-xl p-4 md:p-6">
                <Heading title={t('notes_admin.settings.title')} />
                <Card>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="free_pages">
                                    {t('notes_admin.settings.free_pages')}
                                </Label>
                                <Input
                                    id="free_pages"
                                    type="number"
                                    min={0}
                                    max={500}
                                    required
                                    value={form.data.free_pages}
                                    onChange={(e) =>
                                        form.setData(
                                            'free_pages',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    {t('notes_admin.settings.free_pages_help')}
                                </p>
                                <InputError message={form.errors.free_pages} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="currency">
                                    {t('notes_admin.settings.currency')}
                                </Label>
                                <Input
                                    id="currency"
                                    value={form.data.currency}
                                    readOnly
                                />
                                <InputError message={form.errors.currency} />
                            </div>
                            {toggles.map((key) => (
                                <label
                                    key={key}
                                    className="flex items-start gap-3 text-sm"
                                >
                                    <input
                                        type="checkbox"
                                        className="mt-1"
                                        checked={form.data[key]}
                                        onChange={(e) =>
                                            form.setData(key, e.target.checked)
                                        }
                                    />
                                    <span>
                                        {t(`notes_admin.settings.${key}`)}
                                        {key === 'premium_enabled' && (
                                            <span className="block text-xs text-muted-foreground">
                                                {t(
                                                    'notes_admin.settings.premium_enabled_help',
                                                )}
                                            </span>
                                        )}
                                    </span>
                                </label>
                            ))}
                            <Button type="submit" disabled={form.processing}>
                                {t('notes_admin.settings.save')}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
