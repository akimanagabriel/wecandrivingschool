<?php

return [

    // Times on payment slips are shown in this zone; they are stored in UTC.
    'slip_timezone' => 'Africa/Kigali',
    'access_price' => env('WECAN_ACCESS_PRICE', 5000),
    'access_price_usd' => env('WECAN_ACCESS_PRICE_USD', 5),
    'quiz_questions' => (int) env('QUIZ_QUESTION_COUNT', 20),
    'quiz_duration' => (int) env('QUIZ_DURATION_MINUTES', 20),
    // Percentage needed to pass any exam: 60% is 12 out of 20.
    'pass_score' => 60,
    'password_min' => 4,
    // Free-trial exams one internet address may start in 24 hours. It is high
    // because many phones can share one address.
    'free_trial_daily_limit_per_ip' => (int) env('FREE_TRIAL_DAILY_LIMIT_PER_IP', 30),
    // Used only when seeding new accounts. Left empty, a random password is printed.
    'seed_admin_password' => env('SEED_ADMIN_PASSWORD'),
    'seed_student_password' => env('SEED_STUDENT_PASSWORD'),
];
