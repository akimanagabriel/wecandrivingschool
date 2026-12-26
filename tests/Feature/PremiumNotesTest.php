<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\NoteAccessGrant;
use App\Models\NotePurchase;
use App\Models\User;
use App\Services\ItecPayment;
use Database\Seeders\DefaultNoteSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class PremiumNotesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Storage::fake('notes');
        Role::findOrCreate('admin');
        Role::findOrCreate('student');
    }

    private function user(string $role = 'student'): User
    {
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    private function note(int $pages = 20, array $attributes = []): Note
    {
        $folder = (string) str()->uuid();
        $note = Note::create([
            'title' => 'Road signs',
            'pdf_path' => "{$folder}/original.pdf",
            'pages_dir' => "{$folder}/pages",
            'total_pages' => $pages,
            'price' => 2000,
            'status' => Note::PUBLISHED,
            ...$attributes,
        ]);

        Storage::disk('notes')->put($note->pdf_path, '%PDF');

        for ($page = 1; $page <= $pages; $page++) {
            Storage::disk('notes')->put($note->pagePath($page), "page {$page}");
        }

        return $note;
    }

    private function assertReads(User $user, Note $note, int $page, int $status = 200): void
    {
        $this->actingAs($user)->get("/student/notes/{$note->id}/pages/{$page}")->assertStatus($status);
    }

    private function fakeItec(): void
    {
        Http::fake(['*' => Http::response(['status' => 200, 'data' => ['status' => 'PENDING', 'amount' => 970]])]);
    }

    private function buy(User $user, Note $note): NotePurchase
    {
        $this->fakeItec();
        $this->actingAs($user)->post("/student/notes/{$note->id}/purchase", [
            'phone' => '0781234567', 'payment_method' => 'mtn_momo', 'amount' => 1,
        ])->assertRedirect("/student/notes/{$note->id}");

        return NotePurchase::latest('id')->firstOrFail();
    }

    private function itecSays(string $status, ?string $token = null)
    {
        $id = NotePurchase::latest('id')->firstOrFail()->transaction_id;
        $token ??= ItecPayment::callbackToken($id);

        // ITEC reports the amount left after its charge, so it is below the price.
        return $this->postJson('/webhooks/itec/payment?token='.$token, [
            'transID' => $id, 'status' => $status, 'amount' => 970,
        ]);
    }

    private function grant(User $student, array $data)
    {
        return $this->actingAs($this->user('admin'))->post("/admin/users/{$student->id}/notes-access", [
            'scope' => 'all', 'duration' => 'permanent', ...$data,
        ]);
    }

    public function test_first_four_pages_are_free_and_the_rest_are_locked(): void
    {
        $student = $this->user();
        $note = $this->note();

        foreach ([1, 4] as $page) {
            $this->assertReads($student, $note, $page);
        }

        foreach ([5, 20] as $page) {
            $this->assertReads($student, $note, $page, 403);
        }

        $this->assertReads($student, $note, 0, 404);
        $this->assertReads($student, $note, 21, 404);

        $this->get("/student/notes/{$note->id}")->assertInertia(fn (Assert $p) => $p
            ->component('student/notes/show')
            ->where('note.free_pages', 4)
            ->where('note.locked_pages', 16)
            ->missing('note.pdf_path'));
    }

    public function test_a_three_page_note_is_completely_free(): void
    {
        $student = $this->user();
        $note = $this->note(3);

        $this->assertReads($student, $note, 3);
        $this->actingAs($student)->get('/student/notes')->assertInertia(fn (Assert $p) => $p->where('notes.0.locked_pages', 0));
    }

    public function test_admin_can_change_the_free_page_limit_and_disable_previews(): void
    {
        $admin = $this->user('admin');
        $student = $this->user();
        $note = $this->note();
        $settings = ['free_pages' => 6, 'currency' => 'RWF', 'premium_enabled' => true, 'purchases_enabled' => true, 'preview_enabled' => true];

        $this->actingAs($admin)->put('/admin/notes/settings', [...$settings, 'free_pages' => -1])->assertSessionHasErrors('free_pages');
        $this->actingAs($student)->put('/admin/notes/settings', $settings)->assertForbidden();
        $this->actingAs($admin)->put('/admin/notes/settings', $settings)->assertSessionHasNoErrors();

        $this->assertReads($student, $note, 6);
        $this->assertReads($student, $note, 7, 403);

        $this->actingAs($admin)->put('/admin/notes/settings', [...$settings, 'preview_enabled' => false]);
        $this->assertReads($student, $note, 1, 403);

        $this->actingAs($admin)->put('/admin/notes/settings', [...$settings, 'premium_enabled' => false]);
        $this->assertReads($student, $note, 1, 404);
    }

    public function test_drafts_are_hidden_and_the_pdf_has_no_address(): void
    {
        $student = $this->user();
        $draft = $this->note(5, ['status' => Note::DRAFT]);

        $this->assertReads($student, $draft, 1, 404);
        $this->actingAs($student)->get("/student/notes/{$draft->id}")->assertNotFound();
        $this->get('/storage/notes/'.$draft->pdf_path)->assertForbidden();
        $this->get('/student/notes/'.$draft->id.'/pages/original.pdf')->assertNotFound();
        auth()->logout();
        $this->get("/student/notes/{$draft->id}/pages/1")->assertRedirect(route('login'));
    }

    public function test_a_pending_or_failed_payment_unlocks_nothing(): void
    {
        $student = $this->user();
        $note = $this->note();
        $purchase = $this->buy($student, $note);

        $this->assertSame('pending', $purchase->status);
        $this->assertSame(2000, $purchase->amount);
        $this->assertReads($student, $note, 5, 403);

        $this->itecSays('failed')->assertOk();
        $this->assertSame('failed', $purchase->refresh()->status);
        $this->assertReads($student, $note, 5, 403);
    }

    public function test_only_a_verified_callback_unlocks_and_only_that_note(): void
    {
        $student = $this->user();
        $note = $this->note();
        $other = $this->note();
        $this->buy($student, $note);
        auth()->logout();

        $this->itecSays('successful', 'wrong')->assertForbidden();
        $this->itecSays('successful')->assertOk();
        $this->itecSays('successful')->assertOk();
        $this->itecSays('failed')->assertOk();

        $this->assertSame(1, NotePurchase::entitling()->count());
        $this->assertReads($student, $note, 20);
        $this->assertReads($student, $other, 5, 403);
        $this->assertReads($this->user(), $note, 5, 403);
    }

    public function test_a_callback_needs_the_secret_of_that_payment(): void
    {
        config(['notes.webhook_secret' => null]);
        $body = ['transID' => 'TX-1', 'status' => 'SUCCESSFUL'];

        $this->postJson('/webhooks/itec/payment', $body)->assertForbidden();
        $this->postJson('/webhooks/itec/payment?token='.ItecPayment::callbackToken('OTHER'), $body)->assertForbidden();
        $this->postJson('/webhooks/itec/payment?secret=', $body)->assertForbidden();
    }

    public function test_buying_a_note_never_gives_quiz_access_and_quiz_access_never_opens_notes(): void
    {
        $buyer = $this->user();
        $note = $this->note();
        $this->buy($buyer, $note)->markCompleted('test');

        $this->assertFalse($buyer->refresh()->hasActiveAccess());
        $this->assertSame(0, $buyer->payments()->count());

        $subscriber = $this->user();
        $subscriber->payments()->create(['amount' => 5000, 'currency' => 'RWF', 'payment_method' => 'mtn_momo', 'status' => 'completed', 'access_expires_at' => now()->addMonth()]);
        $subscriber->update(['has_paid_access' => true]);

        $this->assertReads($subscriber, $note, 5, 403);
    }

    public function test_a_student_only_sees_their_own_purchases(): void
    {
        $this->buy($this->user(), $this->note());

        $this->actingAs($this->user())->get('/student/notes')->assertInertia(fn (Assert $p) => $p->has('history', 0));
    }

    public function test_admin_can_grant_all_or_selected_notes_to_any_user(): void
    {
        $first = $this->note();
        $second = $this->note();
        $everything = $this->user();
        $selected = $this->user();

        $this->grant($everything, ['reason' => 'Scholarship'])->assertSessionHasNoErrors();
        $this->grant($selected, ['scope' => 'notes', 'note_ids' => [$first->id]])->assertSessionHasNoErrors();

        $this->assertReads($everything, $second, 20);
        $this->assertReads($everything, $this->note(), 20);
        $this->assertReads($selected, $first, 20);
        $this->assertReads($selected, $second, 5, 403);

        $this->actingAs($this->user('admin'))->get("/admin/users/{$selected->id}")->assertInertia(fn (Assert $p) => $p
            ->has('notesAccess.grants', 1)->where('notesAccess.grants.0.state', 'active'));
    }

    public function test_temporary_access_expires_and_access_can_be_revoked(): void
    {
        $note = $this->note();
        $student = $this->user();

        $this->grant($student, ['duration' => '7']);
        $this->assertReads($student, $note, 5);
        $this->travel(8)->days();
        $this->assertReads($student, $note, 5, 403);
        $this->travelBack();

        $grant = NoteAccessGrant::first();
        $admin = $this->user('admin');
        $this->actingAs($admin)->post("/admin/users/{$this->user()->id}/notes-access/{$grant->id}/revoke")->assertNotFound();
        $this->actingAs($admin)->post("/admin/users/{$student->id}/notes-access/{$grant->id}/revoke")->assertSessionHasNoErrors();
        $this->assertReads($student, $note, 5, 403);

        $this->grant($student, []);
        $this->actingAs($admin)->post("/admin/users/{$student->id}/notes-access/revoke-all");
        $this->assertReads($student, $note, 5, 403);
    }

    public function test_grant_input_is_validated_and_students_cannot_grant(): void
    {
        $student = $this->user();
        $draft = $this->note(5, ['status' => Note::DRAFT]);

        $this->grant($student, ['scope' => 'notes', 'note_ids' => [$draft->id]])->assertSessionHasErrors('note_ids.0');
        $this->grant($student, ['duration' => 'custom', 'expires_at' => now()->subDay()->toDateString()])->assertSessionHasErrors('expires_at');
        $this->actingAs($student)->post("/admin/users/{$student->id}/notes-access", ['scope' => 'all', 'duration' => 'permanent'])->assertForbidden();
        $this->assertSame(0, NoteAccessGrant::count());
    }

    public function test_revoking_a_grant_keeps_a_purchase_and_admin_can_revoke_a_purchase(): void
    {
        $student = $this->user();
        $note = $this->note();
        $purchase = $this->buy($student, $note);
        $admin = $this->user('admin');

        $this->actingAs($admin)->post("/admin/notes/purchases/{$purchase->id}/confirm", ['checked' => true, 'amount' => $purchase->amount])->assertSessionHasNoErrors();
        $this->actingAs($admin)->post("/admin/users/{$student->id}/notes-access/revoke-all");
        $this->assertReads($student, $note, 5);

        $this->actingAs($student)->post("/admin/notes/purchases/{$purchase->id}/revoke")->assertForbidden();
        $this->actingAs($admin)->post("/admin/notes/purchases/{$purchase->id}/revoke");
        $this->assertReads($student, $note, 5, 403);
        $this->assertSame('completed', $purchase->refresh()->status);
    }

    private function sendPages(User $admin, int $pages): string
    {
        $upload = (string) str()->uuid();

        foreach (range(0, $pages) as $page) {
            $this->actingAs($admin)->post("/admin/notes/uploads/{$upload}/{$page}", [
                'image' => UploadedFile::fake()->image('page.jpg', 800, 450),
            ])->assertOk();
        }

        return $upload;
    }

    public function test_admin_can_upload_replace_and_delete_a_note_without_server_pdf_tools(): void
    {
        $admin = $this->user('admin');
        $data = ['title' => 'Lesson', 'price' => 1500, 'status' => 'published', 'is_featured' => false];

        $upload = $this->sendPages($admin, 6);
        $this->actingAs($admin)->post('/admin/notes', [...$data, 'upload_id' => $upload, 'total_pages' => 7])
            ->assertSessionHasErrors('pdf');
        $this->actingAs($admin)->post('/admin/notes', [...$data, 'upload_id' => $upload, 'total_pages' => 6])
            ->assertSessionHasNoErrors();

        $note = Note::firstOrFail();
        $this->assertSame(6, $note->total_pages);
        Storage::disk('notes')->assertExists([$note->pagePath(6), $note->cover_path]);

        // Pages of a saved note cannot be overwritten, and only images are taken.
        $this->actingAs($admin)->post("/admin/notes/uploads/{$upload}/1", ['image' => UploadedFile::fake()->image('p.jpg')])
            ->assertStatus(409);
        $this->actingAs($admin)->postJson('/admin/notes/uploads/'.str()->uuid().'/1', ['image' => UploadedFile::fake()->create('x.php', 5)])
            ->assertStatus(422);
        $this->actingAs($this->user())->post('/admin/notes/uploads/'.str()->uuid().'/1', [])->assertForbidden();

        $replacement = $this->sendPages($admin, 2);
        $this->actingAs($admin)->post("/admin/notes/{$note->id}", [...$data, 'upload_id' => $replacement, 'total_pages' => 2])
            ->assertSessionHasNoErrors();
        Storage::disk('notes')->assertMissing($note->pagePath(1));
        $this->assertSame(2, $note->refresh()->total_pages);

        $this->actingAs($admin)->delete("/admin/notes/{$note->id}");
        $this->assertSame(0, Note::count());
        Storage::disk('notes')->assertMissing($note->pagePath(1));
    }

    public function test_the_default_note_loads_without_extra_software(): void
    {
        $this->seed(DefaultNoteSeeder::class);
        $this->seed(DefaultNoteSeeder::class);

        $this->assertSame(1, Note::count());
        $note = Note::firstOrFail();
        $this->assertSame(60, $note->total_pages);
        $this->assertReads($this->user(), $note, 4);
    }

    public function test_confirming_by_hand_needs_the_checks_and_is_refused_if_itec_says_no(): void
    {
        $reply = ['status' => 200, 'data' => ['status' => 'PENDING']];
        Http::swap(new Factory);
        Http::fake(function () use (&$reply) {
            return Http::response($reply);
        });
        $admin = $this->user('admin');
        $student = $this->user();
        $this->buy($student, $this->note());
        $purchase = NotePurchase::firstOrFail();
        $url = "/admin/notes/purchases/{$purchase->id}";
        $good = ['checked' => true, 'amount' => $purchase->amount];

        $this->actingAs($admin)->post("{$url}/confirm")->assertSessionHasErrors(['checked', 'amount']);
        $this->actingAs($admin)->post("{$url}/confirm", [...$good, 'amount' => 1])->assertSessionHasErrors('amount');
        $this->actingAs($admin)->postJson("{$url}/check")->assertExactJson(['status' => 'PENDING']);
        $this->actingAs($student)->postJson("{$url}/check")->assertForbidden();

        foreach ([['status' => 200, 'data' => ['status' => 'FAILED']], ['status' => 400, 'data' => ['message' => 'No transaction found']]] as $reply) {
            $this->actingAs($admin)->post("{$url}/confirm", $good)->assertSessionHasErrors('amount');
        }
        $this->assertSame('pending', $purchase->refresh()->status);

        $reply = ['status' => 200, 'data' => ['status' => 'PENDING']];
        $this->actingAs($admin)->post("{$url}/confirm", $good)->assertSessionHasNoErrors();
        $this->assertSame('completed', $purchase->refresh()->status);
    }

    public function test_a_purchased_note_cannot_be_deleted(): void
    {
        $note = $this->note();
        $this->buy($this->user(), $note);

        $this->actingAs($this->user('admin'))->delete("/admin/notes/{$note->id}")->assertSessionHas('error');
        $this->assertSame(1, Note::count());
    }

    public function test_admin_pages_render(): void
    {
        $note = $this->note();
        $admin = $this->user('admin');

        foreach (['', '/create', '/settings', '/purchases', "/{$note->id}/edit", "/{$note->id}/purchases"] as $path) {
            $this->actingAs($admin)->get('/admin/notes'.$path)->assertOk();
        }

        $this->actingAs($this->user())->get('/admin/notes')->assertForbidden();
    }
}
