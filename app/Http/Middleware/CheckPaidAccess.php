<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CheckPaidAccess
{
    /**
     * Handle an incoming request.
     *
     * @return mixed
     */
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        if (! $user->hasActiveAccess()) {
            session()->put('url.intended', $request->fullUrl());

            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => __('messages.errors.access_expired'),
                    'code' => 'ACCESS_EXPIRED',
                    'redirect_url' => route('student.payment'),
                ], 403);
            }

            // Flash error message and redirect to pricing page
            return redirect('/student/payment')
                ->with('error', __('messages.errors.access_expired'));
        }

        // Optional: Add access info to request for controllers
        $request->merge([
            'user_has_access' => true,
        ]);

        return $next($request);
    }
}
