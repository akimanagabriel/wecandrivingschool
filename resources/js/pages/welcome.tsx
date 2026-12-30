// resources/js/Pages/welcome.tsx
import { useExamRules } from '@/components/exam-rules';
import { Head, Link, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef } from 'react';
import {
    BookOpen,
    CheckCircle,
    Clock,
    Mail,
    Phone,
    Play,
    Shield,
    Star,
    Users,
    Car,
    Zap,
    ChevronLeft,
    ChevronRight,
    Pause,
    Play as PlayIcon,
    FileText,
    TrafficCone,
    Gauge,
    LifeBuoy,
    Ambulance,
    PenTool,
    CreditCard,
    Award,
    Menu,
    X,
    ArrowRight,
    MapPin as MapPinIcon,
    CarFront,
} from 'lucide-react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTranslation } from '@/hooks/use-translation';
import { contact, dashboard, login, register } from '@/routes';
import type { TranslationKey } from '@/types/translation-keys';
import { PricingPlan } from '@/types/wecan';

interface WelcomeProps {
    canRegister?: boolean;
    plans?: PricingPlan[];
    publicQuizUrl?: string;
}

// ── Branded school cars shown in the hero slider ──
const carImages: {
    id: number;
    url: string;
    altKey: TranslationKey;
    titleKey: TranslationKey;
    subtitleKey: TranslationKey;
}[] = [
    {
        id: 2,
        url: '/images/cars/white.webp',
        altKey: 'welcome.slides.rules.alt',
        titleKey: 'welcome.slides.rules.title',
        subtitleKey: 'welcome.slides.rules.subtitle',
    },
    {
        id: 3,
        url: '/images/cars/blue.webp',
        altKey: 'welcome.slides.first_time.alt',
        titleKey: 'welcome.slides.first_time.title',
        subtitleKey: 'welcome.slides.first_time.subtitle',
    },
    {
        id: 1,
        url: '/images/cars/green.webp',
        altKey: 'welcome.slides.confidence.alt',
        titleKey: 'welcome.slides.confidence.title',
        subtitleKey: 'welcome.slides.confidence.subtitle',
    },
    {
        id: 4,
        url: '/images/cars/red.webp',
        altKey: 'welcome.slides.vehicles.alt',
        titleKey: 'welcome.slides.vehicles.title',
        subtitleKey: 'welcome.slides.vehicles.subtitle',
    },
    {
        id: 5,
        url: '/images/cars/silver-auto-ecole.webp',
        altKey: 'welcome.slides.scheduling.alt',
        titleKey: 'welcome.slides.scheduling.title',
        subtitleKey: 'welcome.slides.scheduling.subtitle',
    },
];

// ── Gallery images for the car display section ──
const galleryCars: {
    id: number;
    url: string;
    altKey: TranslationKey;
    labelKey: TranslationKey;
    icon: typeof Car;
}[] = [
    {
        id: 1,
        url: '/images/cars/white-auto-ecole.webp',
        altKey: 'welcome.fleet.white.alt',
        labelKey: 'welcome.fleet.white.label',
        icon: CarFront,
    },
    {
        id: 2,
        url: '/images/cars/silver.webp',
        altKey: 'welcome.fleet.silver.alt',
        labelKey: 'welcome.fleet.silver.label',
        icon: Car,
    },
    {
        id: 3,
        url: '/images/cars/blue.webp',
        altKey: 'welcome.fleet.blue.alt',
        labelKey: 'welcome.fleet.blue.label',
        icon: CarFront,
    },
    {
        id: 4,
        url: '/images/cars/red.webp',
        altKey: 'welcome.fleet.red.alt',
        labelKey: 'welcome.fleet.red.label',
        icon: Car,
    },
];

export default function Welcome({
    canRegister = true,
    plans = [],
    publicQuizUrl = '',
}: WelcomeProps) {
    const { auth } = usePage().props as { auth: { user?: unknown } };
    const { t } = useTranslation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // ── Carousel state ──
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const slideInterval = useRef<NodeJS.Timeout | null>(null);

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % carImages.length);
    };

    const prevSlide = () => {
        setCurrentSlide(
            (prev) => (prev - 1 + carImages.length) % carImages.length,
        );
    };

    const goToSlide = (index: number) => {
        setCurrentSlide(index);
    };

    // ── Auto-slide effect ──
    useEffect(() => {
        if (isPaused) {
            if (slideInterval.current) {
                clearInterval(slideInterval.current);
                slideInterval.current = null;
            }
            return;
        }

        slideInterval.current = setInterval(nextSlide, 5000);

        return () => {
            if (slideInterval.current) {
                clearInterval(slideInterval.current);
                slideInterval.current = null;
            }
        };
    }, [isPaused]);

    const rules = useExamRules();

    // ── Stats ──
    const stats = [
        { value: '400+', label: t('welcome.stats.questions'), icon: FileText },
        {
            value: t('welcome.stats.duration'),
            label: t('welcome.stats.timed'),
            icon: Clock,
        },
        { value: '5', label: t('welcome.stats.categories'), icon: BookOpen },
        {
            value: `${rules.passMarks}/${rules.questions}`,
            label: `${t('welcome.stats.pass_mark')} (${rules.passScore}%)`,
            icon: Award,
        },
    ];

    const features = [
        {
            icon: BookOpen,
            title: t('welcome.features.bank.title'),
            desc: t('welcome.features.bank.description'),
        },
        {
            icon: Clock,
            title: t('welcome.features.timer.title'),
            desc: t('welcome.features.timer.description'),
        },
        {
            icon: CheckCircle,
            title: t('welcome.features.feedback.title'),
            desc: t('welcome.features.feedback.description'),
        },
        {
            icon: Shield,
            title: t('welcome.features.secure.title'),
            desc: t('welcome.features.secure.description'),
        },
    ];

    const categories = [
        {
            icon: TrafficCone,
            name: t('welcome.categories.road_signs'),
            count: 80,
            color: 'text-red-500',
        },
        {
            icon: FileText,
            name: t('welcome.categories.traffic_rules'),
            count: 80,
            color: 'text-blue-500',
        },
        {
            icon: Gauge,
            name: t('welcome.categories.vehicle_control'),
            count: 80,
            color: 'text-green-500',
        },
        {
            icon: LifeBuoy,
            name: t('welcome.categories.road_safety'),
            count: 80,
            color: 'text-orange-500',
        },
        {
            icon: Ambulance,
            name: t('welcome.categories.first_aid'),
            count: 80,
            color: 'text-red-600',
        },
    ];

    const testimonials = [
        {
            name: 'Jean Bosco M.',
            text: t('welcome.testimonials.jean'),
            rating: 5,
        },
        {
            name: 'Amina K.',
            text: t('welcome.testimonials.amina'),
            rating: 5,
        },
        {
            name: 'Patrick N.',
            text: t('welcome.testimonials.patrick'),
            rating: 5,
        },
    ];

    const navLinks = [
        { label: t('welcome.nav.features'), href: '#features' },
        { label: t('welcome.nav.pricing'), href: '#pricing' },
        { label: t('welcome.nav.categories'), href: '#categories' },
        { label: t('welcome.nav.testimonials'), href: '#testimonials' },
        { label: t('welcome.nav.contact'), href: contact().url },
    ];

    const steps = [
        {
            step: '01',
            title: t('welcome.steps.account.title'),
            desc: t('welcome.steps.account.description'),
            icon: PenTool,
        },
        {
            step: '02',
            title: t('welcome.steps.plan.title'),
            desc: t('welcome.steps.plan.description'),
            icon: CreditCard,
        },
        {
            step: '03',
            title: t('welcome.steps.practice.title'),
            desc: t('welcome.steps.practice.description'),
            icon: Award,
        },
    ];

    return (
        <>
            <Head title={t('welcome.meta.title')}>
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link
                    href="https://fonts.bunny.net/css?family=outfit:400,500,600,700,800,900"
                    rel="stylesheet"
                />
                <style>{`
                    :root {
                        --gold: #F5C518;
                        --gold-dark: #D4A800;
                        --gold-light: #FEF3C7;
                        --navy: #1B2A4A;
                        --navy-dark: #0F1C35;
                        --navy-light: #2D4270;
                    }
                    body {
                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    }
                    .gold-gradient {
                        background: linear-gradient(135deg, #F5C518 0%, #D4A800 100%);
                    }
                    .hero-gradient {
                        background: linear-gradient(135deg, #1A0D00 0%, #7B3F00 40%, #472500 100%);
                    }
                    .card-hover {
                        transition: transform 0.2s, box-shadow 0.2s;
                    }
                    .card-hover:hover {
                        transform: translateY(-4px);
                        box-shadow: 0 20px 40px rgba(27, 42, 74, 0.15);
                    }
                    @keyframes float {
                        0%,
                        100% {
                            transform: translateY(0);
                        }
                        50% {
                            transform: translateY(-8px);
                        }
                    }
                    .float {
                        animation: float 3s ease-in-out infinite;
                    }
                    @keyframes pulse-gold {
                        0%,
                        100% {
                            box-shadow: 0 0 0 0 rgba(245, 197, 24, 0.4);
                        }
                        50% {
                            box-shadow: 0 0 0 12px rgba(245, 197, 24, 0);
                        }
                    }
                    .pulse-gold {
                        animation: pulse-gold 2s infinite;
                    }
                    .plan-card {
                        transition: transform 0.25s, box-shadow 0.25s;
                    }
                    .plan-card:hover {
                        transform: translateY(-6px);
                    }
                    .plan-featured {
                        box-shadow: 0 0 0 3px #F5C518, 0 24px 48px rgba(245, 197, 24, 0.25);
                    }
                    .plan-featured:hover {
                        box-shadow: 0 0 0 3px #D4A800, 0 32px 60px rgba(245, 197, 24, 0.35);
                    }
                    
                    /* ── Carousel Styles ── */
                    .carousel-slide {
                        transition: opacity 0.8s ease-in-out, transform 0.8s ease-in-out;
                    }
                    .carousel-dot {
                        transition: all 0.3s ease;
                    }
                    .carousel-dot:hover {
                        transform: scale(1.2);
                    }
                    
                    /* ── Gallery overlay ── */
                    .gallery-card {
                        transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
                    }
                    .gallery-card:hover {
                        transform: scale(1.03) translateY(-6px);
                        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
                    }
                    .gallery-card .overlay {
                        opacity: 0;
                        transition: opacity 0.3s ease;
                    }
                    .gallery-card:hover .overlay {
                        opacity: 1;
                    }
                    
                    /* ── Mobile Menu ── */
                    .mobile-menu-enter {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    .mobile-menu-enter-active {
                        opacity: 1;
                        transform: translateY(0);
                        transition: opacity 0.2s, transform 0.2s;
                    }
                    .mobile-menu-exit {
                        opacity: 1;
                        transform: translateY(0);
                    }
                    .mobile-menu-exit-active {
                        opacity: 0;
                        transform: translateY(-10px);
                        transition: opacity 0.2s, transform 0.2s;
                    }
                `}</style>
            </Head>

            <div className="min-h-screen bg-white font-sans text-[#1B2A4A]">
                {/* ── NAV ── */}
                <nav className="sticky top-0 z-50 border-b border-[#1B2A4A]/10 bg-white/95 backdrop-blur-sm">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
                        <div className="flex items-center gap-1.5 sm:gap-3">
                            <img
                                src="/app-logo.jpeg"
                                alt="WeCanDrivingSchool"
                                className="h-9 w-9 shrink-0 rounded-full object-cover shadow sm:h-12 sm:w-12"
                                onError={(e) => {
                                    (
                                        e.target as HTMLImageElement
                                    ).style.display = 'none';
                                }}
                            />
                            <div className="whitespace-nowrap max-[359px]:hidden">
                                <p className="text-sm leading-tight font-bold tracking-tight text-[#1B2A4A]">
                                    We Can
                                </p>
                                <p className="text-[10px] leading-tight font-semibold text-[#F5C518] sm:text-xs sm:tracking-wide">
                                    DRIVING SCHOOL
                                </p>
                            </div>
                        </div>

                        {/* Desktop Navigation */}
                        <div className="hidden items-center gap-8 lg:flex">
                            {navLinks.map((link) => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    className="text-sm font-medium text-[#1B2A4A]/70 transition hover:text-[#1B2A4A]"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>

                        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
                            <LanguageSwitcher className="px-1.5 text-[#1B2A4A] max-sm:gap-1 sm:px-3 max-[429px]:[&>svg:first-child]:hidden" />
                            {auth?.user ? (
                                <Link href={dashboard()}>
                                    <button className="gold-gradient rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap text-[#1B2A4A] shadow transition hover:opacity-90 sm:px-5 sm:text-sm">
                                        {t('welcome.nav.dashboard')}
                                    </button>
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="hidden sm:block"
                                    >
                                        <button className="rounded-lg border border-[#1B2A4A]/20 px-5 py-2 text-sm font-medium text-[#1B2A4A] transition hover:border-[#1B2A4A]/40 hover:bg-[#1B2A4A]/5">
                                            {t('welcome.nav.login')}
                                        </button>
                                    </Link>
                                    {canRegister && (
                                        <Link href={register()}>
                                            <button className="gold-gradient rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap text-[#1B2A4A] shadow-md transition hover:opacity-90 sm:px-5 sm:text-sm">
                                                {t('welcome.nav.get_started')}
                                            </button>
                                        </Link>
                                    )}
                                </>
                            )}
                            {/* Mobile menu toggle */}
                            <button
                                onClick={() =>
                                    setMobileMenuOpen(!mobileMenuOpen)
                                }
                                className="rounded-lg p-2 text-[#1B2A4A] hover:bg-[#1B2A4A]/5 sm:ml-2 lg:hidden"
                                aria-label={t('welcome.nav.toggle_menu')}
                            >
                                {mobileMenuOpen ? (
                                    <X className="h-5 w-5" />
                                ) : (
                                    <Menu className="h-5 w-5" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* ── Mobile Menu ── */}
                    {mobileMenuOpen && (
                        <div className="border-t border-[#1B2A4A]/10 bg-white px-6 py-4 lg:hidden">
                            <div className="flex flex-col gap-3">
                                {navLinks.map((link) => (
                                    <a
                                        key={link.href}
                                        href={link.href}
                                        className="text-sm font-medium text-[#1B2A4A]/70 transition hover:text-[#1B2A4A]"
                                        onClick={() => setMobileMenuOpen(false)}
                                    >
                                        {link.label}
                                    </a>
                                ))}
                                {!auth?.user && (
                                    <>
                                        <hr className="border-[#1B2A4A]/10" />
                                        <Link href={login()}>
                                            <button className="w-full rounded-lg border border-[#1B2A4A]/20 px-5 py-2 text-sm font-medium text-[#1B2A4A] transition hover:border-[#1B2A4A]/40 hover:bg-[#1B2A4A]/5">
                                                {t('welcome.nav.login')}
                                            </button>
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </nav>

                {/* ── HERO with Car Slider ── */}
                <section className="relative overflow-hidden bg-[#0F1C35]">
                    <div className="relative h-[820px] md:h-[900px] lg:h-[700px] xl:h-[800px]">
                        {carImages.map((image, index) => (
                            <div
                                key={image.id}
                                className={`absolute inset-0 transition-all duration-1000 ${
                                    index === currentSlide
                                        ? 'scale-100 opacity-100'
                                        : 'scale-105 opacity-0'
                                }`}
                            >
                                <div className="absolute inset-0 bg-gradient-to-br from-[#0F1C35] via-[#1B2A4A] to-[#2C4170]" />

                                <div className="relative z-10 flex h-full items-center">
                                    <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-6 pt-6 pb-20 lg:grid-cols-2 lg:px-16 lg:pt-0">
                                        <div className="relative flex justify-center lg:order-2">
                                            <div className="absolute inset-0 rounded-full bg-[#F5C518]/15 blur-3xl" />
                                            <img
                                                src={image.url}
                                                alt={t(image.altKey)}
                                                className="relative max-h-[220px] w-full object-contain drop-shadow-2xl md:max-h-[340px] lg:max-h-[520px]"
                                            />
                                        </div>
                                        <div className="max-w-2xl">
                                            <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-white md:text-5xl lg:text-6xl">
                                                {t(image.titleKey)}
                                            </h1>
                                            <p className="mb-8 text-lg font-medium text-white/70 md:text-xl">
                                                {t(image.subtitleKey)}
                                            </p>
                                            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
                                                {/* ── START PRACTICING BUTTON ── */}
                                                {auth?.user ? (
                                                    <Link href={dashboard()}>
                                                        <button className="pulse-gold gold-gradient flex items-center gap-2 rounded-xl px-8 py-4 text-base font-bold text-[#1B2A4A] shadow-lg transition hover:opacity-90">
                                                            <Play className="h-5 w-5" />{' '}
                                                            {t(
                                                                'welcome.nav.dashboard',
                                                            )}
                                                        </button>
                                                    </Link>
                                                ) : publicQuizUrl ? (
                                                    <a
                                                        href={publicQuizUrl}
                                                        className="pulse-gold gold-gradient inline-flex items-center gap-2 rounded-xl px-8 py-4 text-base font-bold text-[#1B2A4A] shadow-lg transition hover:scale-105 hover:opacity-90"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <Play className="h-5 w-5" />{' '}
                                                        {t(
                                                            'welcome.hero.start_free',
                                                        )}
                                                    </a>
                                                ) : (
                                                    <Link href={register()}>
                                                        <button className="pulse-gold gold-gradient flex items-center gap-2 rounded-xl px-8 py-4 text-base font-bold text-[#1B2A4A] shadow-lg transition hover:opacity-90">
                                                            <Play className="h-5 w-5" />{' '}
                                                            {t(
                                                                'welcome.hero.start_free',
                                                            )}
                                                        </button>
                                                    </Link>
                                                )}

                                                <Link href={login()}>
                                                    <button className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur transition hover:bg-white/20">
                                                        {t(
                                                            'welcome.hero.have_account',
                                                        )}
                                                        <ArrowRight className="h-5 w-5" />
                                                    </button>
                                                </Link>
                                            </div>
                                            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-white/50">
                                                <span className="flex items-center gap-1.5">
                                                    <CheckCircle className="h-4 w-4 text-[#F5C518]" />{' '}
                                                    {t(
                                                        'welcome.hero.free_trial',
                                                    )}
                                                </span>
                                                <span className="flex items-center gap-1.5">
                                                    <Users className="h-4 w-4 text-[#F5C518]" />{' '}
                                                    {t(
                                                        'welcome.hero.attempts_per_person',
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* ── Carousel Controls ── */}
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-between px-2 pt-[115px] md:pt-[180px] lg:items-center lg:px-4 lg:pt-0">
                            <button
                                onClick={prevSlide}
                                className="pointer-events-auto rounded-full bg-black/50 p-3 text-white backdrop-blur-sm transition hover:scale-110 hover:bg-black/70"
                                aria-label={t('welcome.carousel.previous')}
                            >
                                <ChevronLeft className="h-6 w-6" />
                            </button>
                            <button
                                onClick={nextSlide}
                                className="pointer-events-auto rounded-full bg-black/50 p-3 text-white backdrop-blur-sm transition hover:scale-110 hover:bg-black/70"
                                aria-label={t('welcome.carousel.next')}
                            >
                                <ChevronRight className="h-6 w-6" />
                            </button>
                        </div>

                        {/* ── Carousel Dots ── */}
                        <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3">
                            {carImages.map((_, index) => (
                                <button
                                    key={index}
                                    onClick={() => goToSlide(index)}
                                    className={`carousel-dot h-3 rounded-full transition-all ${
                                        index === currentSlide
                                            ? 'w-10 bg-[#F5C518]'
                                            : 'w-3 bg-white/40 hover:bg-white/60'
                                    }`}
                                    aria-label={t('welcome.carousel.go_to', {
                                        number: index + 1,
                                    })}
                                />
                            ))}
                            <button
                                onClick={() => setIsPaused(!isPaused)}
                                className="ml-2 rounded-full bg-white/10 p-2 text-white/70 backdrop-blur-sm transition hover:bg-white/20 hover:text-white"
                                aria-label={
                                    isPaused
                                        ? t('welcome.carousel.play')
                                        : t('welcome.carousel.pause')
                                }
                            >
                                {isPaused ? (
                                    <PlayIcon className="h-4 w-4" />
                                ) : (
                                    <Pause className="h-4 w-4" />
                                )}
                            </button>
                        </div>

                        <div className="absolute top-6 right-6 z-20 hidden rounded-full bg-black/40 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm md:block">
                            {currentSlide + 1} / {carImages.length}
                        </div>
                    </div>
                </section>

                {/* ── Car Gallery Section ── */}
                <section className="bg-[#F8FAFF] px-6 py-16">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-12 text-center">
                            <span className="mb-3 inline-block rounded-full bg-[#FEF3C7] px-4 py-1.5 text-sm font-semibold text-[#D4A800]">
                                {t('welcome.fleet.badge')}
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#1B2A4A] lg:text-4xl">
                                {t('welcome.fleet.title')}
                            </h2>
                            <p className="mx-auto mt-4 max-w-2xl text-lg font-medium text-[#1B2A4A]/60">
                                {t('welcome.fleet.description')}
                            </p>
                        </div>
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {galleryCars.map((car) => {
                                const Icon = car.icon;
                                return (
                                    <div
                                        key={car.id}
                                        className="gallery-card group relative overflow-hidden rounded-2xl shadow-lg"
                                    >
                                        <img
                                            src={car.url}
                                            alt={t(car.altKey)}
                                            className="h-64 w-full bg-gradient-to-br from-[#1B2A4A] to-[#3B5284] object-contain p-4 transition-transform duration-500 group-hover:scale-110"
                                            loading="lazy"
                                        />
                                        <div className="overlay absolute inset-0 flex items-end bg-gradient-to-t from-black/70 via-black/20 to-transparent p-6">
                                            <div className="transform transition-transform duration-300 group-hover:translate-y-0">
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] px-3 py-1 text-xs font-bold text-[#1B2A4A]">
                                                    <Icon className="h-3 w-3" />
                                                    {t(car.labelKey)}
                                                </span>
                                                <p className="mt-2 text-sm font-medium text-white">
                                                    {t(
                                                        'welcome.fleet.features',
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* ── STATS BAR ── */}
                <section className="border-y border-[#1B2A4A]/10 bg-[#F5C518]">
                    <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 px-6 py-10 md:grid-cols-4">
                        {stats.map((s) => {
                            const Icon = s.icon;
                            return (
                                <div key={s.label} className="text-center">
                                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#1B2A4A]/10">
                                        <Icon className="h-5 w-5 text-[#1B2A4A]" />
                                    </div>
                                    <p className="text-3xl font-extrabold tracking-tight text-[#1B2A4A]">
                                        {s.value}
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-[#1B2A4A]/70">
                                        {s.label}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* ── FEATURES ── */}
                <section id="features" className="px-6 py-20">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 text-center">
                            <span className="mb-3 inline-block rounded-full bg-[#FEF3C7] px-4 py-1.5 text-sm font-semibold text-[#D4A800]">
                                {t('welcome.features.badge')}
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#1B2A4A] lg:text-4xl">
                                {t('welcome.features.title')}
                            </h2>
                            <p className="mx-auto mt-4 max-w-2xl text-lg font-medium text-[#1B2A4A]/60">
                                {t('welcome.features.description')}
                            </p>
                        </div>
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                            {features.map((f) => {
                                const Icon = f.icon;
                                return (
                                    <div
                                        key={f.title}
                                        className="card-hover rounded-2xl border border-[#1B2A4A]/8 bg-white p-6 shadow-sm"
                                    >
                                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEF3C7]">
                                            <Icon className="h-6 w-6 text-[#D4A800]" />
                                        </div>
                                        <h3 className="mb-2 font-bold text-[#1B2A4A]">
                                            {f.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed font-medium text-[#1B2A4A]/60">
                                            {f.desc}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* ── HOW IT WORKS ── */}
                <section className="bg-[#F8FAFF] px-6 py-20">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 text-center">
                            <span className="mb-3 inline-block rounded-full bg-[#FEF3C7] px-4 py-1.5 text-sm font-semibold text-[#D4A800]">
                                {t('welcome.steps.badge')}
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#1B2A4A] lg:text-4xl">
                                {t('welcome.steps.title')}
                            </h2>
                        </div>
                        <div className="grid gap-8 md:grid-cols-3">
                            {steps.map((item, i) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={item.step}
                                        className="relative text-center"
                                    >
                                        {i < 2 && (
                                            <div
                                                className="absolute top-8 left-1/2 hidden w-full -translate-y-1/2 border-t-2 border-dashed border-[#F5C518]/50 md:block"
                                                style={{ left: '60%' }}
                                            />
                                        )}
                                        <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1B2A4A] shadow-lg">
                                            <Icon className="h-7 w-7 text-white" />
                                            <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#F5C518] text-[10px] font-extrabold text-[#1B2A4A]">
                                                {item.step}
                                            </span>
                                        </div>
                                        <h3 className="mb-2 text-lg font-bold text-[#1B2A4A]">
                                            {item.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed font-medium text-[#1B2A4A]/60">
                                            {item.desc}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* ── PRICING ── */}
                <section id="pricing" className="px-6 py-20">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 text-center">
                            <span className="mb-3 inline-block rounded-full bg-[#FEF3C7] px-4 py-1.5 text-sm font-semibold text-[#D4A800]">
                                {t('welcome.pricing.badge')}
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#1B2A4A] lg:text-4xl">
                                {t('welcome.pricing.title')}
                            </h2>
                            <p className="mx-auto mt-4 max-w-xl text-lg font-medium text-[#1B2A4A]/60">
                                {t('welcome.pricing.description')}
                            </p>
                        </div>

                        {plans.length === 0 ? (
                            <div className="mx-auto max-w-sm rounded-3xl border-2 border-[#F5C518] bg-white p-8 text-center shadow-2xl">
                                <div className="mb-2 text-5xl font-extrabold tracking-tight text-[#1B2A4A]">
                                    5,000
                                </div>
                                <div className="mb-6 text-lg font-medium text-[#1B2A4A]/50">
                                    {t('welcome.pricing.per_month')}
                                </div>
                                <ul className="mb-8 space-y-3 text-left text-sm">
                                    {[
                                        t('welcome.pricing.unlimited'),
                                        t('welcome.pricing.bank'),
                                        t('welcome.pricing.results'),
                                        t('welcome.pricing.progress'),
                                        t('welcome.pricing.mobile_money'),
                                    ].map((f) => (
                                        <li
                                            key={f}
                                            className="flex items-center gap-2 font-medium text-[#1B2A4A]/80"
                                        >
                                            <CheckCircle className="h-4 w-4 shrink-0 text-[#F5C518]" />
                                            {f}
                                        </li>
                                    ))}
                                </ul>
                                {canRegister ? (
                                    <Link href={register()}>
                                        <button className="gold-gradient w-full rounded-xl py-3.5 text-base font-bold text-[#1B2A4A] shadow-lg transition hover:opacity-90">
                                            {t(
                                                'welcome.pricing.get_started_today',
                                            )}
                                        </button>
                                    </Link>
                                ) : (
                                    <Link href={login()}>
                                        <button className="gold-gradient w-full rounded-xl py-3.5 text-base font-bold text-[#1B2A4A] shadow-lg transition hover:opacity-90">
                                            {t(
                                                'welcome.pricing.login_to_access',
                                            )}
                                        </button>
                                    </Link>
                                )}
                            </div>
                        ) : (
                            <div
                                className={[
                                    'mx-auto grid gap-6',
                                    plans.length === 1
                                        ? 'max-w-sm'
                                        : plans.length === 2
                                          ? 'max-w-2xl grid-cols-1 sm:grid-cols-2'
                                          : plans.length === 3
                                            ? 'max-w-4xl grid-cols-1 sm:grid-cols-3'
                                            : plans.length === 4
                                              ? 'max-w-5xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                                              : 'max-w-6xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
                                ].join(' ')}
                            >
                                {plans.map((plan) => {
                                    const isPractical = plan.amount >= 100000;
                                    const isHighEnd =
                                        plan.amount >= 4000 && !isPractical;
                                    const PlanIcon = isPractical
                                        ? Car
                                        : isHighEnd
                                          ? Star
                                          : Zap;
                                    return (
                                        <div
                                            key={plan.id}
                                            className={[
                                                'plan-card relative flex flex-col overflow-hidden rounded-3xl border-2 bg-white',
                                                plan.is_featured
                                                    ? 'plan-featured border-[#F5C518]'
                                                    : isPractical
                                                      ? 'border-[#1B2A4A]/30 shadow-lg'
                                                      : 'border-[#1B2A4A]/10 shadow-sm',
                                                isPractical && plans.length >= 3
                                                    ? 'sm:col-span-2 lg:col-span-1'
                                                    : '',
                                            ].join(' ')}
                                        >
                                            <div
                                                className={[
                                                    'h-1.5 w-full',
                                                    plan.is_featured
                                                        ? 'bg-[#F5C518]'
                                                        : isPractical
                                                          ? 'bg-[#1B2A4A]'
                                                          : isHighEnd
                                                            ? 'bg-amber-400'
                                                            : 'bg-[#1B2A4A]/20',
                                                ].join(' ')}
                                            />

                                            {plan.badge_label && (
                                                <div className="absolute top-5 right-5">
                                                    <span
                                                        className={[
                                                            'rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase',
                                                            plan.is_featured
                                                                ? 'bg-[#F5C518] text-[#1B2A4A]'
                                                                : isPractical
                                                                  ? 'bg-[#1B2A4A] text-white'
                                                                  : 'bg-[#FEF3C7] text-[#D4A800]',
                                                        ].join(' ')}
                                                    >
                                                        {plan.badge_label}
                                                    </span>
                                                </div>
                                            )}

                                            <div className="flex flex-1 flex-col p-7">
                                                <div
                                                    className={[
                                                        'mb-4 flex h-11 w-11 items-center justify-center rounded-xl',
                                                        plan.is_featured
                                                            ? 'bg-[#FEF3C7]'
                                                            : isPractical
                                                              ? 'bg-[#1B2A4A]/10'
                                                              : 'bg-[#F8FAFF]',
                                                    ].join(' ')}
                                                >
                                                    <PlanIcon
                                                        className={[
                                                            'h-5 w-5',
                                                            plan.is_featured
                                                                ? 'text-[#D4A800]'
                                                                : isPractical
                                                                  ? 'text-[#1B2A4A]'
                                                                  : isHighEnd
                                                                    ? 'text-amber-500'
                                                                    : 'text-blue-500',
                                                        ].join(' ')}
                                                    />
                                                </div>

                                                <h3 className="mb-1 pr-20 text-lg leading-tight font-extrabold text-[#1B2A4A]">
                                                    {plan.name}
                                                </h3>
                                                {plan.description && (
                                                    <p className="mb-5 text-sm leading-relaxed font-medium text-[#1B2A4A]/55">
                                                        {plan.description}
                                                    </p>
                                                )}

                                                <div className="mb-6">
                                                    <div className="flex items-baseline gap-1">
                                                        <span className="text-4xl font-extrabold tracking-tight text-[#1B2A4A] tabular-nums">
                                                            {Number(
                                                                plan.amount,
                                                            ).toLocaleString()}
                                                        </span>
                                                        <span className="text-base font-semibold text-[#1B2A4A]/50">
                                                            {plan.currency}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 text-sm font-medium text-[#1B2A4A]/40">
                                                        {t(
                                                            'welcome.pricing.duration_access',
                                                            {
                                                                duration:
                                                                    plan.duration_label,
                                                            },
                                                        )}
                                                    </p>
                                                </div>

                                                {plan.features &&
                                                    plan.features.length >
                                                        0 && (
                                                        <ul className="mb-8 flex-1 space-y-2.5">
                                                            {plan.features.map(
                                                                (f) => (
                                                                    <li
                                                                        key={f}
                                                                        className="flex items-start gap-2.5 text-sm font-medium text-[#1B2A4A]/75"
                                                                    >
                                                                        <CheckCircle
                                                                            className={[
                                                                                'mt-0.5 h-4 w-4 shrink-0',
                                                                                plan.is_featured
                                                                                    ? 'text-[#D4A800]'
                                                                                    : isPractical
                                                                                      ? 'text-[#1B2A4A]'
                                                                                      : 'text-emerald-500',
                                                                            ].join(
                                                                                ' ',
                                                                            )}
                                                                        />
                                                                        {f}
                                                                    </li>
                                                                ),
                                                            )}
                                                        </ul>
                                                    )}

                                                <div className="mt-auto">
                                                    {canRegister ? (
                                                        <Link href={register()}>
                                                            <button
                                                                className={[
                                                                    'w-full rounded-xl py-3.5 text-sm font-bold transition',
                                                                    plan.is_featured
                                                                        ? 'gold-gradient text-[#1B2A4A] shadow-lg hover:opacity-90'
                                                                        : isPractical
                                                                          ? 'bg-[#1B2A4A] text-white hover:bg-[#2D4270]'
                                                                          : 'border-2 border-[#1B2A4A]/20 text-[#1B2A4A] hover:border-[#1B2A4A]/50 hover:bg-[#1B2A4A]/5',
                                                                ].join(' ')}
                                                            >
                                                                {isPractical
                                                                    ? t(
                                                                          'welcome.pricing.book_practical',
                                                                      )
                                                                    : t(
                                                                          'welcome.nav.get_started',
                                                                      )}
                                                            </button>
                                                        </Link>
                                                    ) : (
                                                        <Link href={login()}>
                                                            <button
                                                                className={[
                                                                    'w-full rounded-xl py-3.5 text-sm font-bold transition',
                                                                    plan.is_featured
                                                                        ? 'gold-gradient text-[#1B2A4A] shadow-lg hover:opacity-90'
                                                                        : 'border-2 border-[#1B2A4A]/20 text-[#1B2A4A] hover:border-[#1B2A4A]/50',
                                                                ].join(' ')}
                                                            >
                                                                {t(
                                                                    'welcome.pricing.login_to_access',
                                                                )}
                                                            </button>
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <p className="mt-8 text-center text-sm font-medium text-[#1B2A4A]/40">
                            {t('welcome.pricing.footnote')}
                        </p>
                    </div>
                </section>

                {/* ── CATEGORIES ── */}
                <section id="categories" className="bg-[#F8FAFF] px-6 py-20">
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 text-center">
                            <span className="mb-3 inline-block rounded-full bg-[#FEF3C7] px-4 py-1.5 text-sm font-semibold text-[#D4A800]">
                                {t('welcome.categories.badge')}
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#1B2A4A] lg:text-4xl">
                                {t('welcome.categories.title')}
                            </h2>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            {categories.map((cat) => {
                                const Icon = cat.icon;
                                return (
                                    <div
                                        key={cat.name}
                                        className="card-hover group flex flex-col items-center gap-3 rounded-2xl border border-[#1B2A4A]/8 bg-white p-6 text-center shadow-sm"
                                    >
                                        <div className="rounded-xl bg-[#FEF3C7] p-3 transition-transform group-hover:scale-110">
                                            <Icon
                                                className={`h-8 w-8 ${cat.color}`}
                                            />
                                        </div>
                                        <div>
                                            <p className="font-bold text-[#1B2A4A]">
                                                {cat.name}
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-[#1B2A4A]/50">
                                                {t('welcome.categories.count', {
                                                    count: cat.count,
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* ── TESTIMONIALS ── */}
                <section
                    id="testimonials"
                    className="hero-gradient px-6 py-20 text-white"
                >
                    <div className="mx-auto max-w-7xl">
                        <div className="mb-14 text-center">
                            <span className="mb-3 inline-block rounded-full border border-[#F5C518]/30 bg-[#F5C518]/10 px-4 py-1.5 text-sm font-semibold text-[#F5C518]">
                                {t('welcome.testimonials.badge')}
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight lg:text-4xl">
                                {t('welcome.testimonials.title')}
                            </h2>
                        </div>
                        <div className="grid gap-6 md:grid-cols-3">
                            {testimonials.map((item) => (
                                <div
                                    key={item.name}
                                    className="card-hover rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur"
                                >
                                    <div className="mb-4 flex gap-1">
                                        {Array.from({
                                            length: item.rating,
                                        }).map((_, i) => (
                                            <Star
                                                key={i}
                                                className="h-4 w-4 fill-[#F5C518] text-[#F5C518]"
                                            />
                                        ))}
                                    </div>
                                    <p className="mb-4 text-sm leading-relaxed font-medium text-white/80">
                                        "{item.text}"
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5C518] text-xs font-bold text-[#1B2A4A]">
                                            {item.name[0]}
                                        </div>
                                        <span className="text-sm font-semibold text-white/90">
                                            {item.name}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── CONTACT ── */}
                <section
                    id="contact"
                    className="bg-[#1B2A4A] px-6 py-16 text-white"
                >
                    <div className="mx-auto max-w-7xl">
                        <div className="grid gap-10 md:grid-cols-2">
                            <div>
                                <div className="mb-4 flex items-center gap-3">
                                    <img
                                        src="/app-logo.jpeg"
                                        alt="WeCanDrivingSchool"
                                        className="h-14 w-14 rounded-full object-cover shadow"
                                        onError={(e) => {
                                            (
                                                e.target as HTMLImageElement
                                            ).style.display = 'none';
                                        }}
                                    />
                                    <div>
                                        <p className="text-lg font-bold tracking-tight">
                                            We Can
                                        </p>
                                        <p className="text-sm font-semibold tracking-wide text-[#F5C518]">
                                            DRIVING SCHOOL
                                        </p>
                                    </div>
                                </div>
                                <p className="mb-6 max-w-sm text-sm leading-relaxed font-medium text-white/60">
                                    {t('welcome.contact.description')}
                                </p>
                                <div className="space-y-3">
                                    <a
                                        href="tel:+250783286489"
                                        className="flex items-center gap-3 text-sm font-medium text-white/70 transition hover:text-[#F5C518]"
                                    >
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5C518]/10">
                                            <Phone className="h-4 w-4 text-[#F5C518]" />
                                        </div>
                                        +250 783 286 489
                                    </a>
                                    <a
                                        href="mailto:mutsimbi01@gmail.com"
                                        className="flex items-center gap-3 text-sm font-medium text-white/70 transition hover:text-[#F5C518]"
                                    >
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5C518]/10">
                                            <Mail className="h-4 w-4 text-[#F5C518]" />
                                        </div>
                                        mutsimbi01@gmail.com
                                    </a>
                                    <div className="flex items-center gap-3 text-sm font-medium text-white/70">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5C518]/10">
                                            <MapPinIcon className="h-4 w-4 text-[#F5C518]" />
                                        </div>
                                        Kigali, Rwanda
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
                                <h3 className="mb-2 text-xl font-bold tracking-tight">
                                    {t('welcome.contact.cta_title')}
                                </h3>
                                <p className="mb-6 text-sm font-medium text-white/60">
                                    {t('welcome.contact.cta_description')}
                                </p>
                                {canRegister && (
                                    <Link href={register()}>
                                        <button className="gold-gradient mx-auto block rounded-xl px-8 py-3.5 font-bold text-[#1B2A4A] shadow-lg transition hover:opacity-90">
                                            {t(
                                                'welcome.contact.create_account',
                                            )}
                                        </button>
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── FOOTER ── */}
                <footer className="border-t border-white/10 bg-[#0F1C35] px-6 py-6 text-center text-xs font-medium text-white/30">
                    {t('welcome.footer.rights', {
                        year: new Date().getFullYear(),
                    })}
                </footer>
            </div>
        </>
    );
}
