<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>{{ $slip['number'] }}</title>
<style>
    @page { margin: 0; }
    body { margin: 0; font-family: Helvetica, sans-serif; font-size: 10.44pt; color: #666666; }
    div { position: absolute; line-height: 1.1; white-space: nowrap; }
    .block { left: 0; width: 419.53pt; }
    .left { left: 23.61pt; }
    .right { right: 23.61pt; text-align: right; }
    .rule { left: 23.61pt; width: 372.31pt; height: 0.54pt; background: #c8c8c8; }
    .price { right: 30.87pt; text-align: right; }
    .detail { left: 30.87pt; }
    b, .bold { font-weight: bold; }
</style>
</head>
<body>
    <div class="block" style="top:0; height:14.53pt; background:#d1d1d1"></div>

    <img src="{{ $logo }}" style="position:absolute; left:23.61pt; top:43.59pt; width:116.23pt">
    <div class="right" style="top:39.05pt">{{ __('slip.date') }}: {{ $slip['date'] }}</div>
    <div class="right" style="top:55.39pt">{{ __('slip.time') }}: {{ $slip['time'] }}</div>
    <div class="right" style="top:70.83pt; font-size:{{ strlen($slip['transaction']) > 24 ? '8.63pt' : '10.44pt' }}">TxnID: {{ $slip['transaction'] }}</div>
    <div class="right" style="top:87.18pt">{{ __('slip.number') }}: {{ $slip['number'] }}</div>
    <div class="rule" style="top:122.59pt; height:1.36pt"></div>

    <div class="left" style="top:149.83pt">{{ __('slip.customer') }}: {{ \Illuminate\Support\Str::limit($slip['customer'], 28) }}</div>
    @if ($slip['phone'])
        <div class="left" style="top:165.27pt">{{ __('slip.phone') }}: {{ $slip['phone'] }}</div>
    @endif
    <div class="left" style="top:{{ $slip['phone'] ? '181.61pt' : '165.27pt' }}">{{ __('slip.payer_code') }}: <b>{{ $slip['payerCode'] }}</b></div>
    <div class="right bold" style="top:157.1pt">{{ config('seo.name') }}</div>
    <div class="right" style="top:173.44pt">{{ __('slip.phone') }}: <b>{{ config('seo.phone') }}</b></div>

    <div class="left bold" style="top:242.46pt">{{ __('slip.service') }}:</div>
    <div class="right" style="top:242.46pt">{{ \Illuminate\Support\Str::limit($slip['service'], 46) }}</div>

    <div style="left:23.61pt; top:279.69pt; width:372.31pt; height:29.06pt; background:#d1d1d1"></div>
    <div class="detail bold" style="top:287.86pt">{{ __('slip.details') }}</div>
    <div class="price bold" style="top:287.86pt">{{ __('slip.price') }}</div>

    <div class="detail" style="top:317.83pt">{{ __('slip.amount') }}</div>
    <div class="price" style="top:317.83pt">{{ $slip['amount'] }}</div>
    <div class="rule" style="top:337.8pt"></div>
    <div class="detail" style="top:347.79pt">{{ __('slip.fee') }}</div>
    <div class="price" style="top:347.79pt">{{ $slip['zero'] }}</div>
    <div class="rule" style="top:367.77pt"></div>
    <div class="detail" style="top:377.76pt">{{ __('slip.tax') }}</div>
    <div class="price" style="top:377.76pt">{{ $slip['zero'] }}</div>
    <div class="rule" style="top:398.64pt"></div>
    <div class="price bold" style="top:407.73pt">{{ __('slip.total') }}: {{ $slip['amount'] }}</div>
    <div class="rule" style="top:428.61pt"></div>

    <div class="block" style="top:451.31pt; height:14.53pt; background:#d1d1d1"></div>
    <div class="block" style="top:465.84pt; height:128.95pt; background:#e4e4e4"></div>
    <div class="left" style="top:523.96pt">www.wecandrivingschool.com | {{ __('slip.call') }} 0783 286 489</div>
    <img src="{{ $qr }}" style="position:absolute; left:299.66pt; top:479.46pt; width:96.26pt; height:96.26pt">
</body>
</html>
