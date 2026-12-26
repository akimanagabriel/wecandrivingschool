<?php

namespace App\Providers;

use App\Support\Locales;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        // Stops repeated Mobile Money prompts, to one account or to one phone.
        RateLimiter::for('payment-request', function (Request $request) {
            $blocked = fn () => back()->withErrors(['payment' => __('messages.errors.too_many_payments')]);

            return [
                Limit::perMinute(3)->by('user:'.$request->user()?->id)->response($blocked),
                Limit::perHour(10)->by('phone:'.$request->input('phone'))->response($blocked),
            ];
        });

        // Unmatched URLs never reach the web middleware, so error pages
        // resolve the language themselves (from the locale cookie).
        View::composer(['errors.*', 'errors::*'], function () {
            app()->setLocale(Locales::resolve(request()));
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
