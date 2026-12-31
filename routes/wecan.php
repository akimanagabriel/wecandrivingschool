<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Admin\PricingPlanController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\NoteController;
use App\Http\Controllers\NotePaymentWebhookController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PaymentSlipController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\StudentDashboardController;
use Illuminate\Support\Facades\Route;

// ── Student routes ─────────────────────────────────────────────────────────────
Route::middleware(['auth', 'role:student|admin'])->group(function () {

    // Student dashboard (replaces default inertia dashboard)
    Route::get('student/dashboard', [StudentDashboardController::class, 'index'])->name('student.dashboard');

    // Payments
    Route::get('student/payment', [PaymentController::class, 'index'])->name('student.payment');
    Route::post('student/payment/momo', [PaymentController::class, 'initiateMomo'])->middleware('throttle:payment-request')->name('student.payment.momo');
    Route::get('student/payment/success/{payment}', [PaymentController::class, 'success'])->name('student.payment.success');

    // Proof of payment (owner or admin only, checked in the controller)
    Route::get('student/slips/{type}/{id}', [PaymentSlipController::class, 'download'])
        ->where(['type' => '[qn]', 'id' => '[0-9]+'])->middleware('throttle:20,1')->name('student.slips.download');

    // Quiz
    Route::post('quiz/start', [QuizController::class, 'start'])->name('quiz.start')->middleware('paid.access');
    Route::get('quiz/{attempt}', [QuizController::class, 'take'])->name('quiz.take')->middleware('paid.access');
    Route::post('quiz/{attempt}/answer', [QuizController::class, 'saveAnswer'])->name('quiz.answer')->middleware('paid.access');
    Route::post('quiz/{attempt}/submit', [QuizController::class, 'submit'])->name('quiz.submit')->middleware('paid.access');
    Route::get('quiz/{attempt}/results', [QuizController::class, 'results'])->name('quiz.results')->middleware('paid.access');

    // public shareable link

    // Premium notes. Each request is authorised inside the controller.
    Route::prefix('student/notes')->name('student.notes.')->controller(NoteController::class)->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('{note}', 'show')->name('show');
        Route::get('{note}/cover', 'cover')->name('cover');
        Route::get('{note}/pages/{page}', 'page')->whereNumber('page')->name('page');
        Route::post('{note}/purchase', 'purchase')->middleware('throttle:payment-request')->name('purchase');
    });
});

// Opened by scanning the QR code on a payment slip.
Route::get('verify/{code}', [PaymentSlipController::class, 'verify'])
    ->middleware('throttle:60,1')->name('slips.verify');

// Payment callback from ITEC, protected by a shared secret instead of a login.
Route::post('webhooks/itec/payment', NotePaymentWebhookController::class)
    ->middleware('throttle:60,1')->name('webhooks.itec.notes');

// ── Admin routes ───────────────────────────────────────────────────────────────
Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {

    Route::get('/', [Admin\DashboardController::class, 'index'])->name('dashboard');
    // Questions
    Route::get('questions', [QuestionController::class, 'index'])->name('questions.index');
    Route::get('questions/create', [QuestionController::class, 'create'])->name('questions.create');
    Route::post('questions', [QuestionController::class, 'store'])->name('questions.store');
    Route::get('questions/{question}/edit', [QuestionController::class, 'edit'])->name('questions.edit');
    // POST is used for image uploads; PUT is kept for REST clients.
    Route::match(['put', 'post'], 'questions/{question}', [QuestionController::class, 'update'])->name('questions.update');
    Route::delete('questions/{question}', [QuestionController::class, 'destroy'])->name('questions.destroy');
    Route::patch('/questions/{question}/toggle-active', [QuestionController::class, 'toggleActive'])->name('questions.toggle-active');

    // Users
    Route::get('users', [Admin\UserController::class, 'index'])->name('users.index');
    Route::get('users/{user}', [Admin\UserController::class, 'show'])->name('users.show');
    Route::post('users/{user}/grant-access', [Admin\UserController::class, 'grantAccess'])->name('users.grant-access');
    Route::post('users/{user}/revoke-access', [Admin\UserController::class, 'revokeAccess'])->name('users.revoke-access');
    Route::post('users/{user}/toggle-active', [Admin\UserController::class, 'toggleActive'])->name('users.toggle-active');
    Route::post('users/{user}/assign-role', [Admin\UserController::class, 'assignRole'])->name('users.assign-role');
    Route::delete('users/{user}', [Admin\UserController::class, 'destroy'])->name('users.destroy');

    // Premium notes
    Route::prefix('notes')->name('notes.')->group(function () {
        Route::post('uploads/{upload}/{page}', [Admin\NoteController::class, 'uploadPage'])
            ->whereUuid('upload')->whereNumber('page')->name('upload-page');
        Route::get('settings', [Admin\NoteController::class, 'settings'])->name('settings');
        Route::put('settings', [Admin\NoteController::class, 'updateSettings'])->name('settings.update');

        Route::get('purchases', [Admin\NotePurchaseController::class, 'index'])->name('purchases.all');
        Route::post('purchases/{purchase}/check', [Admin\NotePurchaseController::class, 'check'])->name('purchases.check');
        Route::post('purchases/{purchase}/confirm', [Admin\NotePurchaseController::class, 'confirm'])->name('purchases.confirm');
        Route::post('purchases/{purchase}/fail', [Admin\NotePurchaseController::class, 'fail'])->name('purchases.fail');
        Route::post('purchases/{purchase}/revoke', [Admin\NotePurchaseController::class, 'revoke'])->name('purchases.revoke');
        Route::post('purchases/{purchase}/restore', [Admin\NotePurchaseController::class, 'restore'])->name('purchases.restore');

        Route::get('/', [Admin\NoteController::class, 'index'])->name('index');
        Route::get('create', [Admin\NoteController::class, 'create'])->name('create');
        Route::post('/', [Admin\NoteController::class, 'store'])->name('store');
        Route::get('{note}/edit', [Admin\NoteController::class, 'edit'])->name('edit');
        // POST because the form uploads files.
        Route::post('{note}', [Admin\NoteController::class, 'update'])->name('update');
        Route::delete('{note}', [Admin\NoteController::class, 'destroy'])->name('destroy');
        Route::post('{note}/toggle-publish', [Admin\NoteController::class, 'togglePublish'])->name('toggle-publish');
        Route::get('{note}/purchases', [Admin\NotePurchaseController::class, 'index'])->name('purchases');
    });

    Route::post('users/{user}/notes-access', [Admin\NoteAccessController::class, 'grant'])->name('users.notes-access.grant');
    Route::post('users/{user}/notes-access/revoke-all', [Admin\NoteAccessController::class, 'revokeAll'])->name('users.notes-access.revoke-all');
    Route::post('users/{user}/notes-access/{grant}/revoke', [Admin\NoteAccessController::class, 'revoke'])->name('users.notes-access.revoke');

    // Payments
    Route::get('payments', [Admin\PaymentController::class, 'index'])->name('payments.index');
    Route::post('payments/{payment}/check', [Admin\PaymentController::class, 'check'])->middleware('throttle:20,1')->name('payments.check');
    Route::post('payments/{payment}/refund', [Admin\PaymentController::class, 'refund'])->name('payments.refund');
    // payment report with filters
    Route::get('payments/report', [Admin\PaymentController::class, 'report'])->name('payments.report');

    // pricing plans
    Route::get('/pricing-plans', [PricingPlanController::class, 'index'])->name('pricing-plans.index');
    Route::post('/pricing-plans', [PricingPlanController::class, 'store'])->name('pricing-plans.store');
    Route::put('/pricing-plans/{pricingPlan}', [PricingPlanController::class, 'update'])->name('pricing-plans.update');
    Route::delete('/pricing-plans/{pricingPlan}', [PricingPlanController::class, 'destroy'])->name('pricing-plans.destroy');
    Route::post('/pricing-plans/{pricingPlan}/toggle', [PricingPlanController::class, 'toggleActive'])->name('pricing-plans.toggle');
});
