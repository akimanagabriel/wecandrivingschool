<?php

use App\Http\Controllers\LocaleController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\SearchEngineController;
use App\Http\Controllers\WelcomeController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// welcome page
Route::get('/', [WelcomeController::class, 'index'])->name('home');

// public contact page
Route::inertia('contact', 'contact')->name('contact');

// for search engines
Route::get('sitemap.xml', [SearchEngineController::class, 'sitemap'])->name('sitemap');
Route::get('robots.txt', [SearchEngineController::class, 'robots'])->name('robots');

// language switching (guests and authenticated users)
Route::post('locale', [LocaleController::class, 'update'])->middleware('throttle:30,1')->name('locale.update');

// authenticated user dashboard
Route::middleware(['auth'])->group(function () {
    // Default dashboard redirects based on role
    Route::get('dashboard', function () {
        $user = Auth::user();
        if ($user && $user->hasRole('admin')) {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('student.dashboard');
    })->name('dashboard');

    Route::controller(NotificationController::class)->prefix('notifications')->name('notifications.')
        ->middleware('throttle:120,1')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::post('read-all', 'readAll')->name('read-all');
            Route::post('{id}/read', 'read')->whereUuid('id')->name('read');
        });
});

require __DIR__.'/settings.php';
require __DIR__.'/wecan.php';
require __DIR__.'/link_access.php';
require __DIR__.'/public_quiz_link.php';
