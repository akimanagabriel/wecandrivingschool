<?php

return [
    'access_price' => env('WECAN_ACCESS_PRICE', 5000),
    'access_price_usd' => env('WECAN_ACCESS_PRICE_USD', 5),
    'quiz_questions' => (int) env('QUIZ_QUESTION_COUNT', 20),
    'quiz_duration' => (int) env('QUIZ_DURATION_MINUTES', 20),
    'pass_score' => env('QUIZ_PASS_SCORE', 70),
    // Used only when seeding new accounts. Left empty, a random password is printed.
    'seed_admin_password' => env('SEED_ADMIN_PASSWORD'),
    'seed_student_password' => env('SEED_STUDENT_PASSWORD'),
];
