<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\PricingPlan;
use App\Models\PublicQuizAttempt;
use App\Models\PublicQuizLink;
use App\Models\Question;
use App\Models\QuizAttempt;
use App\Models\SharedAccessLink;
use App\Models\User;
use App\Services\PendingPaymentSweep;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class HardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Role::findOrCreate('admin');
        Role::findOrCreate('student');

        $category = Category::create(['name' => 'Rules', 'slug' => 'rules']);
        for ($i = 1; $i <= 20; $i++) {
            $question = Question::create(['category_id' => $category->id, 'question_text' => "Q{$i}", 'is_active' => true]);
            $question->options()->create(['option_text' => 'A', 'is_correct' => true]);
        }
    }

    private function user(string $role = 'student'): User
    {
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user->refresh();
    }

    private function payment(User $user, array $attributes = []): Payment
    {
        return $user->payments()->create([
            'amount' => 1000, 'currency' => 'RWF', 'payment_method' => 'mtn_momo', 'status' => 'completed',
            'access_duration_days' => 7, 'paid_at' => now(), 'access_expires_at' => now()->addDays(7),
            'transaction_id' => (string) Str::uuid(), ...$attributes,
        ]);
    }

    private function trialLink(): PublicQuizLink
    {
        return PublicQuizLink::create(['token' => Str::random(32), 'is_active' => true, 'max_attempts_per_ip' => 2]);
    }

    public function test_twelve_of_twenty_passes_everywhere(): void
    {
        $attempt = new QuizAttempt(['score' => 60]);
        $this->assertTrue($attempt->isPassed());
        $attempt->score = 55;
        $this->assertFalse($attempt->isPassed());

        $this->get('/')->assertInertia(fn (Assert $page) => $page
            ->where('rules.passScore', 60)->where('rules.passMarks', 12)->where('rules.passwordMin', 4));
    }

    public function test_a_four_character_password_is_still_accepted(): void
    {
        $this->post('/register', ['name' => 'P', 'email' => 'p@example.com', 'password' => 'abcd', 'password_confirmation' => 'abcd']);

        $this->assertTrue(User::where('email', 'p@example.com')->firstOrFail()->is_active);
    }

    public function test_free_trial_answers_stay_hidden_until_submitted(): void
    {
        $link = $this->trialLink();
        $this->post("/public/quiz/{$link->token}/details", ['name' => 'V']);
        $attempt = PublicQuizAttempt::firstOrFail();

        $this->get("/public/quiz/{$link->token}/results/{$attempt->id}")
            ->assertRedirect("/public/quiz/{$link->token}/take/{$attempt->id}");
    }

    public function test_free_tries_follow_the_browser_and_addresses_have_a_backstop(): void
    {
        $link = $this->trialLink();
        $done = fn (string $visitor) => PublicQuizAttempt::create([
            'public_quiz_link_id' => $link->id, 'ip_address' => '127.0.0.1', 'visitor_id' => $visitor,
            'user_name' => 'V', 'is_completed' => true, 'total_questions' => 20, 'started_at' => now(),
        ]);
        $mine = (string) Str::uuid();
        $done($mine);
        $done($mine);

        $component = fn (string $visitor, array $server = []) => $this->withCookie('wecan_visitor', $visitor)
            ->withServerVariables($server)->get("/public/quiz/access/{$link->token}")->viewData('page')['component'];

        // A made-up header no longer gives more tries.
        $this->assertSame('public/link-expired', $component($mine, ['HTTP_X_FORWARDED_FOR' => '1.2.3.4']));
        // Someone else behind the same address still gets theirs.
        $this->assertSame('public/enter-details', $component((string) Str::uuid()));

        config(['wecan.free_trial_daily_limit_per_ip' => 2]);
        $this->assertSame('public/link-expired', $component((string) Str::uuid()));
    }

    public function test_another_visitor_cannot_open_an_attempt(): void
    {
        $link = $this->trialLink();
        $attempt = PublicQuizAttempt::create([
            'public_quiz_link_id' => $link->id, 'ip_address' => '127.0.0.1', 'visitor_id' => (string) Str::uuid(),
            'user_name' => 'V', 'total_questions' => 20, 'started_at' => now(),
        ]);

        $this->get("/public/quiz/{$link->token}/take/{$attempt->id}")->assertForbidden();
    }

    public function test_a_shared_link_counts_one_use_for_each_exam(): void
    {
        $link = SharedAccessLink::create(['name' => 'n', 'max_uses' => 2, 'is_active' => true, 'created_by' => $this->user('admin')->id]);
        $start = "/shared/quiz/{$link->token}/start";
        $cookie = fn () => $this->withCookie(config('session.cookie'), session()->getId());

        $this->get("/shared/access/{$link->token}");
        $cookie()->get($start);
        $first = QuizAttempt::firstOrFail();
        $cookie()->get("/shared/quiz/{$link->token}/results/{$first->id}")->assertRedirect();
        $cookie()->post("/shared/quiz/{$link->token}/submit/{$first->id}");
        $this->assertSame(1, $link->fresh()->used_count);

        $cookie()->get($start);
        $this->assertSame(2, $link->fresh()->used_count);
        $second = QuizAttempt::latest('id')->firstOrFail();
        $this->assertNotSame($first->id, $second->id);
        $cookie()->post("/shared/quiz/{$link->token}/submit/{$second->id}");

        $cookie()->get($start)->assertRedirect("/shared/quiz/{$link->token}/results/{$second->id}");
        $this->assertSame(2, QuizAttempt::count());
    }

    public function test_an_upload_cannot_be_saved_as_a_script(): void
    {
        Storage::fake('public');
        $path = tempnam(sys_get_temp_dir(), 'a');
        file_put_contents($path, "ID3\x03\x00\x00\x00\x00\x00\x00".str_repeat("\xFF\xFB\x90\x00".str_repeat("\x00", 413), 4).'<?php echo 1;');

        $this->actingAs($this->user('admin'))->post('/admin/questions', [
            'category_id' => Category::firstOrFail()->id, 'question_text' => 'u', 'difficulty' => 'easy', 'is_active' => 1,
            'explanation_audio' => new UploadedFile($path, 'x.php', 'audio/mpeg', null, true),
            'options' => [['option_text' => 'a', 'is_correct' => 1], ['option_text' => 'b', 'is_correct' => 0]],
        ])->assertSessionHasNoErrors();

        $files = Storage::disk('public')->allFiles();
        $this->assertCount(1, $files);
        $this->assertStringEndsWith('.mp3', $files[0]);
    }

    public function test_repeated_payment_requests_are_stopped(): void
    {
        config(['services.itec.api_key' => 'k']);
        Http::fake(['*' => Http::response(['status' => 200, 'data' => ['status' => 'PENDING']])]);
        $plan = PricingPlan::create(['name' => 'p', 'amount' => 100, 'currency' => 'RWF', 'duration_days' => 1, 'duration_label' => 'd', 'is_active' => true]);
        $user = $this->user();

        foreach (range(1, 6) as $i) {
            $this->actingAs($user)->post('/student/payment/momo', ['phone' => '0780000000', 'payment_method' => 'mtn_momo', 'plan_id' => $plan->id]);
        }

        $this->assertSame(3, Payment::count());
        $this->assertSame(__('messages.errors.too_many_payments'), session('errors')->first('payment'));
    }

    public function test_closing_an_account_keeps_money_records(): void
    {
        $paid = $this->user();
        $payment = $this->payment($paid);
        $email = $paid->email;
        $unpaid = $this->user();
        $admin = $this->user('admin');

        $this->actingAs($admin)->delete("/admin/users/{$paid->id}");
        $this->delete("/admin/users/{$unpaid->id}");

        $this->assertSoftDeleted($paid);
        $this->assertSame($paid->id, $payment->fresh()->user->id);
        $this->assertFalse(User::where('email', $email)->exists());
        $this->assertNull(User::withTrashed()->find($unpaid->id));
        $this->get('/admin/payments')->assertOk();
        $this->get('/admin')->assertOk();
    }

    public function test_access_follows_payments_not_a_saved_flag(): void
    {
        $user = $this->user();
        $user->update(['has_paid_access' => true]);
        $this->payment($user, ['access_expires_at' => now()->subDay()]);

        $this->assertFalse($user->hasActiveAccess());
    }

    public function test_month_total_and_admin_grant_amount(): void
    {
        $student = $this->user();
        $this->payment($student, ['paid_at' => now()->subYear(), 'access_expires_at' => now()->subYear(), 'amount' => 999]);

        $this->actingAs($this->user('admin'))->post("/admin/users/{$student->id}/grant-access", ['days' => 3, 'amount' => 500]);

        $this->get('/admin/payments')->assertInertia(fn (Assert $page) => $page->where('totals.thisMonth', fn ($total) => (float) $total === 500.0));
    }

    public function test_waiting_payments_are_rechecked_without_jobs(): void
    {
        config(['services.itec.api_key' => 'k']);
        Http::fake(['*/api/verify' => Http::response(['status' => 200, 'data' => ['status' => 'SUCCESSFUL']])]);
        $user = $this->user();
        $old = now()->subMinutes(10);
        $payments = collect(range(1, 3))->map(fn () => $this->payment($user, ['status' => 'pending', 'paid_at' => null, 'access_expires_at' => null]));
        Payment::query()->update(['created_at' => $old]);

        $sweep = app(PendingPaymentSweep::class);
        $sweep->run();
        $this->assertSame(2, Payment::where('status', 'completed')->count());

        $sweep->run(); // too soon: does nothing
        Http::assertSentCount(2);

        Cache::forget('payments:sweep');
        $sweep->run();
        $this->assertSame(3, Payment::where('status', 'completed')->count());
        $this->assertSame($payments->count(), 3);
    }

    public function test_the_recheck_runs_after_a_page_visit(): void
    {
        config(['services.itec.api_key' => 'k']);
        Http::fake(['*/api/verify' => Http::response(['status' => 200, 'data' => ['status' => 'SUCCESSFUL']])]);
        $payment = $this->payment($this->user(), ['status' => 'pending', 'paid_at' => null, 'access_expires_at' => null]);
        Payment::query()->update(['created_at' => now()->subMinutes(10)]);

        $this->get('/contact')->assertOk();

        $this->assertSame('completed', $payment->fresh()->status);
    }

    public function test_questions_with_answers_are_kept_and_admin_guards_hold(): void
    {
        $admin = $this->user('admin');
        $student = $this->user();
        $question = Question::firstOrFail();
        $attempt = QuizAttempt::create(['user_id' => $student->id, 'total_questions' => 20, 'question_ids' => [$question->id], 'expires_at' => now()->addHour(), 'started_at' => now()]);
        $attempt->finalize([$question->id => $question->options()->firstOrFail()->id]);

        $this->actingAs($admin)->delete("/admin/questions/{$question->id}");
        $this->assertFalse($question->fresh()->is_active);
        $this->assertSame(1, $attempt->answers()->count());

        $this->post("/admin/users/{$admin->id}/assign-role", ['role' => 'student'])->assertForbidden();
        $this->get('/admin/users?search='.urlencode($admin->email))
            ->assertInertia(fn (Assert $page) => $page->has('users.data', 0));
    }

    public function test_a_blocked_account_is_signed_out(): void
    {
        $student = $this->user();
        $this->actingAs($this->user('admin'))->post("/admin/users/{$student->id}/toggle-active");

        $this->actingAs($student->fresh())->get('/student/dashboard')->assertRedirect('/login');
        $this->assertGuest();
    }
}
