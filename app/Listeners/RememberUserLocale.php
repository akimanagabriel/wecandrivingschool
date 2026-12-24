<?php

namespace App\Listeners;

use App\Models\User;
use App\Support\Locales;
use Illuminate\Auth\Events\Login;

class RememberUserLocale
{
    /**
     * A saved preference wins at login. An account without one (new, or created
     * before this feature) adopts the language the visitor is currently using.
     */
    public function handle(Login $event): void
    {
        $user = $event->user;

        if (! $user instanceof User) {
            return;
        }

        if (Locales::isSupported($user->locale)) {
            session()->put('locale', $user->locale);
            app()->setLocale($user->locale);

            return;
        }

        $user->forceFill(['locale' => app()->getLocale()])->save();
    }
}
