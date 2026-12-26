<?php

namespace App\Http\Middleware;

use App\Support\Locales;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'auth' => [
                'user' => $user,
            ],
            // ── WeCanDrivingSchool additions ────────────────────────────────
            'userRoles' => $user ? $user->getRoleNames() : [],
            'userPermissions' => $user ? $user->getAllPermissions()->pluck('name') : [],
            'hasAccess' => $user ? $user->hasActiveAccess() : false,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            // Exam and account rules, so pages can tell people what they are.
            'rules' => [
                'passScore' => (int) config('wecan.pass_score'),
                'passMarks' => (int) ceil(20 * config('wecan.pass_score') / 100),
                'questions' => 20,
                'passwordMin' => (int) config('wecan.password_min'),
            ],
            // ── Localization ────────────────────────────────────────────────
            'locale' => fn () => app()->getLocale(),
            'fallbackLocale' => config('app.fallback_locale'),
            'locales' => config('localization.supported'),
            'translations' => $this->translations($request),
        ];
    }

    /**
     * Sent once per language; the browser keeps it across Inertia navigations.
     */
    private function translations(Request $request): mixed
    {
        $locale = app()->getLocale();
        $isAdmin = (bool) $request->user()?->hasRole('admin');
        $groups = [
            ...config('localization.groups'),
            ...($isAdmin ? config('localization.admin_groups') : []),
        ];

        return Inertia::once(fn () => Locales::translations($locale, $groups))
            ->as('translations:'.$locale.($isAdmin ? ':admin' : ''));
    }
}
