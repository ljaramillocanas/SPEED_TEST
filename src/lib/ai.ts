import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Improves text using simulated AI rules
 */
export function improveTextWithAI(originalText: string): string {
    if (!originalText.trim()) return '';

    let improvedText = originalText.trim();

    // 1. Professional replacements dictionary
    const replacements: Record<string, string> = {
        'checar': 'verificar',
        'chequear': 'validar',
        'ok': 'correcto',
        'todo bien': 'funcionamiento correcto',
        'no jala': 'no funciona correctamente',
        'ta mal': 'presenta inconsistencias',
        'bug': 'incidencia',
        'error': 'error',
        'se cayo': 'el servicio no está disponible',
        'no deja': 'el sistema no permite',
        'ya quedo': 'corrección aplicada y verificada',
        'listo': 'finalizado',
        'arreglado': 'solucionado',
        'se reviso': 'se revisó',
        'validacion': 'validación',
        'configuracion': 'configuración',
        'boton': 'botón',
        'pantalla': 'interfaz',
        'fix': 'corrección'
    };

    // Replace terms (case insensitive)
    Object.entries(replacements).forEach(([slang, formal]) => {
        const regex = new RegExp(`\\b${slang}\\b`, 'gi');
        improvedText = improvedText.replace(regex, formal);
    });

    // 2. Enforce Prefix "Se ha verificado: "
    // Remove common user prefixes if they exist to avoid duplication
    const commonPrefixes = [
        /^se ha verificado:?\s*/i,
        /^verificado:?\s*/i,
        /^se verifico:?\s*/i,
        /^revisado:?\s*/i,
        /^validacion:?\s*/i,
        /^nota:?\s*/i
    ];

    commonPrefixes.forEach(prefix => {
        improvedText = improvedText.replace(prefix, '');
    });

    // Lowercase the first letter of the remaining text unless it's an acronym/generic
    if (improvedText.length > 1 && improvedText !== improvedText.toUpperCase() && improvedText[1] === improvedText[1].toLowerCase()) {
        improvedText = improvedText.charAt(0).toLowerCase() + improvedText.slice(1);
    }

    // Add the formal prefix
    improvedText = `Se ha verificado: ${improvedText}`;

    // 3. Ensure punctuation
    if (!improvedText.match(/[.!?]$/)) {
        improvedText += '.';
    }

    return improvedText;
}

/**
 * Generates a batch summary of activities for a date range
 */
export async function generateBatchSummary(startDate: string, endDate: string): Promise<string> {
    try {
        // 1. Fetch tests in range
        const { data: testsInRange, error: testsError } = await supabase
            .from('tests')
            .select('id, consecutive_code, test_name, application')
            .gte('test_date', startDate)
            .lte('test_date', endDate);

        if (testsError) throw testsError;

        if (!testsInRange || testsInRange.length === 0) {
            return 'No se encontraron pruebas en el rango de fechas seleccionado.';
        }

        // 2. Fetch updates (notes) for these tests
        const testIds = testsInRange.map(t => t.id);
        const { data: updates, error: updatesError } = await supabase
            .from('test_updates')
            .select('test_id, note, created_at')
            .in('test_id', testIds)
            .not('note', 'is', null) // Only interested in updates with notes
            .order('created_at', { ascending: true }); // Chronological order

        if (updatesError) throw updatesError;

        // 3. Aggregate and Summarize
        let summaryText = `RESUMEN DE ACTIVIDADES (${format(new Date(startDate), 'dd/MM/yyyy')} - ${format(new Date(endDate), 'dd/MM/yyyy')})\n\n`;

        // Group by application
        const apps = ['SFL', 'SPL', 'SCA'];
        let totalActivities = 0;

        for (const app of apps) {
            const appTests = testsInRange.filter(t => t.application === app);
            if (appTests.length === 0) continue;

            summaryText += `## ${app}\n`;

            for (const test of appTests) {
                const testUpdates = updates?.filter(u => u.test_id === test.id) || [];
                if (testUpdates.length === 0) continue;

                summaryText += `* **${test.consecutive_code}** (${test.test_name || 'Sin nombre'}):\n`;
                testUpdates.forEach(u => {
                    let cleanNote = u.note || '';
                    summaryText += `  - ${cleanNote}\n`;
                    totalActivities++;
                });
                summaryText += '\n';
            }
        }

        if (totalActivities === 0) {
            summaryText += "No se registraron avances documentados en las pruebas de este periodo.";
        } else {
            summaryText += `\n---\nTotal de actividades registradas: ${totalActivities}`;
        }

        return summaryText;

    } catch (error) {
        console.error('Error in generateBatchSummary:', error);
        throw new Error('Error generando resumen');
    }
}

/**
 * Generates a structured test description using templates
 */
export function generateTestDescription(testName: string, app: string, testDate: string): string {
    const name = testName || 'funcionalidad del sistema';

    // Manually parse YYYY-MM-DD to ensure we get the exact date without timezone issues
    const [year, month, day] = testDate.split('-').map(Number);
    const months = [
        'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
        'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    const date = `${day} de ${months[month - 1]} de ${year}`;

    const templates = [
        `**Prueba de ${name}**\n\n**Sistema:** ${app}\n**Fecha programada:** ${date}\n\n**Objetivos:**\n- Validar el correcto funcionamiento de ${name.toLowerCase()}\n- Verificar la integridad de los datos procesados\n- Confirmar el rendimiento esperado del sistema\n\n**Procedimiento:**\n1. Preparar ambiente de pruebas\n2. Ejecutar casos de prueba definidos\n3. Documentar resultados y evidencias\n4. Reportar hallazgos\n\n**Criterios de éxito:**\n✓ Todas las funcionalidades operan correctamente\n✓ No se presentan errores críticos\n✓ El rendimiento cumple con los estándares establecidos`,

        `**Descripción de Prueba - ${name}**\n\n📋 **Alcance:** Validación completa de ${name.toLowerCase()} en el aplicativo ${app}\n\n🎯 **Propósito:**\nVerificar que ${name.toLowerCase()} cumple con los requisitos funcionales y de calidad establecidos.\n\n**Casos de prueba a ejecutar:**\n• Caso 1: Validación de funcionalidad principal\n• Caso 2: Pruebas de integración\n• Caso 3: Validación de datos\n• Caso 4: Pruebas de rendimiento\n\n**Resultado esperado:**\nSistema operando dentro de los parámetros normales, sin errores críticos o bloqueantes.\n\n**Notas:**\nPrueba programada para ${date}. Documentar cualquier hallazgo o comportamiento inesperado.`,

        `# ${name}\n\n## Información General\n- **Aplicativo:** ${app}\n- **Fecha:** ${date}\n- **Tipo:** Prueba funcional\n\n## Descripción\nPrueba enfocada en validar ${name.toLowerCase()} dentro del sistema ${app}. Se verificará el correcto funcionamiento, integridad de datos y cumplimiento de requisitos.\n\n## Actividades\n1. **Preparación**\n   - Configurar ambiente de pruebas\n   - Verificar datos de prueba\n\n2. **Ejecución**\n   - Ejecutar casos de prueba definidos\n   - Capturar evidencias (screenshots, logs)\n\n3. **Validación**\n   - Verificar resultados vs. esperados\n   - Documentar hallazgos\n\n## Criterios de Aceptación\n- [ ] Funcionalidad opera correctamente\n- [ ] Sin errores críticos\n- [ ] Rendimiento aceptable\n- [ ] Datos procesados correctamente`
    ];

    return templates[Math.floor(Math.random() * templates.length)];
}

/**
 * Analyzes the risk level of a test based on its description and metadata
 */
export function analyzeTestRisk(description: string, app: string): { risk: 'ALTO' | 'MEDIO' | 'BAJO', reasoning: string } {
    const text = description.toLowerCase();

    // Risk keywords
    const criticalKeywords = ['pagos', 'seguridad', 'login', 'autenticación', 'base de datos', 'producción', 'crítico', 'dinero', 'transferencia', 'api', 'core'];
    const mediumKeywords = ['reporte', 'visualización', 'filtro', 'busqueda', 'configuración', 'edición', 'validacion'];

    const criticalMatches = criticalKeywords.filter(k => text.includes(k));
    const mediumMatches = mediumKeywords.filter(k => text.includes(k));

    if (criticalMatches.length > 0 || app === 'SCA') { // Assuming SCA is a critical app for example
        return {
            risk: 'ALTO',
            reasoning: `Se detectaron componentes críticos: ${criticalMatches.join(', ')}.`
        };
    }

    if (mediumMatches.length > 0) {
        return {
            risk: 'MEDIO',
            reasoning: `Funcionalidad de complejidad media: ${mediumMatches.join(', ')}.`
        };
    }

    return {
        risk: 'BAJO',
        reasoning: 'No se detectaron factores de riesgo crítico en la descripción.'
    };
}

/**
 * Generates a suggested checklist based on test name/topic
 */
export function generateTestChecklist(testName: string): string[] {
    const lowerName = testName.toLowerCase();
    let checklist: string[] = [
        'Verificar carga correcta de la página',
        'Validar diseño responsive (móvil/desktop)',
        'Comprobar ortografía y gramática'
    ];

    if (lowerName.includes('login') || lowerName.includes('acceso') || lowerName.includes('autenticacion')) {
        checklist.push(
            'Probar credenciales válidas',
            'Probar credenciales inválidas',
            'Verificar recuperación de contraseña',
            'Validar bloqueo tras intentos fallidos',
            'Comprobar cierre de sesión'
        );
    } else if (lowerName.includes('form') || lowerName.includes('registro') || lowerName.includes('crear')) {
        checklist.push(
            'Validar campos obligatorios',
            'Probar límites de caracteres',
            'Verificar validaciones de formato (email, fecha)',
            'Intentar inyección SQL básica en campos de texto',
            'Comprobar mensaje de éxito al guardar'
        );
    } else if (lowerName.includes('reporte') || lowerName.includes('exportar')) {
        checklist.push(
            'Verificar filtros de búsqueda',
            'Validar datos del reporte vs base de datos',
            'Probar exportación a Excel/PDF',
            'Comprobar tiempos de respuesta con gran volumen de datos'
        );
    } else {
        checklist.push(
            'Validar flujo principal (Happy Path)',
            'Probar casos borde (Edge Cases)',
            'Verificar manejo de errores',
            'Comprobar persistencia de datos'
        );
    }

    return checklist;
}
