import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function downloadPaymentInvoice(invoice: HTMLElement, filename: string): Promise<void> {
    await invoice.ownerDocument.fonts.ready;
    const bounds = invoice.getBoundingClientRect();
    const blocks = [...invoice.querySelectorAll('[data-pdf-block]')].map(element => {
        const block = element.getBoundingClientRect();
        return { top: block.top - bounds.top, bottom: block.bottom - bounds.top };
    });
    const canvas = await html2canvas(invoice, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const margin = 10;
    const pageWidth = pdf.internal.pageSize.getWidth() - 2 * margin;
    const pageHeight = pdf.internal.pageSize.getHeight() - 2 * margin;
    const maxPagePixels = Math.floor(pageHeight * canvas.width / pageWidth);
    const scale = canvas.height / bounds.height;
    const page = invoice.ownerDocument.createElement('canvas');
    page.width = canvas.width;
    const context = page.getContext('2d');
    if (!context || !canvas.width || !canvas.height) throw new Error('Invoice could not be rendered.');

    let start = 0;
    while (start < canvas.height) {
        let end = Math.min(start + maxPagePixels, canvas.height);
        if (end < canvas.height) {
            const splitBlocks = blocks
                .filter(block => block.top * scale > start + 1 && block.top * scale < end && block.bottom * scale > end);
            if (splitBlocks.length) end = Math.floor(Math.min(...splitBlocks.map(block => block.top * scale)));
        }
        page.height = end - start;
        context.drawImage(canvas, 0, start, canvas.width, page.height, 0, 0, page.width, page.height);
        if (start > 0) pdf.addPage();
        pdf.addImage(page, 'PNG', margin, margin, pageWidth, page.height * pageWidth / page.width, undefined, 'FAST');
        start = end;
    }
    pdf.save(filename);
}
