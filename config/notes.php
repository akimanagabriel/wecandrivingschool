<?php

return [
    'max_pages' => 500,

    // Optional. Only needed for the callback address saved in your ITEC account;
    // the address sent with each payment already carries its own secret.
    'webhook_secret' => env('ITEC_WEBHOOK_SECRET'),
];
