<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Validation\Rule;

class LocaleController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $locale = $request->validate([
            'locale' => ['required', 'string', Rule::in(array_keys(config('localization.supported')))],
        ])['locale'];

        $request->session()->put('locale', $locale);
        // Survives logout, and lets error pages without a session use the same language.
        Cookie::queue('locale', $locale, 60 * 24 * 365);

        $request->user()?->forceFill(['locale' => $locale])->save();

        app()->setLocale($locale);

        // Without this, a "?lang=" left in the address would undo the new choice.
        $previous = preg_replace(['/([?&])lang=[^&#]*&?/', '/[?&](?=#|$)/'], ['$1', ''], url()->previous());

        return redirect()->to($previous, 303);
    }
}
