<?php

namespace App\Http\Controllers;

use App\Support\PaymentSlip;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class PaymentSlipController extends Controller
{
    public function download(Request $request, string $type, int $id): Response
    {
        $slip = PaymentSlip::find($type, $id);
        $user = $request->user();

        // Someone else's slip is reported as missing, not as forbidden.
        abort_unless($slip && ($slip->record->user_id === $user->id || $user->hasRole('admin')), 404);
        abort_unless($slip->status() === 'valid', 404);

        return Pdf::loadView('slips.pdf', [
            'slip' => $slip->data(),
            'qr' => $slip->qrImage(),
            'logo' => 'data:image/jpeg;base64,'.base64_encode(file_get_contents(public_path('slip-logo.jpg'))),
        ])
            ->setPaper('a5')
            ->download("payment-slip-{$slip->number()}.pdf");
    }

    /** Opened by scanning the QR code. No login: the signed code is the permission. */
    public function verify(string $code): Response
    {
        $slip = PaymentSlip::fromCode($code);
        $status = $slip?->status() ?? 'unknown';
        $found = $slip && $status !== 'unpaid';

        return response()
            ->view('slips.verify', [
                'status' => $found ? $status : 'unknown',
                'slip' => $found ? $slip->data() : null,
                'access' => $found ? $slip->access() : null,
            ], $found ? 200 : 404)
            ->header('X-Robots-Tag', 'noindex, nofollow')
            ->header('Cache-Control', 'no-store, private');
    }
}
