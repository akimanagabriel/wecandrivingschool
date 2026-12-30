<?php

namespace App\Http\Middleware;

use App\Support\Locales;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // "?lang=rw" gives each language its own address, so search engines
        // can list it. The choice is remembered like one made in the menu.
        $asked = $request->isMethod('GET') ? $request->query('lang') : null;

        if (Locales::isSupported($asked)) {
            $request->session()->put('locale', $asked);
            Cookie::queue('locale', $asked, 60 * 24 * 365);
        } else {
            $asked = null;
        }

        app()->setLocale($asked ?? Locales::resolve($request));

        return $next($request);
    }
}
