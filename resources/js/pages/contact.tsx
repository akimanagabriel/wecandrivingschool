import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTranslation } from '@/hooks/use-translation';
import { home } from '@/routes';

const PHONE = '+250783286489';
const PHONE_LABEL = '+250 783 286 489';
const EMAIL = 'mutsimbi01@gmail.com';

export default function Contact() {
    const { t } = useTranslation();

    const whatsappUrl = `https://wa.me/${PHONE.replace('+', '')}?text=${encodeURIComponent(t('welcome.contact_page.whatsapp_message'))}`;
    const emailUrl = `mailto:${EMAIL}?subject=${encodeURIComponent(t('welcome.contact_page.email_subject'))}&body=${encodeURIComponent(t('welcome.contact_page.email_body'))}`;

    const channels = [
        {
            icon: MessageCircle,
            name: t('welcome.contact_page.whatsapp'),
            detail: PHONE_LABEL,
            action: t('welcome.contact_page.whatsapp_action'),
            href: whatsappUrl,
            external: true,
        },
        {
            icon: Mail,
            name: t('welcome.contact_page.email'),
            detail: EMAIL,
            action: t('welcome.contact_page.email_action'),
            href: emailUrl,
        },
        {
            icon: Phone,
            name: t('welcome.contact_page.phone'),
            detail: PHONE_LABEL,
            action: t('welcome.contact_page.phone_action'),
            href: `tel:${PHONE}`,
        },
    ];

    return (
        <>
            <Head
                title={`${t('welcome.contact_page.title')} - We Can Driving School`}
            />
            <div className="flex min-h-screen flex-col bg-[#1B2A4A] text-white">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
                    <Link
                        href={home()}
                        className="flex items-center gap-2 text-sm font-medium text-white/70 transition hover:text-[#F5C518]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        {t('welcome.contact_page.back_home')}
                    </Link>
                    <LanguageSwitcher className="hover:bg-white/10 hover:text-white" />
                </header>

                <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-12">
                    <div className="mb-10 text-center">
                        <img
                            src="/logo.png"
                            alt="WeCanDrivingSchool"
                            className="mx-auto mb-4 h-20 w-auto"
                        />
                        <h1 className="mb-3 text-3xl font-bold tracking-tight">
                            {t('welcome.contact_page.title')}
                        </h1>
                        <p className="mx-auto max-w-xl text-sm font-medium text-white/60">
                            {t('welcome.contact_page.description')}
                        </p>
                    </div>

                    <div className="grid gap-5 md:grid-cols-3">
                        {channels.map((channel) => (
                            <div
                                key={channel.name}
                                className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 p-6 text-center"
                            >
                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5C518]/10">
                                    <channel.icon className="h-6 w-6 text-[#F5C518]" />
                                </div>
                                <h2 className="mb-1 text-lg font-bold">
                                    {channel.name}
                                </h2>
                                <p className="mb-5 text-sm break-all text-white/60">
                                    {channel.detail}
                                </p>
                                <a
                                    href={channel.href}
                                    {...(channel.external && {
                                        target: '_blank',
                                        rel: 'noopener noreferrer',
                                    })}
                                    className="mt-auto w-full rounded-xl bg-[#F5C518] px-4 py-3 text-sm font-bold text-[#1B2A4A] transition hover:bg-[#D4A800]"
                                >
                                    {channel.action}
                                </a>
                            </div>
                        ))}
                    </div>
                </main>
            </div>
        </>
    );
}
