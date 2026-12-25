<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One row of settings, read fresh on every request so changes apply at once. */
class NoteSetting extends Model
{
    protected $fillable = ['free_pages', 'currency', 'premium_enabled', 'purchases_enabled', 'preview_enabled'];

    protected $casts = [
        'free_pages' => 'integer',
        'premium_enabled' => 'boolean',
        'purchases_enabled' => 'boolean',
        'preview_enabled' => 'boolean',
    ];

    protected $attributes = [
        'free_pages' => 4,
        'currency' => 'RWF',
        'premium_enabled' => true,
        'purchases_enabled' => true,
        'preview_enabled' => true,
    ];

    public static function current(): self
    {
        return static::query()->first() ?? static::query()->create();
    }
}
