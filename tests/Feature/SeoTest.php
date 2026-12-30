<?php

namespace Tests\Feature;

use App\Models\SharedAccessLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        config(['app.url' => 'https://www.wecandrivingschool.com']);
    }

    public function test_public_pages_carry_search_and_preview_tags(): void
    {
        $this->get('/')->assertOk()
            ->assertSee('<link rel="canonical" href="https://www.wecandrivingschool.com/">', false)
            ->assertSee('<meta property="og:image" content="https://www.wecandrivingschool.com/og-image.jpg">', false)
            ->assertSee('hreflang="rw" href="https://www.wecandrivingschool.com/?lang=rw"', false)
            ->assertSee('"@type":"DrivingSchool"', false)
            ->assertSee('content="index, follow', false);

        $this->get('/contact')->assertSee('href="https://www.wecandrivingschool.com/contact"', false);
    }

    public function test_other_pages_are_not_listed(): void
    {
        $this->get('/login')->assertSee('content="noindex, nofollow"', false)->assertDontSee('rel="canonical"', false);
    }

    public function test_each_language_has_its_own_address_and_the_menu_still_works(): void
    {
        $this->get('/contact?lang=rw')
            ->assertSee('<html lang="rw"', false)
            ->assertSee('href="https://www.wecandrivingschool.com/contact?lang=rw"', false);

        $this->from(url('/contact?lang=rw'))->post('/locale', ['locale' => 'fr'])->assertRedirect(url('/contact'));
        $this->get('/contact')->assertSee('<html lang="fr"', false);
        $this->get('/contact?lang=xx')->assertSee('<html lang="fr"', false);
    }

    public function test_sitemap_and_robots(): void
    {
        $xml = $this->get('/sitemap.xml')->assertOk()->getContent();
        $this->assertNotFalse(simplexml_load_string($xml));
        $this->assertSame(6, substr_count($xml, '<loc>'));

        $this->get('/robots.txt')->assertOk()->assertSee('Sitemap: https://www.wecandrivingschool.com/sitemap.xml');
    }

    public function test_link_previews_do_not_use_up_a_shared_link(): void
    {
        $link = SharedAccessLink::create(['name' => 'n', 'max_uses' => 1, 'is_active' => true, 'created_by' => User::factory()->create()->id]);

        $this->withHeader('User-Agent', 'WhatsApp/2.23')->get("/shared/access/{$link->token}")
            ->assertOk()->assertSee('og:image', false)->assertDontSee($link->token);

        $this->assertSame(0, $link->fresh()->used_count);
    }
}
