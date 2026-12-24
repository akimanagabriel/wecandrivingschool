<?php

namespace Tests\Feature;

use App\Console\Commands\GenerateTranslationTypes;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Arr;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class LocalizationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        Role::findOrCreate('student');
        Role::findOrCreate('admin');
    }

    private function user(array $attributes = [], string $role = 'student'): User
    {
        $user = User::factory()->create();
        $user->forceFill($attributes)->save();
        $user->assignRole($role);

        return $user;
    }

    public function test_english_is_the_default(): void
    {
        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'en')
            ->where('fallbackLocale', 'en')
            ->where('translations.auth.login.submit', 'Log in'));
    }

    public function test_guest_can_switch_both_ways_and_the_choice_persists(): void
    {
        $this->from('/login?ref=abc')
            ->post(route('locale.update'), ['locale' => 'rw'])
            ->assertRedirect('/login?ref=abc')
            ->assertSessionHas('locale', 'rw')
            ->assertPlainCookie('locale', 'rw');

        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('locale', 'rw'));

        $this->post(route('locale.update'), ['locale' => 'en']);
        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));
    }

    public function test_unsupported_values_are_rejected_and_ignored(): void
    {
        foreach (['de', '../../etc', '', ['rw']] as $value) {
            $this->post(route('locale.update'), ['locale' => $value])->assertSessionHasErrors('locale');
        }

        $this->withSession(['locale' => 'xx'])
            ->get(route('login'))
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));
    }

    public function test_user_preference_is_saved_and_restored_at_login(): void
    {
        $user = $this->user();
        $roles = $user->getRoleNames()->all();

        $this->actingAs($user)->post(route('locale.update'), ['locale' => 'rw']);
        $this->assertSame('rw', $user->fresh()->locale);
        $this->assertSame($roles, $user->fresh()->getRoleNames()->all());

        // A different device: nothing in the session or cookies.
        $this->post(route('logout'));
        $this->flushSession();
        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
        $this->assertAuthenticatedAs($user);
        $this->get(route('profile.edit'))->assertInertia(fn (Assert $page) => $page->where('locale', 'rw'));
    }

    public function test_saved_preference_beats_the_session_and_others_adopt_it(): void
    {
        $saved = $this->user(['locale' => 'en']);
        $this->withSession(['locale' => 'rw'])
            ->post(route('login.store'), ['email' => $saved->email, 'password' => 'password']);
        $this->assertSame('en', $saved->fresh()->locale);

        $this->post(route('logout'));
        $this->flushSession();

        $unset = $this->user();
        $this->assertNull($unset->locale);
        $this->withSession(['locale' => 'rw'])
            ->post(route('login.store'), ['email' => $unset->email, 'password' => 'password']);
        $this->assertSame('rw', $unset->fresh()->locale);
    }

    public function test_new_accounts_start_in_english_unless_the_visitor_chose_otherwise(): void
    {
        $form = ['password' => 'password', 'password_confirmation' => 'password'];

        $this->post(route('register.store'), ['name' => 'A', 'email' => 'a@example.com', ...$form]);
        $this->assertSame('en', User::where('email', 'a@example.com')->value('locale'));

        $this->post(route('logout'));
        $this->flushSession();

        $this->withSession(['locale' => 'rw'])
            ->post(route('register.store'), ['name' => 'B', 'email' => 'b@example.com', ...$form]);
        $this->assertSame('rw', User::where('email', 'b@example.com')->value('locale'));
    }

    public function test_public_link_messages_and_password_mail_are_translated(): void
    {
        $this->withSession(['locale' => 'rw'])
            ->get(route('public.quiz.access', ['token' => 'missing']))
            ->assertInertia(fn (Assert $page) => $page->where('message', trans('messages.errors.link_not_found', [], 'rw')));

        $mail = (new ResetPassword('token'))->toMail($this->user());
        app()->setLocale('rw');
        $this->assertSame("Guhindura ijambo ry'ibanga", __($mail->subject));
    }

    public function test_validation_and_auth_errors_follow_the_language(): void
    {
        $this->post(route('login.store'), [])
            ->assertSessionHasErrors(['email' => 'The email field is required.']);

        $this->withSession(['locale' => 'rw'])
            ->post(route('login.store'), [])
            ->assertSessionHasErrors(['email' => 'imeyili ni ngombwa.']);

        $user = $this->user();
        $this->withSession(['locale' => 'rw'])
            ->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong'])
            ->assertSessionHasErrors(['email' => trans('auth.failed', [], 'rw')]);
    }

    public function test_french_is_supported(): void
    {
        $this->post(route('locale.update'), ['locale' => 'fr'])
            ->assertSessionHas('locale', 'fr');

        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page
            ->where('locale', 'fr')
            ->where('translations.auth.login.submit', 'Se connecter'));

        $this->post(route('login.store'), [])
            ->assertSessionHasErrors(['email' => 'Le champ adresse e-mail est obligatoire.']);
    }

    public function test_admin_strings_are_only_sent_to_admins(): void
    {
        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->missing('translations.admin'));

        $this->actingAs($this->user(role: 'admin'))
            ->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->has('translations.admin')->has('translations.billing'));
    }

    public function test_switching_does_not_grant_access(): void
    {
        $this->actingAs($this->user(['locale' => 'rw']))->get('/admin')->assertForbidden();
    }

    public function test_all_languages_have_the_same_keys_and_placeholders(): void
    {
        foreach (glob(lang_path('en/*.php')) as $file) {
            $group = basename($file);

            // validation.php has example "custom" and "attributes" entries that differ by design.
            if ($group === 'validation.php') {
                continue;
            }

            $en = Arr::dot(require $file);

            foreach (['rw', 'fr'] as $locale) {
                $other = Arr::dot(require lang_path("{$locale}/{$group}"));

                $this->assertEqualsCanonicalizing(array_keys($en), array_keys($other), "{$locale}/{$group}");

                foreach ($en as $key => $line) {
                    preg_match_all('/:[a-zA-Z_]+/', $line, $expected);
                    preg_match_all('/:[a-zA-Z_]+/', $other[$key], $actual);
                    $this->assertEqualsCanonicalizing(
                        array_unique($expected[0]),
                        array_unique($actual[0]),
                        "{$locale}/{$group}: {$key}",
                    );
                }
            }
        }
    }

    public function test_generated_typescript_keys_are_current(): void
    {
        $this->assertSame(
            GenerateTranslationTypes::contents(),
            file_get_contents(resource_path('js/types/translation-keys.ts')),
            'Run: php artisan lang:types',
        );
    }

    public function test_contact_page_is_public_and_localised(): void
    {
        $this->withSession(['locale' => 'rw'])
            ->get('/contact')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('contact')->where('locale', 'rw'));
    }
}
