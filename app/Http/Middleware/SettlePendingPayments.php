<?php

namespace App\Http\Middleware;

use App\Services\PendingPaymentSweep;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Rechecks waiting payments with ITEC without a queue or cron job. The work
 * happens after the page has been sent, at most once every two minutes.
 */
class SettlePendingPayments
{
    public function __construct(private PendingPaymentSweep $sweep) {}

    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        if ($request->isMethod('GET') && $response->isSuccessful()) {
            $this->sweep->run();
        }
    }
}
