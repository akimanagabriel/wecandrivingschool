import axios from 'axios';

/**
 * Turns a PDF into one JPEG per page in the administrator's browser and uploads
 * them one by one, so the server needs no PDF software and no large uploads.
 */
export async function uploadPdfPages(
    file: File,
    maxPages: number,
    // Called before each page, and again with its picture once it is drawn.
    // Throwing from it stops the upload.
    onProgress: (page: number, total: number, image?: Blob) => void,
): Promise<{ upload_id: string; total_pages: number }> {
    const { document_, close } = await openPdf(file);

    try {
        const total = document_.numPages;

        if (total > maxPages) {
            throw new Error('too_long');
        }

        const uploadId = uuid();
        const send = async (page: number, image: Blob) => {
            const body = new FormData();
            body.append('image', image, 'page.jpg');
            const url = `/admin/notes/uploads/${uploadId}/${page}`;

            // One retry, for a short network hiccup.
            await axios.post(url, body).catch(() => axios.post(url, body));
        };

        for (let number = 1; number <= total; number++) {
            onProgress(number, total);
            const page = await document_.getPage(number);

            if (number === 1) {
                await send(0, await render(page, 640));
            }

            const image = await render(page, 1600);
            onProgress(number, total, image);
            await send(number, image);
            page.cleanup();
        }

        return { upload_id: uploadId, total_pages: total };
    } finally {
        close();
    }
}

/** Reads a chosen PDF before uploading: page count and a picture of page 1. */
export async function inspectPdf(
    file: File,
): Promise<{ pages: number; thumbnail: Blob }> {
    const { document_, close } = await openPdf(file);

    try {
        const page = await document_.getPage(1);

        return {
            pages: document_.numPages,
            thumbnail: await render(page, 320),
        };
    } finally {
        close();
    }
}

async function openPdf(file: File) {
    // Loaded only when an administrator actually chooses a document.
    const [pdfjs, { default: PdfWorker }] = await Promise.all([
        import('pdfjs-dist/legacy/build/pdf.mjs'),
        import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker'),
    ]);
    const data = await file.arrayBuffer();
    const worker = new PdfWorker();
    const close = () => {
        worker.terminate();

        if (pdfjs.GlobalWorkerOptions.workerPort === worker) {
            pdfjs.GlobalWorkerOptions.workerPort = null;
        }
    };
    pdfjs.GlobalWorkerOptions.workerPort = worker;

    try {
        const document_ = await pdfjs.getDocument({ data }).promise;

        return { document_, close };
    } catch {
        close();

        throw new Error('unreadable');
    }
}

async function render(
    page: import('pdfjs-dist').PDFPageProxy,
    longSide: number,
): Promise<Blob> {
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
        scale: longSide / Math.max(size.width, size.height),
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext('2d')!;

    await page.render({ canvasContext: context, viewport }).promise;

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('render'))),
            'image/jpeg',
            0.82,
        ),
    );
}

/** crypto.randomUUID only exists on HTTPS and localhost. */
function uuid(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
