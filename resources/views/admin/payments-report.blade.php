<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="UTF-8">
<title>{{ __('billing.report.document_title') }}</title>
<style>
    @font-face { font-family: Outfit; font-weight: 400; src: url("{{ resource_path('fonts/Outfit-Regular.ttf') }}") format("truetype"); }
    @font-face { font-family: Outfit; font-weight: 700; src: url("{{ resource_path('fonts/Outfit-Bold.ttf') }}") format("truetype"); }

    @page { margin: 34pt 32pt 46pt; }
    body { margin: 0; font-family: Outfit, sans-serif; font-size: 9pt; color: #1f2937; line-height: 1.15; }
    table { width: 100%; border-collapse: collapse; }
    .muted { color: #6b7280; font-size: 7.5pt; }
    .right { text-align: right; }
    b, th, .strong { font-weight: 700; }

    .header td { vertical-align: middle; }
    .header h1 { margin: 0; font-size: 19pt; color: #1b2a4a; }
    .band { height: 3pt; background: #1b2a4a; margin-top: 10pt; }
    .band span { display: block; width: 90pt; height: 3pt; background: #f5c518; }

    .cards { margin: 12pt -4pt 0; width: 102%; border-collapse: separate; border-spacing: 4pt 0; }
    .cards td { width: 25%; padding: 9pt 10pt; background: #f4f6fa; border-top: 2pt solid #1b2a4a; }
    .cards .value { font-size: 14pt; font-weight: 700; margin: 3pt 0 2pt; color: #1b2a4a; }
    .label { color: #6b7280; font-size: 7.5pt; text-transform: uppercase; }

    h2 { font-size: 11pt; color: #1b2a4a; margin: 16pt 0 6pt; }
    .list th { background: #1b2a4a; color: #ffffff; text-align: left; font-size: 8pt; padding: 6pt 7pt; }
    .list td { padding: 5pt 7pt; border-bottom: 0.6pt solid #e5e7eb; vertical-align: top; }
    .list th.right { text-align: right; }
    .list tr.alt td { background: #f9fafb; }
    .list tr.sum td { background: #fdf6da; border-bottom: 1pt solid #f5c518; font-weight: 700; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }

    .badge { font-size: 7.5pt; font-weight: 700; }
    .completed { color: #067647; } .pending { color: #b54708; } .failed { color: #b42318; } .refunded { color: #475467; }

    .footer { position: fixed; left: 0; right: 90pt; bottom: -26pt; font-size: 8pt; color: #6b7280; border-top: 0.6pt solid #e5e7eb; padding-top: 5pt; }
</style>
</head>
<body>
@php
    $money = fn ($value) => number_format((float) $value).' RWF';
    $statusOf = fn ($name) => $byStatus->get($name);
    $method = fn ($key) => \Illuminate\Support\Facades\Lang::has('billing.report.methods.'.$key)
        ? __('billing.report.methods.'.$key)
        : ucfirst(str_replace('_', ' ', $key));
    $revenue = (float) ($statusOf('completed')->amount ?? 0);
    $settled = ($statusOf('completed')->total ?? 0) + ($statusOf('failed')->total ?? 0);
    $rate = $settled ? round(($statusOf('completed')->total ?? 0) / $settled * 100) : 0;
    $period = $filters['from'] || $filters['to']
        ? ($filters['from'] ?? '…').' – '.($filters['to'] ?? now($zone)->format('Y-m-d'))
        : __('billing.report.all_time');
@endphp

<div class="footer">{{ config('seo.name') }} · {{ config('seo.phone') }} · www.wecandrivingschool.com · {{ __('billing.report.footer') }}</div>

<table class="header">
    <tr>
        <td style="width:92pt"><img src="{{ $logo }}" style="width:80pt"></td>
        <td>
            <h1>{{ __('billing.report.document_title') }}</h1>
            <div class="muted">{{ config('seo.name') }} · {{ __('billing.report.scope') }}</div>
        </td>
        <td class="right muted">
            {{ __('billing.report.period') }} <b>{{ $period }}</b><br>
            @if ($filters['status']) {{ __('billing.report.status') }}: <b>{{ __('billing.report.statuses.'.$filters['status']) }}</b><br> @endif
            @if ($filters['method']) {{ __('billing.report.method') }}: <b>{{ $method($filters['method']) }}</b><br> @endif
            @if ($filters['search']) {{ __('billing.report.search') }} <b>{{ $filters['search'] }}</b><br> @endif
            {{ __('billing.report.generated') }} {{ now($zone)->format('Y-m-d H:i') }}<br>
            {{ __('billing.report.prepared_by') }} {{ $preparedBy }}
        </td>
    </tr>
</table>
<div class="band"><span></span></div>

<table class="cards">
    <tr>
        <td>
            <div class="label">{{ __('billing.report.total_revenue') }}</div>
            <div class="value">{{ $money($revenue) }}</div>
            <div class="muted">{{ __('billing.report.count', ['count' => $statusOf('completed')->total ?? 0]) }}</div>
        </td>
        @foreach (['pending', 'failed', 'refunded'] as $name)
            <td>
                <div class="label">{{ __('billing.report.statuses.'.$name) }}</div>
                <div class="value">{{ $money($statusOf($name)->amount ?? 0) }}</div>
                <div class="muted">{{ __('billing.report.count', ['count' => $statusOf($name)->total ?? 0]) }}</div>
            </td>
        @endforeach
    </tr>
</table>
<div class="muted" style="margin-top:6pt">{{ __('billing.report.success_rate') }} <b>{{ $rate }}%</b> · {{ __('billing.report.records') }} <b>{{ $count }}</b></div>

@if ($byMethod->isNotEmpty())
    <h2>{{ __('billing.report.by_method') }}</h2>
    <table class="list" style="width:60%">
        <thead><tr><th>{{ __('billing.report.method') }}</th><th class="right">{{ __('billing.report.payments') }}</th><th class="right">{{ __('billing.report.amount') }}</th></tr></thead>
        <tbody>
            @foreach ($byMethod as $row)
                <tr><td>{{ $method($row->payment_method) }}</td><td class="right">{{ $row->total }}</td><td class="right">{{ $money($row->amount) }}</td></tr>
            @endforeach
        </tbody>
    </table>
@endif

<h2>{{ __('billing.report.transactions') }}</h2>
<table class="list">
    <thead>
        <tr>
            <th style="width:4%">{{ __('billing.report.number') }}</th>
            <th style="width:28%">{{ __('billing.report.client') }}</th>
            <th style="width:17%">{{ __('billing.report.plan') }}</th>
            <th style="width:14%">{{ __('billing.report.method') }}</th>
            <th style="width:13%">{{ __('billing.report.date') }}</th>
            <th style="width:11%">{{ __('billing.report.status') }}</th>
            <th style="width:13%" class="right">{{ __('billing.report.amount') }}</th>
        </tr>
    </thead>
    <tbody>
        @forelse ($payments as $p)
            <tr class="{{ $loop->even ? 'alt' : '' }}">
                <td>{{ $loop->iteration }}</td>
                <td>{{ $p->user->name }}<br><span class="muted">{{ $p->user->email }}</span></td>
                <td>{{ $p->metadata['plan_name'] ?? __('billing.report.unknown_plan') }}</td>
                <td>{{ $method($p->shownMethod()) }}</td>
                <td>{{ ($p->paid_at ?? $p->created_at)->copy()->timezone($zone)->format('Y-m-d') }}<br><span class="muted">{{ ($p->paid_at ?? $p->created_at)->copy()->timezone($zone)->format('H:i') }}</span></td>
                <td><span class="badge {{ $p->status }}">{{ __('billing.report.statuses.'.$p->status) }}</span></td>
                <td class="right strong">{{ number_format((float) $p->amount) }} {{ $p->currency }}</td>
            </tr>
        @empty
            <tr><td colspan="7" style="padding:22pt; text-align:center">{{ __('billing.report.empty') }}</td></tr>
        @endforelse
        @if ($count)
            <tr class="sum">
                <td colspan="6" class="right">{{ __('billing.report.total_amount') }}</td>
                <td class="right">{{ $money($revenue) }}</td>
            </tr>
        @endif
    </tbody>
</table>
@if ($count > $payments->count())
    <p class="muted">{{ __('billing.report.truncated', ['shown' => $payments->count(), 'count' => $count]) }}</p>
@endif
</body>
</html>
