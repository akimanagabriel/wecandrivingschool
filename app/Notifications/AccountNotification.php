<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

/**
 * Saved in the database at once: not queued, because the hosting runs no jobs.
 * Only the kind and its values are kept, so each reader sees their own language.
 */
class AccountNotification extends Notification
{
    public function __construct(
        private readonly string $kind,
        private readonly array $params,
        private readonly string $url,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return ['kind' => $this->kind, 'params' => $this->params, 'url' => $this->url];
    }
}
