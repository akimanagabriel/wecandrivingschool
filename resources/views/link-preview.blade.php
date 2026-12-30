<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <title>{{ $seo['title'] }}</title>
    @include('partials.seo')
</head>
<body>
    <a href="/">{{ config('seo.name') }}</a>
</body>
</html>
