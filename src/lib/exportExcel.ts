import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export interface ExportTest {
    consecutive_code: string;
    test_name: string;
    application: string;
    test_date: string;
    description: string;
    status_name: string;
    created_at: string;
    last_comment?: string;
    observations?: string;
}

export function exportTestsToExcel(tests: ExportTest[], filename: string = 'ClearQA 360°') {
    // Transform data for Excel
    const excelData = tests.map(test => ({
        'Código': test.consecutive_code,
        'Nombre Prueba': test.test_name || 'Sin nombre',
        'Aplicativo': test.application,
        'Fecha Prueba': format(new Date(test.test_date), 'dd/MM/yyyy', { locale: es }),
        'Descripción': test.description,
        'Estado': test.status_name,
        'Último Comentario': test.last_comment || 'Sin comentarios',
        'Observaciones': test.observations || 'Sin observaciones',
        'Creada': format(new Date(test.created_at), 'dd/MM/yyyy HH:mm', { locale: es })
    }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const columnWidths = [
        { wch: 15 }, // Código
        { wch: 30 }, // Nombre Prueba
        { wch: 12 }, // Aplicativo
        { wch: 15 }, // Fecha Prueba
        { wch: 50 }, // Descripción
        { wch: 20 }, // Estado
        { wch: 40 }, // Último Comentario
        { wch: 60 }, // Observaciones
        { wch: 20 }  // Creada
    ];
    worksheet['!cols'] = columnWidths;

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pruebas');

    // Generate filename with date
    const dateStr = format(new Date(), 'yyyy-MM-dd');
    const finalFilename = `${filename}_${dateStr}.xlsx`;

    // Download file
    XLSX.writeFile(workbook, finalFilename);
}
