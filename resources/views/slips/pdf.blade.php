<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>{{ $slip['number'] }}</title>
<style>
    @page { margin: 0; }
    body { margin: 0; font-family: Helvetica, sans-serif; font-size: 11.5pt; color: #666666; }
    div { position: absolute; line-height: 1.1; white-space: nowrap; }
    .block { left: 0; width: 462pt; }
    .left { left: 26pt; }
    .right { right: 26pt; text-align: right; }
    .rule { left: 26pt; width: 410pt; height: 0.6pt; background: #c8c8c8; }
    .price { right: 34pt; text-align: right; }
    .detail { left: 34pt; }
    b, .bold { font-weight: bold; }
</style>
</head>
<body>
    <div class="block" style="top:0; height:16pt; background:#d1d1d1"></div>

    <img src="{{ $logo }}" style="position:absolute; left:26pt; top:48pt; width:128pt">
    <div class="right" style="top:43pt">{{ __('slip.date') }}: {{ $slip['date'] }}</div>
    <div class="right" style="top:61pt">{{ __('slip.time') }}: {{ $slip['time'] }}</div>
    <div class="right" style="top:78pt; font-size:{{ strlen($slip['transaction']) > 24 ? '9.5pt' : '11.5pt' }}">TxnID: {{ $slip['transaction'] }}</div>
    <div class="right" style="top:96pt">{{ __('slip.number') }}: {{ $slip['number'] }}</div>
    <div class="rule" style="top:135pt; height:1.5pt"></div>

    <div class="left" style="top:165pt">{{ __('slip.customer') }}: {{ \Illuminate\Support\Str::limit($slip['customer'], 28) }}</div>
    @if ($slip['phone'])
        <div class="left" style="top:182pt">{{ __('slip.phone') }}: {{ $slip['phone'] }}</div>
    @endif
    <div class="left" style="top:{{ $slip['phone'] ? '200pt' : '182pt' }}">{{ __('slip.payer_code') }}: <b>{{ $slip['payerCode'] }}</b></div>
    <div class="right bold" style="top:173pt">{{ config('seo.name') }}</div>
    <div class="right" style="top:191pt">{{ __('slip.phone') }}: <b>{{ config('seo.phone') }}</b></div>

    <div class="left bold" style="top:267pt">{{ __('slip.service') }}:</div>
    <div class="right" style="top:267pt">{{ \Illuminate\Support\Str::limit($slip['service'], 46) }}</div>

    <div style="left:26pt; top:308pt; width:410pt; height:32pt; background:#d1d1d1"></div>
    <div class="detail bold" style="top:317pt">{{ __('slip.details') }}</div>
    <div class="price bold" style="top:317pt">{{ __('slip.price') }}</div>

    <div class="detail" style="top:350pt">{{ __('slip.amount') }}</div>
    <div class="price" style="top:350pt">{{ $slip['amount'] }}</div>
    <div class="rule" style="top:372pt"></div>
    <div class="detail" style="top:383pt">{{ __('slip.fee') }}</div>
    <div class="price" style="top:383pt">{{ $slip['zero'] }}</div>
    <div class="rule" style="top:405pt"></div>
    <div class="detail" style="top:416pt">{{ __('slip.tax') }}</div>
    <div class="price" style="top:416pt">{{ $slip['zero'] }}</div>
    <div class="rule" style="top:439pt"></div>
    <div class="price bold" style="top:449pt">{{ __('slip.total') }}: {{ $slip['amount'] }}</div>
    <div class="rule" style="top:472pt"></div>

    <div class="block" style="top:497pt; height:16pt; background:#d1d1d1"></div>
    <div class="block" style="top:513pt; height:143pt; background:#e4e4e4"></div>
    <div class="left" style="top:577pt">www.wecandrivingschool.com | {{ __('slip.call') }} 0783 286 489</div>
    <img src="{{ $qr }}" style="position:absolute; left:330pt; top:528pt; width:106pt; height:106pt">
</body>
</html>
