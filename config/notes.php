<?php

return [
    'max_pages' => 500,

    // ITEC must send this secret with its payment callback. Empty = callbacks refused.
    'webhook_secret' => env('ITEC_WEBHOOK_SECRET'),

    // Only set to true if ITEC confirms that a successful /api/pay reply means
    // the money has already been received.
    'confirm_on_accept' => (bool) env('ITEC_CONFIRM_ON_ACCEPT', false),
];
