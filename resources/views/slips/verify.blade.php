<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light dark">
<title>{{ __('slip.verify_title') }} - {{ config('seo.name') }}</title>
<style>
    :root { --bg:#f2f2f2; --card:#fff; --text:#222; --muted:#666; --line:#ddd; }
    @media (prefers-color-scheme: dark) { :root { --bg:#171717; --card:#232323; --text:#eee; --muted:#aaa; --line:#3a3a3a; } }
    body { margin:0; padding:24px 16px; background:var(--bg); color:var(--text); font:16px/1.5 system-ui, sans-serif; }
    main { max-width:420px; margin:0 auto; background:var(--card); border-radius:16px; padding:24px; }
    img { display:block; height:64px; margin:0 auto 16px; }
    .status { border-radius:10px; padding:12px; text-align:center; font-weight:700; color:#fff; background:#b42318; }
    .status.valid { background:#067647; }
    .access { margin-top:10px; border:2px solid #b42318; border-radius:10px; padding:10px 12px; text-align:center; }
    .access.on { border-color:#067647; }
    .access strong { display:block; font-size:18px; }
    .access span { color:var(--muted); font-size:14px; }
    dl { margin:16px 0 0; }
    div.row { display:flex; justify-content:space-between; gap:16px; padding:8px 0; border-bottom:1px solid var(--line); }
    dt { color:var(--muted); } dd { margin:0; text-align:right; font-weight:600; overflow-wrap:anywhere; }
    p { color:var(--muted); font-size:14px; text-align:center; }
    a { color:inherit; }
</style>
</head>
<body>
<main>
    <a href="/"><img src="/logo.png" alt="{{ config('seo.name') }}"></a>
    <div class="status {{ $status }}">{{ __('slip.status.'.$status) }}</div>
    @if ($slip)
        <div class="access {{ $access['active'] ? 'on' : '' }}">
            <strong>{{ $access['active'] ? '✓ '.__('slip.access_active') : '✕ '.__('slip.access_inactive') }}</strong>
            <span>
                @if ($access['active'])
                    {{ $access['until'] ? __('slip.access_until', ['date' => $access['until'], 'days' => $access['days']]) : __('slip.access_lifetime') }}
                @elseif ($status === 'valid' && $access['until'])
                    {{ __('slip.access_expired', ['date' => $access['until']]) }}
                @else
                    {{ __('slip.access_ended') }}
                @endif
            </span>
        </div>
        <dl>
            @foreach ([
                'number' => $slip['number'],
                'customer' => $slip['customer'],
                'service' => $slip['service'],
                'total' => $slip['amount'],
                'date' => $slip['date'].' '.$slip['time'],
            ] as $label => $value)
                <div class="row"><dt>{{ __('slip.'.$label) }}</dt><dd>{{ $value }}</dd></div>
            @endforeach
        </dl>
        <p>{{ __('slip.compare') }}</p>
    @endif
    <p><a href="/contact">{{ config('seo.name') }} · {{ config('seo.phone') }}</a></p>
</main>
</body>
</html>
