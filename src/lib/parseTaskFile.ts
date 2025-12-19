// Simple parser for Markdown task files
// PDF support removed due to library compatibility issues

export async function parseTaskFile(file: File): Promise<string[]> {
    const fileType = file.name.split('.').pop()?.toLowerCase();

    if (fileType === 'md' || fileType === 'markdown' || fileType === 'txt') {
        const text = await file.text();
        return extractChecklistItems(text);
    }

    throw new Error('Solo se soportan archivos .md o .txt por ahora. Use formato Markdown.');
}

function extractChecklistItems(text: string): string[] {
    const items: string[] = [];
    const lines = text.split('\n');

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let item = trimmed;

        // Remove various list markers
        item = item.replace(/^[-*•]\s*\[[ xX]\]\s*/, ''); // - [ ] or - [x]
        item = item.replace(/^[-*•]\s*/, ''); // - or * or •        item = item.replace(/^\d+\.\s*/, ''); // 1. 2. etc
        item = item.replace(/^#{1,6}\s*/, ''); // # headers

        // Only add items that look like valid checklist items
        if (item && item.length > 3 && item.length < 500 && !item.match(/^(title|author|date):/i)) {
            items.push(item);
        }
    }

    return items;
}
