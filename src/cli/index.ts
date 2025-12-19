#!/usr/bin/env node
import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const program = new Command();

program
    .name('clearqa-cli')
    .description('CLI de IA para ClearQA 360° - Asistente de Gestión de Pruebas')
    .version('1.0.0');

// Command: Improve Text
program
    .command('improve')
    .description('Mejora y optimiza un texto o nota de prueba')
    .argument('[text]', 'Texto a mejorar (opcional)')
    .action(async (text) => {
        let inputText = text;

        if (!inputText) {
            const answers = await inquirer.prompt([
                {
                    type: 'input',
                    name: 'note',
                    message: 'Ingresa el texto que deseas mejorar:',
                    validate: (input: string) => input.trim() ? true : 'El texto no puede estar vacío'
                }
            ]);
            inputText = answers.note;
        }

        const spinner = ora('Analizando y optimizando texto...').start();

        // Simulate minor delay for "AI" feel
        await new Promise(resolve => setTimeout(resolve, 800));

        // Dynamic import
        const { improveTextWithAI } = await import('../lib/ai');
        const improved = improveTextWithAI(inputText);

        spinner.succeed(chalk.green('¡Texto Optimizado!'));
        console.log('\n' + chalk.cyan('Original:') + '\n' + inputText);
        console.log('\n' + chalk.yellow('Mejorado (IA):') + '\n' + chalk.bold(improved) + '\n');
    });

// Command: Generate Summary
program
    .command('summary')
    .description('Genera un resumen de actividades en un rango de fechas')
    .action(async () => {
        console.log(chalk.blue.bold('🤖 ClearQA 360° - Generador de Resúmenes\n'));

        const answers = await inquirer.prompt([
            {
                type: 'input',
                name: 'startDate',
                message: 'Fecha de Inicio (YYYY-MM-DD):',
                default: new Date().toISOString().split('T')[0],
                validate: (input: string) => /\d{4}-\d{2}-\d{2}/.test(input) ? true : 'Formato inválido. Use YYYY-MM-DD'
            },
            {
                type: 'input',
                name: 'endDate',
                message: 'Fecha de Fin (YYYY-MM-DD):',
                default: new Date().toISOString().split('T')[0],
                validate: (input: string) => /\d{4}-\d{2}-\d{2}/.test(input) ? true : 'Formato inválido. Use YYYY-MM-DD'
            }
        ]);

        const spinner = ora(`Generando resumen del ${answers.startDate} al ${answers.endDate}...`).start();

        try {
            // Dynamic import
            const { generateBatchSummary } = await import('../lib/ai');
            const summary = await generateBatchSummary(answers.startDate, answers.endDate);
            spinner.succeed(chalk.green('Resumen Generado con Éxito'));

            console.log(chalk.gray('----------------------------------------'));
            console.log(summary);
            console.log(chalk.gray('----------------------------------------'));

        } catch (error) {
            spinner.fail(chalk.red('Error al generar el resumen'));
            console.error(error);
        }
    });

// Command: Analyze Risk
program
    .command('analyze')
    .description('Analiza el riesgo de una prueba basado en su descripción')
    .argument('<description>', 'Descripción de la prueba')
    .option('-a, --app <app>', 'Aplicativo (SFL, SPL, SCA)', 'SFL')
    .action(async (description, options) => {
        const spinner = ora('Analizando factores de riesgo...').start();

        // Dynamic import
        const { analyzeTestRisk } = await import('../lib/ai');

        // Simulate delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const result = analyzeTestRisk(description, options.app);

        if (result.risk === 'ALTO') {
            spinner.warn(chalk.red.bold(`RIESGO DETECTADO: ${result.risk}`));
        } else if (result.risk === 'MEDIO') {
            spinner.succeed(chalk.yellow.bold(`NIVEL DE RIESGO: ${result.risk}`));
        } else {
            spinner.succeed(chalk.green.bold(`NIVEL DE RIESGO: ${result.risk}`));
        }

        console.log(chalk.cyan('\nAnálisis:'));
        console.log(result.reasoning + '\n');
    });

// Command: Checklist
program
    .command('checklist')
    .description('Genera una lista de verificación sugerida')
    .argument('<topic>', 'Tema o nombre de la prueba')
    .action(async (topic) => {
        const spinner = ora(`Generando checklist para "${topic}"...`).start();

        // Dynamic import
        const { generateTestChecklist } = await import('../lib/ai');

        // Simulate delay
        await new Promise(resolve => setTimeout(resolve, 1200));

        const checklist = generateTestChecklist(topic);

        spinner.succeed(chalk.green('Checklist Sugerido:'));
        console.log('');
        checklist.forEach((item, index) => {
            console.log(`${index + 1}. [ ] ${item}`);
        });
        console.log('');
    });

program.parse();
