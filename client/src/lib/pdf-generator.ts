import { jsPDF } from "jspdf";
import { DamageRecord } from "@shared/schema";
import { getFullName } from "./auth";

export const generatePDF = async (records: DamageRecord[], settings: any) => {
  const doc = new jsPDF();
  
  // Header section with professional design
  const pageWidth = doc.internal.pageSize.width;
  const margin = 15;
  
  // Basic setup
  const title = settings?.title || "HASAR TAKIP SISTEMI";
  const today = new Date();
  const reportDate = `Rapor Tarihi: ${today.toLocaleDateString('tr-TR')}`;
  const reportTime = `Rapor Saati: ${today.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
  const reportAuthor = `Mertur Yetkilisi: ${getFullName()}`;
  
  // Table setup
  const startY = 60;
  const tableHeaders = ["Tarih", "Sasi Numarasi", "Model", "Hasar Tanimi"];
  const colWidths = [35, 45, 35, 75];
  const totalTableWidth = colWidths.reduce((sum, width) => sum + width, 0);
  const tableStartX = (pageWidth - totalTableWidth) / 2;
  
  // Pagination setup
  const recordsPerPage = 10;
  const totalPages = Math.ceil(records.length / recordsPerPage);
  let currentPage = 1;
  
  // Function to add page header
  const addPageHeader = (pageNum: number) => {
    // Top border
    doc.setDrawColor(41, 128, 185);
    doc.setLineWidth(3);
    doc.line(margin, 15, pageWidth - margin, 15);
    
    // Title section
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(41, 128, 185);
    const cleanTitle = title.replace(/İ/g, 'I').replace(/ı/g, 'i').replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
                           .replace(/Ü/g, 'U').replace(/ü/g, 'u').replace(/Ş/g, 'S').replace(/ş/g, 's')
                           .replace(/Ö/g, 'O').replace(/ö/g, 'o').replace(/Ç/g, 'C').replace(/ç/g, 'c');
    doc.text(cleanTitle, pageWidth / 2, 30, { align: "center" });
    
    // Subtitle
    doc.setFontSize(16);
    doc.setTextColor(52, 73, 94);
    doc.text("HASAR TUTANAGI", pageWidth / 2, 42, { align: "center" });
    
    // Date and page info
    doc.setFontSize(10);
    doc.setTextColor(127, 140, 141);
    doc.setFont("helvetica", "normal");
    doc.text(reportDate, pageWidth - margin, 25, { align: "right" });
    doc.text(reportTime, pageWidth - margin, 32, { align: "right" });
    doc.text(reportAuthor, pageWidth - margin, 39, { align: "right" });
    doc.text(`Sayfa: ${pageNum} / ${totalPages}`, pageWidth - margin, 46, { align: "right" });
    
    // Separator line
    doc.setDrawColor(189, 195, 199);
    doc.setLineWidth(0.5);
    doc.line(margin, 50, pageWidth - margin, 50);
    
    // Table header
    doc.setFillColor(52, 73, 94);
    doc.rect(tableStartX, startY, totalTableWidth, 12, 'F');
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    
    let headerX = tableStartX + 2;
    tableHeaders.forEach((header, index) => {
      doc.text(header, headerX, startY + 8);
      headerX += colWidths[index];
    });
  };
  
  // Table data
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(44, 62, 80);
  
  // Process records with pagination
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    if (pageNum > 1) {
      doc.addPage();
    }
    
    addPageHeader(pageNum);
    
    const startIndex = (pageNum - 1) * recordsPerPage;
    const endIndex = Math.min(startIndex + recordsPerPage, records.length);
    const pageRecords = records.slice(startIndex, endIndex);
    
    let currentY = startY + 15;
    let rowIndex = 0;
    
    pageRecords.forEach((record) => {
      // Alternate row colors
      if (rowIndex % 2 === 0) {
        doc.setFillColor(248, 249, 250);
        doc.rect(tableStartX, currentY - 5, totalTableWidth, 12, 'F');
      }
      
      let currentX = tableStartX + 2;
      const rowData = [
        new Date(record.date).toLocaleDateString('tr-TR'),
        record.chassisNumber,
        record.model,
        record.description
      ];
      
      let maxLines = 1;
      
      rowData.forEach((data, colIndex) => {
        // Clean Turkish characters for better display
        const cleanData = data.replace(/İ/g, 'I').replace(/ı/g, 'i').replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
                             .replace(/Ü/g, 'U').replace(/ü/g, 'u').replace(/Ş/g, 'S').replace(/ş/g, 's')
                             .replace(/Ö/g, 'O').replace(/ö/g, 'o').replace(/Ç/g, 'C').replace(/ç/g, 'c');
        
        if (colIndex === 3) { // Description column - handle text wrapping
          const lines = doc.splitTextToSize(cleanData, colWidths[colIndex] - 4);
          doc.text(lines, currentX, currentY);
          maxLines = Math.max(maxLines, lines.length);
        } else {
          doc.text(cleanData, currentX, currentY);
        }
        currentX += colWidths[colIndex];
      });
      
      currentY += Math.max(12, maxLines * 4);
      rowIndex++;
    });
    
    // Add footer to every page
    currentY += 20;
    doc.setFontSize(10);
    doc.setTextColor(127, 140, 141);
    doc.text("ARAÇ İÇİ EKSİKLİKLERDEN OMSAN SORUMLU DEĞİLDİR.", pageWidth / 2, currentY, { align: "center" });
    
    // Add signature sections
    currentY += 30;
    const signatureWidth = 60;
    const signatureHeight = 40;
    const signatureMargin = 30;
    
    // Left signature box
    doc.setDrawColor(189, 195, 199);
    doc.setLineWidth(0.5);
    doc.rect(margin + signatureMargin, currentY, signatureWidth, signatureHeight);
    
    // Right signature box
    doc.rect(pageWidth - margin - signatureMargin - signatureWidth, currentY, signatureWidth, signatureHeight);
    
    // Signature titles
    doc.setFontSize(8);
    doc.setTextColor(52, 73, 94);
    doc.text("YETKİLİ İMZA", margin + signatureMargin + signatureWidth / 2, currentY + signatureHeight + 8, { align: "center" });
    doc.text("YETKİLİ İMZA", pageWidth - margin - signatureMargin - signatureWidth / 2, currentY + signatureHeight + 8, { align: "center" });
    
    // Official names
    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    const merturName = (settings?.merturOfficial || 'MERTUR YETKİLİSİ').replace(/İ/g, 'I').replace(/ı/g, 'i').replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
                      .replace(/Ü/g, 'U').replace(/ü/g, 'u').replace(/Ş/g, 'S').replace(/ş/g, 's')
                      .replace(/Ö/g, 'O').replace(/ö/g, 'o').replace(/Ç/g, 'C').replace(/ç/g, 'c');
    const omsanName = (settings?.omsanOfficial || 'OMSAN YETKİLİSİ').replace(/İ/g, 'I').replace(/ı/g, 'i').replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
                      .replace(/Ü/g, 'U').replace(/ü/g, 'u').replace(/Ş/g, 'S').replace(/ş/g, 's')
                      .replace(/Ö/g, 'O').replace(/ö/g, 'o').replace(/Ç/g, 'C').replace(/ç/g, 'c');
    doc.text(merturName, margin + signatureMargin + signatureWidth / 2, currentY + signatureHeight + 16, { align: "center" });
    doc.text(omsanName, pageWidth - margin - signatureMargin - signatureWidth / 2, currentY + signatureHeight + 16, { align: "center" });
  }
  
  // Simple footer - just add some space
  currentY += 20;
  
  // Bottom border
  doc.setDrawColor(41, 128, 185);
  doc.setLineWidth(2);
  doc.line(margin, doc.internal.pageSize.height - 15, pageWidth - margin, doc.internal.pageSize.height - 15);
  
  // Save the PDF
  const currentDate = new Date();
  const dateStr = currentDate.toLocaleDateString('tr-TR').replace(/\./g, '-');
  doc.save(`${dateStr}-HASAR-TUTANAGI.pdf`);
};