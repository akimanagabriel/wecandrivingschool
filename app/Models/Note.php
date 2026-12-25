<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Note extends Model
{
    public const DRAFT = 'draft';

    public const PUBLISHED = 'published';

    protected $fillable = [
        'title', 'description', 'category', 'cover_path', 'pdf_path', 'pages_dir',
        'total_pages', 'price', 'status', 'is_featured', 'created_by',
    ];

    protected $casts = [
        'total_pages' => 'integer',
        'price' => 'integer',
        'is_featured' => 'boolean',
    ];

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', self::PUBLISHED);
    }

    public function isPublished(): bool
    {
        return $this->status === self::PUBLISHED;
    }

    public function purchases()
    {
        return $this->hasMany(NotePurchase::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function pagePath(int $page): string
    {
        return sprintf('%s/page-%04d.jpg', $this->pages_dir, $page);
    }
}
