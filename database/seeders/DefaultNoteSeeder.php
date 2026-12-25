<?php

namespace Database\Seeders;

use App\Models\Note;
use App\Models\NoteSetting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Adds the school's first note. Safe to run again: it is only added once. */
class DefaultNoteSeeder extends Seeder
{
    public function run(): void
    {
        NoteSetting::current();

        $title = "Amategeko y'Umuhanda";

        if (Note::where('title', $title)->exists()) {
            return;
        }

        // The pages are already converted, so no PDF software is needed.
        $source = database_path('seeders/notes');
        $pages = glob("{$source}/pages/page-*.jpg");
        $folder = (string) Str::uuid();
        $disk = Storage::disk('notes');

        $disk->put("{$folder}/cover.jpg", file_get_contents("{$source}/cover.jpg"));

        foreach ($pages as $page) {
            $disk->put("{$folder}/pages/".basename($page), file_get_contents($page));
        }

        Note::create([
            'title' => $title,
            'description' => "Amasomo y'amategeko y'umuhanda: ibisobanuro by'amagambo, ibyapa, ibimenyetso n'imyitwarire y'abayobozi b'ibinyabiziga.",
            'category' => "Amategeko y'umuhanda",
            'price' => 2000,
            'status' => Note::PUBLISHED,
            'is_featured' => true,
            'pdf_path' => "{$folder}/original.pdf",
            'pages_dir' => "{$folder}/pages",
            'cover_path' => "{$folder}/cover.jpg",
            'total_pages' => count($pages),
        ]);
    }
}
