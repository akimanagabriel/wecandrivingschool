<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

/** The bell in the header. Small answers, because it is asked for often. */
class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'unread' => $user->unreadNotifications()->count(),
            'items' => $user->notifications()->limit(15)->get()->map(fn (DatabaseNotification $n) => [
                'id' => $n->id,
                'kind' => $n->data['kind'],
                'params' => $n->data['params'],
                'url' => $n->data['url'],
                'read' => $n->read_at !== null,
                'createdAt' => $n->created_at->toIso8601String(),
            ]),
        ]);
    }

    public function read(Request $request, string $id): JsonResponse
    {
        // Looked up among the reader's own, so nobody can touch another's.
        $request->user()->notifications()->findOrFail($id)->markAsRead();

        return response()->json(['ok' => true]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json(['ok' => true]);
    }
}
