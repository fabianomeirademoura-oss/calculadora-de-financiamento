/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { Simulation } from '../types';
import { formatCurrency, formatPercent } from './finance';

/**
 * Generates a polished PDF with the budgeting scenarios and payment comparisons.
 */
export function generateSimulationPDF(
  simulation: Simulation,
  preferredSystem: 'price' | 'sac' | 'both' = 'both'
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Color Palette
  const colors = {
    primary: [30, 41, 59],     // Slate 800 - #1e293b
    secondary: [71, 85, 105],  // Slate 600 - #475569
    accent: [13, 148, 136],     // Teal 600 - #0d9488
    lightBg: [248, 250, 252],  // Slate 50 - #f8fafc
    border: [226, 232, 240],   // Slate 200 - #e2e8f0
    textDark: [15, 23, 42],    // Slate 900 - #0f172a
    textMuted: [100, 116, 139] // Slate 500 - #64748b
  };

  const marginX = 15;
  let currentY = 15;

  // --- PAGE HEADER ---
  // Draw primary colored background stripe at top
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.rect(0, 0, 210, 35, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('SIMULAÇÃO DE FINANCIAMENTO', marginX, 15);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(200, 220, 240);
  doc.text(`Orçamento Comercial Rápido - Emitido em ${new Date(simulation.createdAt).toLocaleDateString('pt-BR')}`, marginX, 22);
  doc.text(`Identificador: #${simulation.id.substring(0, 8).toUpperCase()}`, marginX, 27);

  // App logo / placeholder text in white on the right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Calculadora', 160, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Financiamento Express', 160, 22);

  currentY = 45;

  // --- CLIENT INFO ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(colors.textDark[0], colors.textDark[1], colors.textDark[2]);
  doc.text('DADOS DO CLIENTE E CONTRATO', marginX, currentY);
  
  // Underline
  doc.setDrawColor(colors.accent[0], colors.accent[1], colors.accent[2]);
  doc.setLineWidth(0.5);
  doc.line(marginX, currentY + 1.5, 195, currentY + 1.5);

  currentY += 8;

  // Render client grid
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Nome do Cliente:', marginX, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(simulation.clientName, marginX + 32, currentY);

  currentY += 6;

  // Two columns for financing details
  const col1X = marginX;
  const col2X = 110;

  // Col 1: Financial values
  doc.setFont('helvetica', 'bold');
  doc.text('Valor Total do Bem:', col1X, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(formatCurrency(simulation.assetValue), col1X + 40, currentY);

  doc.setFont('helvetica', 'bold');
  doc.text('Taxa de Juros:', col2X, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(`${simulation.interestRate}% a.${simulation.interestRateType === 'monthly' ? 'm.' : 'a.'}`, col2X + 30, currentY);

  currentY += 6;

  doc.setFont('helvetica', 'bold');
  doc.text('Valor da Entrada:', col1X, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(formatCurrency(simulation.downPayment), col1X + 40, currentY);

  doc.setFont('helvetica', 'bold');
  doc.text('Prazo Total:', col2X, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(`${simulation.term} meses`, col2X + 30, currentY);

  currentY += 6;

  doc.setFont('helvetica', 'bold');
  doc.text('Valor Financiado:', col1X, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colors.accent[0], colors.accent[1], colors.accent[2]);
  doc.text(formatCurrency(simulation.financedAmount), col1X + 40, currentY);
  doc.setTextColor(colors.textDark[0], colors.textDark[1], colors.textDark[2]);

  currentY += 12;

  // --- COMPARISON SECTION ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('COMPARAÇÃO DOS SISTEMAS DE AMORTIZAÇÃO', marginX, currentY);
  
  // Underline
  doc.line(marginX, currentY + 1.5, 195, currentY + 1.5);

  currentY += 6;

  // Draw Comparison Table (Headers)
  const cellW = 56;
  const tableX = marginX;
  
  doc.setFillColor(colors.lightBg[0], colors.lightBg[1], colors.lightBg[2]);
  doc.rect(tableX, currentY, 180, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
  
  doc.text('Métrica / Indicador', tableX + 3, currentY + 5.5);
  doc.text('Tabela Price (Fixo)', tableX + 65, currentY + 5.5);
  doc.text('Tabela SAC (Decrescente)', tableX + 125, currentY + 5.5);

  currentY += 8;

  // Rows of Comparison
  const comparisons = [
    { label: 'Parcela Inicial', price: formatCurrency(simulation.priceResult.firstPayment), sac: formatCurrency(simulation.sacResult.firstPayment) },
    { label: 'Parcela Final', price: formatCurrency(simulation.priceResult.lastPayment), sac: formatCurrency(simulation.sacResult.lastPayment) },
    { label: 'Parcela Média', price: formatCurrency(simulation.priceResult.averagePayment), sac: formatCurrency(simulation.sacResult.averagePayment) },
    { label: 'Total de Juros Cobrados', price: formatCurrency(simulation.priceResult.totalInterest), sac: formatCurrency(simulation.sacResult.totalInterest) },
    { label: 'Total Pago (Financiado + Juros)', price: formatCurrency(simulation.priceResult.totalPaid), sac: formatCurrency(simulation.sacResult.totalPaid) },
    { label: 'Custo Total do Bem com Juros', price: formatCurrency(simulation.priceResult.totalPaid + simulation.downPayment), sac: formatCurrency(simulation.sacResult.totalPaid + simulation.downPayment) }
  ];

  doc.setLineWidth(0.1);
  doc.setDrawColor(colors.border[0], colors.border[1], colors.border[2]);

  comparisons.forEach((row, idx) => {
    // Fill alternating backgrounds
    if (idx % 2 === 1) {
      doc.setFillColor(colors.lightBg[0], colors.lightBg[1], colors.lightBg[2]);
      doc.rect(tableX, currentY, 180, 8, 'F');
    }
    
    doc.setTextColor(colors.textDark[0], colors.textDark[1], colors.textDark[2]);
    doc.setFont('helvetica', idx === comparisons.length - 1 ? 'bold' : 'normal');
    doc.text(row.label, tableX + 3, currentY + 5.5);
    
    doc.setFont('helvetica', 'normal');
    if (idx === 3 || idx === 4 || idx === 5) {
      // Highlight total fees/total costs mildly inside price vs sac
      const isPriceOptimal = idx === 3 ? (simulation.priceResult.totalInterest < simulation.sacResult.totalInterest) : (simulation.priceResult.totalPaid < simulation.sacResult.totalPaid);
      doc.setTextColor(isPriceOptimal ? colors.accent[0] : colors.textDark[0]);
    }
    doc.text(row.price, tableX + 65, currentY + 5.5);

    doc.setTextColor(colors.textDark[0]);
    if (idx === 3 || idx === 4 || idx === 5) {
      const isSacOptimal = idx === 3 ? (simulation.sacResult.totalInterest < simulation.priceResult.totalInterest) : (simulation.sacResult.totalPaid < simulation.priceResult.totalPaid);
      doc.setTextColor(isSacOptimal ? colors.accent[0] : colors.textDark[0]);
    }
    doc.text(row.sac, tableX + 125, currentY + 5.5);
    
    // Bottom border
    doc.line(tableX, currentY + 8, tableX + 180, currentY + 8);
    currentY += 8;
  });

  currentY += 6;

  // --- CHOSEN PLAN PREVIEW (Price or SAC Detail) ---
  const showSection = preferredSystem !== 'both';
  const displaySystem = preferredSystem === 'both' ? 'price' : preferredSystem;
  const result = displaySystem === 'price' ? simulation.priceResult : simulation.sacResult;
  const systemName = displaySystem === 'price' ? 'TABELA PRICE (PARCELAS FIXAS)' : 'TABELA SAC (AMORTIZAÇÃO CONSTANTE)';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(colors.textDark[0], colors.textDark[1], colors.textDark[2]);
  doc.text(`EXTRATO DE EVOLUÇÃO - ${preferredSystem === 'both' ? 'TABELA PRICE (PRESTADORA DE PREPARO)' : systemName}`, marginX, currentY);
  doc.line(marginX, currentY + 1.5, 195, currentY + 1.5);

  currentY += 6;

  // Payment Schedule Headers
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.rect(tableX, currentY, 180, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('Parc. #', tableX + 3, currentY + 4.8);
  doc.text('Amortização', tableX + 30, currentY + 4.8);
  doc.text('Juros do Mês', tableX + 70, currentY + 4.8);
  doc.text('Valor da Parcela', tableX + 110, currentY + 4.8);
  doc.text('Saldo Devedor', tableX + 150, currentY + 4.8);

  currentY += 7;

  // Let's print maximum 10-12 installments as sample, e.g., Months 1 to 10 + Last installment, or all if term <= 12
  const maxToPrint = 10;
  const sampleInstallments = [];
  
  if (result.installments.length <= maxToPrint + 2) {
    sampleInstallments.push(...result.installments);
  } else {
    // Take the first 8
    sampleInstallments.push(...result.installments.slice(0, 8));
    // Mid separator marker
    sampleInstallments.push(null);
    // Add the last installment
    sampleInstallments.push(result.installments[result.installments.length - 1]);
  }

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colors.textDark[0], colors.textDark[1], colors.textDark[2]);

  sampleInstallments.forEach((inst, idx) => {
    if (inst === null) {
      doc.setFillColor(colors.lightBg[0], colors.lightBg[1], colors.lightBg[2]);
      doc.rect(tableX, currentY, 180, 5, 'F');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(colors.textMuted[0], colors.textMuted[1], colors.textMuted[2]);
      doc.text('...', tableX + 8, currentY + 3.8);
      doc.text('... (parcelas intermediárias e decréscimo omitidos para fins de síntese corporativa) ...', tableX + 30, currentY + 3.8);
      currentY += 5;
      return;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(colors.textDark[0], colors.textDark[1], colors.textDark[2]);

    if (idx % 2 === 1) {
      doc.setFillColor(colors.lightBg[0], colors.lightBg[1], colors.lightBg[2]);
      doc.rect(tableX, currentY, 180, 6, 'F');
    }

    doc.text(`${inst.number}º mês`, tableX + 3, currentY + 4.2);
    doc.text(formatCurrency(inst.amortization), tableX + 30, currentY + 4.2);
    doc.text(formatCurrency(inst.interest), tableX + 70, currentY + 4.2);
    doc.text(formatCurrency(inst.payment), tableX + 110, currentY + 4.2);
    doc.text(formatCurrency(inst.balance), tableX + 150, currentY + 4.2);

    doc.line(tableX, currentY + 6, tableX + 180, currentY + 6);
    currentY += 6;
  });

  currentY += 8;

  // --- FOOTER & DIRECTIVE NOTES ---
  doc.setFillColor(colors.lightBg[0], colors.lightBg[1], colors.lightBg[2]);
  doc.rect(tableX, currentY, 180, 25, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
  doc.text('NOTAS E DISPOSIÇÕES COMERCIAIS:', tableX + 4, currentY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
  doc.text('1. Esta simulação não configura uma proposta ou pré-aprovação de crédito de carácter vinculante.', tableX + 4, currentY + 11);
  doc.text('2. As tarifas adicionais de cadastro, tarifas governamentais embutidas (ex: IOF) e seguros não estão inclusos.', tableX + 4, currentY + 15);
  
  if (simulation.notes) {
    const cleanNotes = simulation.notes.length > 90 ? `${simulation.notes.substring(0, 90)}...` : simulation.notes;
    doc.text(`Observações da venda: ${cleanNotes}`, tableX + 4, currentY + 19);
  } else {
    doc.text('3. O prazo da primeira parcela dar-se-á, via de regra, em 30 (trinta) dias após o faturamento.', tableX + 4, currentY + 19);
  }

  // Draw signature line
  currentY += 34;
  doc.line(20, currentY, 80, currentY);
  doc.line(130, currentY, 190, currentY);

  doc.setFontSize(7.5);
  doc.text('Assinatura do Vendedor', 35, currentY + 4);
  doc.text('Assinatura do Cliente', 148, currentY + 4);

  // Download PDF
  const safeClientName = simulation.clientName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  doc.save(`Orcamento_Financiamento_${safeClientName}.pdf`);
}
