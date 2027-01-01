<?php

namespace App\Support;

use App\Models\NotePurchase;
use App\Models\Payment;
use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Encoder\Encoder;

/**
 * The downloadable proof of a confirmed payment, for quiz access (Payment) or a
 * note (NotePurchase). The QR code on it carries a signed code, so a slip number
 * cannot be guessed or made up.
 */
class PaymentSlip
{
    private const TYPES = ['q' => Payment::class, 'n' => NotePurchase::class];

    public function __construct(public readonly Payment|NotePurchase $record) {}

    public static function find(string $type, int $id): ?self
    {
        $record = isset(self::TYPES[$type]) ? self::TYPES[$type]::find($id) : null;

        return $record ? new self($record) : null;
    }

    /** The slip named by a scanned code, or null when the code is not genuine. */
    public static function fromCode(string $code): ?self
    {
        if (! preg_match('/^([qn])(\d{1,18})-([a-f0-9]{20})$/', $code, $parts)) {
            return null;
        }

        $slip = self::find($parts[1], (int) $parts[2]);

        return $slip && hash_equals($slip->code(), $code) ? $slip : null;
    }

    /** Only money that was really paid has a slip: not free access given by an admin. */
    public static function downloadUrl(Payment|NotePurchase $record): ?string
    {
        $slip = new self($record);

        return $slip->status() === 'valid' ? route('student.slips.download', [$slip->type(), $record->getKey()], false) : null;
    }

    public function type(): string
    {
        return $this->record instanceof Payment ? 'q' : 'n';
    }

    /** valid | refunded | revoked | unpaid */
    public function status(): string
    {
        $record = $this->record;
        $paid = $record->status === 'completed'
            && (float) $record->amount > 0
            && ($record->metadata['source'] ?? null) !== 'admin_grant';

        return match (true) {
            $record->status === 'refunded' => 'refunded',
            ! $paid => 'unpaid',
            $record instanceof NotePurchase && $record->revoked_at !== null => 'revoked',
            default => 'valid',
        };
    }

    /**
     * Whether what was paid for can still be used today.
     *
     * @return array{active: bool, until: ?string, days: ?int}
     */
    public function access(): array
    {
        $record = $this->record;
        // A note is bought for good; quiz access runs out.
        $until = $record instanceof Payment ? $record->access_expires_at : null;
        $active = $this->status() === 'valid' && ! $record->user?->trashed() && ($until === null || $until->isFuture());

        return [
            'active' => $active,
            'until' => $until ? Notify::date($until) : null,
            'days' => $active && $until ? (int) ceil(now()->diffInDays($until)) : null,
        ];
    }

    public function code(): string
    {
        $key = $this->type().$this->record->getKey();

        return $key.'-'.substr(hash_hmac('sha256', "payment-slip:{$key}", config('app.key')), 0, 20);
    }

    public function number(): string
    {
        return sprintf('WC%s-%06d', strtoupper($this->type()), $this->record->getKey());
    }

    public function verifyUrl(): string
    {
        return Seo::url('verify/'.$this->code());
    }

    /** What is printed on the slip and shown on the verification page. */
    public function data(): array
    {
        $record = $this->record;
        $paidAt = ($record->paid_at ?? $record->created_at)->copy()->timezone(config('wecan.slip_timezone'));
        $user = $record->user;

        return [
            'date' => $paidAt->format('Y-m-d'),
            'time' => $paidAt->format('H:i:s'),
            'transaction' => $record->transaction_id ?: ($record->reference ?: $this->number()),
            'number' => $this->number(),
            'customer' => mb_strtoupper($user?->name ?? ''),
            'phone' => $record->metadata['phone'] ?? null,
            'payerCode' => $user ? sprintf('%08d', $user->id) : null,
            'service' => $record instanceof Payment
                ? ($record->metadata['plan_name'] ?? __('slip.quiz_access'))
                : ($record->note?->title ?? __('slip.note')),
            'amount' => $record->currency.' '.number_format((float) $record->amount),
            'zero' => $record->currency.' 0',
        ];
    }

    /** The QR code as an SVG image that the PDF can embed without extra PHP modules. */
    public function qrImage(): string
    {
        $matrix = Encoder::encode($this->verifyUrl(), ErrorCorrectionLevel::M())->getMatrix();
        $size = $matrix->getWidth() + 8; // a white margin of 4 on each side
        $path = '';

        for ($y = 0; $y < $matrix->getHeight(); $y++) {
            for ($x = 0; $x < $matrix->getWidth(); $x++) {
                if ($matrix->get($x, $y) === 1) {
                    $path .= 'M'.($x + 4).' '.($y + 4).'h1v1h-1z';
                }
            }
        }

        $svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{$size}\" height=\"{$size}\" viewBox=\"0 0 {$size} {$size}\">"
            ."<rect width=\"{$size}\" height=\"{$size}\" fill=\"#ffffff\"/><path d=\"{$path}\" fill=\"#111111\"/></svg>";

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }
}
