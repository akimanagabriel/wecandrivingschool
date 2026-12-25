<?php

namespace App\Services;

use App\Models\Note;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Keeps each note's page images in private storage, so the browser only ever
 * receives the pages the reader is allowed to see.
 *
 * PDFs are turned into images by the administrator's browser while uploading,
 * so the server needs no extra software (this works on shared hosting).
 */
class NoteDocument
{
    /** Saves one converted page. Page 0 is the small cover picture. */
    public function addPage(string $upload, int $page, UploadedFile $image): void
    {
        // Pages of a note that already exists can never be overwritten.
        abort_if($this->isUsed($upload), 409);

        Storage::disk('notes')->putFileAs(
            $page === 0 ? $upload : "{$upload}/pages",
            $image,
            $page === 0 ? 'cover.jpg' : sprintf('page-%04d.jpg', $page),
        );
    }

    /**
     * Checks that every page arrived and returns the values to save on the note.
     *
     * @return array{pdf_path: string, pages_dir: string, total_pages: int, cover_path: string}
     */
    public function finish(string $upload, int $pages): array
    {
        $disk = Storage::disk('notes');
        $complete = ! $this->isUsed($upload) && $disk->exists("{$upload}/cover.jpg");

        for ($page = 1; $complete && $page <= $pages; $page++) {
            $complete = $disk->exists(sprintf('%s/pages/page-%04d.jpg', $upload, $page));
        }

        if (! $complete) {
            throw ValidationException::withMessages(['pdf' => __('notes_admin.errors.pages_missing')]);
        }

        return [
            // Where the original PDF is kept when it is small enough to upload.
            'pdf_path' => "{$upload}/original.pdf",
            'pages_dir' => "{$upload}/pages",
            'cover_path' => "{$upload}/cover.jpg",
            'total_pages' => $pages,
        ];
    }

    private function isUsed(string $upload): bool
    {
        return Note::where('pages_dir', "{$upload}/pages")->exists();
    }

    /** Removes a note's folder. Takes any path inside it. */
    public function delete(string $pathInFolder): void
    {
        $folder = Str::before($pathInFolder, '/');

        if (Str::isUuid($folder)) {
            Storage::disk('notes')->deleteDirectory($folder);
        }
    }

    /** Clears up uploads that were started more than a day ago and never saved. */
    public function deleteAbandoned(): void
    {
        $disk = Storage::disk('notes');

        foreach ($disk->directories() as $folder) {
            if (! Str::isUuid($folder) || $this->isUsed($folder)) {
                continue;
            }

            $newest = collect($disk->allFiles($folder))->max(fn (string $file) => $disk->lastModified($file));

            if ($newest !== null && $newest < now()->subDay()->getTimestamp()) {
                $disk->deleteDirectory($folder);
            }
        }
    }
}
