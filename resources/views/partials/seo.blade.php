<meta name="description" content="{{ $seo['description'] }}">
<meta name="robots" content="{{ $seo['indexable'] ? 'index, follow, max-image-preview:large' : 'noindex, nofollow' }}">
@if ($seo['indexable'])
    <link rel="canonical" href="{{ $seo['url'] }}">
    @foreach ($seo['alternates'] as $language => $address)
        <link rel="alternate" hreflang="{{ $language }}" href="{{ $address }}">
    @endforeach
@endif
<meta property="og:type" content="website">
<meta property="og:site_name" content="{{ config('seo.name') }}">
<meta property="og:title" content="{{ $seo['title'] }}">
<meta property="og:description" content="{{ $seo['description'] }}">
<meta property="og:url" content="{{ $seo['url'] }}">
<meta property="og:image" content="{{ $seo['image'] }}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{{ config('seo.name') }}">
<meta property="og:locale" content="{{ config('seo.og_locales')[$seo['locale']] ?? 'en_US' }}">
@foreach (config('seo.og_locales') as $language => $code)
    @if ($language !== $seo['locale'])
        <meta property="og:locale:alternate" content="{{ $code }}">
    @endif
@endforeach
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{{ $seo['title'] }}">
<meta name="twitter:description" content="{{ $seo['description'] }}">
<meta name="twitter:image" content="{{ $seo['image'] }}">
@if ($seo['structured'])
    <script type="application/ld+json">{!! json_encode($seo['structured'], JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
@endif
