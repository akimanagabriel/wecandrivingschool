{{-- resources/views/admin/payments-report.blade.php --}}
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">

<head>
    <meta charset="UTF-8">
    <title>{{ __('billing.report.document_title') }}</title>

    <style>
        @page {
            size: A4;
            margin: 1.2cm;
        }

        body {
            font-family: DejaVu Sans, Arial, sans-serif;
            font-size: 9px;
            color: #000;
        }

        h1 {
            font-size: 14px;
            margin-bottom: 2px;
        }

        .muted {
            color: #666;
            font-size: 8px;
        }

        .header {
            margin-bottom: 10px;
            border-bottom: 1px solid #000;
            padding-bottom: 5px;
        }

        .summary {
            margin: 10px 0;
            font-size: 9px;
        }

        .summary span {
            margin-right: 15px;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th {
            text-align: left;
            border-bottom: 1px solid #000;
            padding: 4px;
            font-weight: 600;
        }

        td {
            padding: 4px;
            border-bottom: 1px solid #ddd;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }

        .status {
            text-transform: capitalize;
        }

        .footer {
            position: fixed;
            bottom: -5px;
            left: 0;
            right: 0;
            text-align: center;
            font-size: 8px;
            border-top: 1px solid #000;
            padding-top: 5px;
        }
    </style>
</head>

<body>

    <!-- Header -->
    <div class="header">
        <h1>WecanDriving School · {{ __('billing.report.document_title') }}</h1>
        <div class="muted">
            {{ __('billing.report.generated') }} {{ now()->format('Y-m-d H:i') }} |
            {{ __('billing.report.records') }} {{ count($payments) }}
        </div>
    </div>

    <!-- Summary -->
    <div class="summary">
        <span><strong>{{ __('billing.report.total_revenue') }}</strong> {{ number_format($totals['completed'] ?? 0, 0) }} RWF</span>
        <span><strong>{{ __('billing.report.failed') }}</strong> {{ number_format($totals['failed'] ?? 0, 0) }} RWF</span>
        <span>
            <strong>{{ __('billing.report.success_rate') }}</strong>
            @php
                $total = ($totals['completed'] ?? 0) + ($totals['failed'] ?? 0);
                $rate = $total > 0 ? round(($totals['completed'] ?? 0) / $total * 100, 1) : 0;
            @endphp
            {{ $rate }}%
        </span>
    </div>

    <!-- Table -->
    <table>
        <thead>
            <tr>
                <th width="5%">{{ __('billing.report.number') }}</th>
                <th width="25%">{{ __('billing.report.client') }}</th>
                <th width="20%">{{ __('billing.report.plan') }}</th>
                <th width="15%" class="text-right">{{ __('billing.report.amount') }}</th>
                <th width="15%">{{ __('billing.report.method') }}</th>
                <th width="10%">{{ __('billing.report.status') }}</th>
                <th width="10%">{{ __('billing.report.date') }}</th>
            </tr>
        </thead>

        <tbody>
            @forelse($payments as $p)
                <tr>
                    <td class="text-center">{{ $loop->index + 1}}</td>

                    <td>
                        {{ $p['user_name'] }}<br>
                        <span class="muted">{{ $p['user_email'] }}</span>
                    </td>

                    <td>
                        {{ $p['plan_name'] ?? __('billing.report.unknown_plan') }}
                    </td>

                    <td class="text-right">
                        {{ number_format($p['amount'], 0) }} {{ $p['currency'] }}
                    </td>

                    <td>
                        {{ Lang::has('billing.report.methods.'.$p['payment_method']) ? __('billing.report.methods.'.$p['payment_method']) : ucfirst(str_replace('_', ' ', $p['payment_method'])) }}
                    </td>

                    <td class="status">
                        {{ __('billing.report.statuses.'.$p['status']) }}
                    </td>

                    <td>
                        {{ $p['paid_at'] ? \Carbon\Carbon::parse($p['paid_at'])->format('Y-m-d') : '-' }}
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" class="text-center" style="padding: 20px;">
                        {{ __('billing.report.empty') }}
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <!-- Total -->
    @if(count($payments))
        <div class="summary" style="margin-top:8px;">
            <strong>{{ __('billing.report.total_amount') }}</strong>
            {{ number_format(collect($payments)->sum('amount'), 0) }} RWF
        </div>
    @endif

    <!-- Footer -->
    <div class="footer">
        WeCan Driving School • {{ __('billing.report.footer') }}
    </div>

    <!-- Page Numbers (Dompdf reliable method) -->
    <script type="text/php">
        if (isset($pdf)) {
            $x = 510; // horizontal position
            $y = 800; // vertical position (bottom of page)
    
            $text = __('billing.report.page', ['page' => '{PAGE_NUM}', 'total' => '{PAGE_COUNT}']);
            $font = null;
            $size = 8;
            $color = array(0, 0, 0);
    
            $pdf->page_text($x, $y, $text, $font, $size, $color);
        }
    </script>


</body>

</html>