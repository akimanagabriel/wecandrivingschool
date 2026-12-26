import { Info, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/use-translation';

export type ConfirmOptions = {
    title: string;
    message: string;
    /** What will happen, one short line each. */
    points?: string[];
    /** Label of the button that does it, e.g. "Delete user". */
    action: string;
    /** Red for anything that removes or cannot be undone. */
    danger?: boolean;
    /** A notice with a single button, nothing to decide. */
    notice?: boolean;
};

type Request = ConfirmOptions & { resolve: (agreed: boolean) => void };

let show: ((request: Request) => void) | null = null;

/** The app's own replacement for the browser's confirm() and alert(). */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
        if (show) {
            show({ ...options, resolve });
        } else {
            resolve(false);
        }
    });
}

/** Mounted once by the layout; draws whatever confirmDialog() asks for. */
export default function ConfirmDialogHost() {
    const { t } = useTranslation();
    const [request, setRequest] = useState<Request | null>(null);

    useEffect(() => {
        show = setRequest;

        return () => {
            show = null;
        };
    }, []);

    // Leaving the page while it is open counts as "no".
    useEffect(() => () => request?.resolve(false), [request]);

    if (!request) {
        return null;
    }

    const answer = (agreed: boolean) => {
        request.resolve(agreed);
        setRequest(null);
    };
    const Icon = request.notice ? Info : TriangleAlert;

    return (
        <Dialog open onOpenChange={(open) => !open && answer(false)}>
            <DialogContent
                role="alertdialog"
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
                onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <div
                        className={`mx-auto mb-1 flex h-12 w-12 items-center justify-center rounded-full sm:mx-0 ${
                            request.danger
                                ? 'bg-destructive/10 text-destructive'
                                : 'bg-primary/10 text-primary'
                        }`}
                    >
                        <Icon className="h-6 w-6" />
                    </div>
                    <DialogTitle className="break-words">
                        {request.title}
                    </DialogTitle>
                    <DialogDescription>{request.message}</DialogDescription>
                </DialogHeader>

                {request.points && (
                    <ul className="list-disc space-y-1.5 rounded-lg border bg-muted/50 py-3 pr-3 pl-8 text-sm">
                        {request.points.map((point) => (
                            <li key={point}>{point}</li>
                        ))}
                    </ul>
                )}

                <DialogFooter className="gap-2">
                    {!request.notice && (
                        // Comes first, so it has the focus and Enter is safe.
                        <Button variant="outline" onClick={() => answer(false)}>
                            {t('messages.common.cancel')}
                        </Button>
                    )}
                    <Button
                        variant={request.danger ? 'destructive' : 'default'}
                        onClick={(e) => e.detail < 2 && answer(true)}
                    >
                        {request.action}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
