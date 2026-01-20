
import ExcelJS from 'exceljs';
import { StatData, Student, ClassInfo } from '../types';
import { SUBJECTS, COMPETENCIES, QUALITIES, aggregateData } from './dataService';

// --- Shared Helper: Set Standard Column Widths for 7-Column Layout ---
const setStandardColumnWidths = (worksheet: ExcelJS.Worksheet) => {
    // 3 Tables * (1 Name + 3 Ratings * 2 Cols) + 2 Gaps = 23 Cols
    // Pattern: [Name:12] [SL:8] [%:7] [SL:8] [%:7] [SL:8] [%:7] | Gap:2
    
    const TABLES = 3;
    const TABLE_COLS = 7;
    const GAP = 1;

    for (let t = 0; t < TABLES; t++) {
        const start = t * (TABLE_COLS + GAP) + 1;
        
        // Col 1: Name (Lớp)
        worksheet.getColumn(start).width = 12;
        
        // Columns for Ratings (3 pairs of Count/%)
        for (let i = 0; i < 3; i++) {
            const colBase = start + 1 + (i * 2);
            worksheet.getColumn(colBase).width = 8; // Count
            worksheet.getColumn(colBase + 1).width = 7; // Percent
        }
        
        // Gap
        if (t < TABLES - 1) {
            worksheet.getColumn(start + 7).width = 2;
        }
    }
};

// --- Shared Helper: Draw a Section Grid (Subjects, Competencies, or Qualities) ---
// Returns the next available row index
const drawSectionGrid = (
  worksheet: ExcelJS.Worksheet, 
  startRow: number, 
  title: string, 
  data: StatData[], 
  type: 'SUBJECT' | 'COMPETENCE' | 'QUALITY'
): number => {
    // Layout Constants
    const TABLES_PER_ROW = 3;
    const COL_WIDTH = 7; // Name + 3 * (Count + %)
    const GAP_WIDTH = 1; // Empty column between tables

    // Headers configuration
    let ratingLabels = ['HTT', 'HT', 'CHT'];
    let dataKeys = ['HTT', 'HT', 'CHT'];
    if (type !== 'SUBJECT') {
        ratingLabels = ['T', 'Đ', 'C'];
        dataKeys = ['T', 'D', 'C'];
    }

    // 1. Section Header (e.g. "MÔN HỌC ĐÁNH GIÁ")
    // Span across all 3 tables (approx 23 cols)
    worksheet.mergeCells(startRow, 1, startRow, 23);
    const titleCell = worksheet.getCell(startRow, 1);
    titleCell.value = title.toUpperCase();
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    titleCell.font = { name: 'Times New Roman', size: 16, bold: true };

    let currentRow = startRow + 2; // Leave 1 empty row after title
    let maxRowInCurrentBatch = currentRow;

    data.forEach((item, index) => {
        // Grid Logic
        const batchRowIndex = Math.floor(index / TABLES_PER_ROW);
        const batchColIndex = index % TABLES_PER_ROW;

        // Wrap to next row of tables
        if (batchColIndex === 0 && index !== 0) {
            currentRow = maxRowInCurrentBatch + 2; // Spacing between table rows
        }

        const startCol = 1 + batchColIndex * (COL_WIDTH + GAP_WIDTH);

        // --- Draw Single Mini-Table ---

        // 1. Table Subject/Criterion Name (Merged 7 cols)
        worksheet.mergeCells(currentRow, startCol, currentRow, startCol + 6);
        const headerCell = worksheet.getCell(currentRow, startCol);
        headerCell.value = item.name;
        headerCell.font = { color: { argb: 'FFFF0000' }, bold: true, size: 12, name: 'Times New Roman' };
        headerCell.alignment = { horizontal: 'center', vertical: 'middle' };
        applyAllBorders(headerCell);
        // Apply borders to all cells in the merge range
        for(let i=0; i<7; i++) applyAllBorders(worksheet.getCell(currentRow, startCol + i));

        // 2. Headers Row 1 (Lớp | HTT | HT | CHT)
        const hRow1 = currentRow + 1;
        const hRow2 = currentRow + 2;

        // "Lớp" Header (Merged Vertically)
        worksheet.mergeCells(hRow1, startCol, hRow2, startCol);
        const clsCell = worksheet.getCell(hRow1, startCol);
        clsCell.value = "Lớp";
        clsCell.font = { bold: true, name: 'Times New Roman' };
        clsCell.alignment = { horizontal: 'center', vertical: 'middle' };
        applyAllBorders(clsCell);
        applyAllBorders(worksheet.getCell(hRow2, startCol));

        // Rating Headers
        ratingLabels.forEach((label, idx) => {
            const colBase = startCol + 1 + (idx * 2);
            
            // Merge Horizontal for Rating Label
            worksheet.mergeCells(hRow1, colBase, hRow1, colBase + 1);
            const rCell = worksheet.getCell(hRow1, colBase);
            rCell.value = label;
            rCell.font = { bold: true, name: 'Times New Roman' };
            rCell.alignment = { horizontal: 'center', vertical: 'middle' };
            applyAllBorders(rCell);
            applyAllBorders(worksheet.getCell(hRow1, colBase + 1));

            // Sub headers (SL, %)
            const slCell = worksheet.getCell(hRow2, colBase);
            slCell.value = "SL";
            slCell.font = { bold: true, name: 'Times New Roman' };
            slCell.alignment = { horizontal: 'center', vertical: 'middle' };
            applyAllBorders(slCell);

            const pctCell = worksheet.getCell(hRow2, colBase + 1);
            pctCell.value = "%";
            pctCell.font = { bold: true, name: 'Times New Roman' };
            pctCell.alignment = { horizontal: 'center', vertical: 'middle' };
            applyAllBorders(pctCell);
        });

        // 3. Data Rows
        let dataRowCursor = hRow2 + 1;
        const children = item.children || [];
        
        children.forEach(child => {
            // Lớp Name
            const nameCell = worksheet.getCell(dataRowCursor, startCol);
            nameCell.value = child.name.replace('Lớp ', '');
            nameCell.font = { name: 'Times New Roman' };
            nameCell.alignment = { horizontal: 'center', vertical: 'middle' };
            applyAllBorders(nameCell);

            const total = child.total || 0;

            dataKeys.forEach((key, kIdx) => {
                const colBase = startCol + 1 + (kIdx * 2);
                const countVal = (child as any)[key] || 0;

                // Count
                const cCell = worksheet.getCell(dataRowCursor, colBase);
                cCell.value = countVal;
                cCell.font = { name: 'Times New Roman' };
                cCell.alignment = { horizontal: 'center', vertical: 'middle' };
                applyAllBorders(cCell);

                // Percent
                const pCell = worksheet.getCell(dataRowCursor, colBase + 1);
                pCell.value = total > 0 ? countVal / total : 0;
                pCell.numFmt = '0.0%';
                pCell.font = { name: 'Times New Roman' };
                pCell.alignment = { horizontal: 'center', vertical: 'middle' };
                applyAllBorders(pCell);
            });
            dataRowCursor++;
        });

        // 4. Footer Row (Total)
        const footerRow = dataRowCursor;
        const totalLabelCell = worksheet.getCell(footerRow, startCol);
        totalLabelCell.value = "Tổng";
        totalLabelCell.font = { bold: true, name: 'Times New Roman' };
        totalLabelCell.alignment = { horizontal: 'center', vertical: 'middle' };
        applyAllBorders(totalLabelCell);

        const grandTotal = item.total || 0;

        dataKeys.forEach((key, kIdx) => {
            const colBase = startCol + 1 + (kIdx * 2);
            const countVal = (item as any)[key] || 0;

            // Count
            const cCell = worksheet.getCell(footerRow, colBase);
            cCell.value = countVal;
            cCell.font = { bold: true, name: 'Times New Roman' };
            cCell.alignment = { horizontal: 'center', vertical: 'middle' };
            applyAllBorders(cCell);

            // Percent
            const pCell = worksheet.getCell(footerRow, colBase + 1);
            pCell.value = grandTotal > 0 ? countVal / grandTotal : 0;
            pCell.numFmt = '0.0%';
            pCell.font = { bold: true, name: 'Times New Roman' };
            pCell.alignment = { horizontal: 'center', vertical: 'middle' };
            applyAllBorders(pCell);
        });

        if (footerRow > maxRowInCurrentBatch) {
            maxRowInCurrentBatch = footerRow;
        }
    });

    return maxRowInCurrentBatch + 4; // Return next available row + spacing
};

// --- NEW HELPER: Draw Consolidated List (Rows = Subjects) for Single Class ---
const drawSingleClassList = (
    worksheet: ExcelJS.Worksheet,
    startRow: number,
    data: StatData[],
    type: 'SUBJECT' | 'COMPETENCE' | 'QUALITY'
): number => {
    // 1. Determine Labels and Data Keys based on Type
    let ratingLabels = ['Hoàn thành tốt', 'Hoàn thành', 'Chưa hoàn thành'];
    let dataKeys = ['HTT', 'HT', 'CHT'];
    if (type !== 'SUBJECT') {
        ratingLabels = ['Tốt', 'Đạt', 'Cần cố gắng'];
        dataKeys = ['T', 'D', 'C'];
    }

    const HEADER_ROW_1 = startRow;
    const HEADER_ROW_2 = startRow + 1;

    // 2. Draw Headers
    // Col A: STT
    worksheet.mergeCells(HEADER_ROW_1, 1, HEADER_ROW_2, 1);
    const sttCell = worksheet.getCell(HEADER_ROW_1, 1);
    sttCell.value = 'STT';
    styleHeaderCell(sttCell);
    styleHeaderCell(worksheet.getCell(HEADER_ROW_2, 1)); // Border for merged

    // Col B: Nội dung (Môn học / Năng lực / Phẩm chất)
    worksheet.mergeCells(HEADER_ROW_1, 2, HEADER_ROW_2, 2);
    const nameCell = worksheet.getCell(HEADER_ROW_1, 2);
    nameCell.value = type === 'SUBJECT' ? 'Môn học' : (type === 'COMPETENCE' ? 'Năng lực' : 'Phẩm chất');
    styleHeaderCell(nameCell);
    styleHeaderCell(worksheet.getCell(HEADER_ROW_2, 2));

    // Col C-D: Best (HTT/Tốt) - Green
    worksheet.mergeCells(HEADER_ROW_1, 3, HEADER_ROW_1, 4);
    const bestHeader = worksheet.getCell(HEADER_ROW_1, 3);
    bestHeader.value = ratingLabels[0];
    styleHeaderCell(bestHeader, 'FF008000'); // Green
    styleHeaderCell(worksheet.getCell(HEADER_ROW_1, 4));

    // Col E-F: Good (HT/Đạt) - Blue
    worksheet.mergeCells(HEADER_ROW_1, 5, HEADER_ROW_1, 6);
    const goodHeader = worksheet.getCell(HEADER_ROW_1, 5);
    goodHeader.value = ratingLabels[1];
    styleHeaderCell(goodHeader, 'FF0000FF'); // Blue
    styleHeaderCell(worksheet.getCell(HEADER_ROW_1, 6));

    // Col G-H: Bad (CHT/Cần cố gắng) - Red
    worksheet.mergeCells(HEADER_ROW_1, 7, HEADER_ROW_1, 8);
    const badHeader = worksheet.getCell(HEADER_ROW_1, 7);
    badHeader.value = ratingLabels[2];
    styleHeaderCell(badHeader, 'FFFF0000'); // Red
    styleHeaderCell(worksheet.getCell(HEADER_ROW_1, 8));

    // Sub-headers (SL / %)
    [3, 5, 7].forEach(col => {
        const slCell = worksheet.getCell(HEADER_ROW_2, col);
        slCell.value = 'SL';
        styleHeaderCell(slCell);

        const pctCell = worksheet.getCell(HEADER_ROW_2, col + 1);
        pctCell.value = '%';
        styleHeaderCell(pctCell);
    });

    // 3. Draw Data Rows
    let currentRow = HEADER_ROW_2 + 1;
    data.forEach((item, index) => {
        // STT
        const cellStt = worksheet.getCell(currentRow, 1);
        cellStt.value = index + 1;
        styleDataCell(cellStt, true);

        // Name
        const cellName = worksheet.getCell(currentRow, 2);
        cellName.value = item.name;
        styleDataCell(cellName, false, 'left');

        const total = item.total || 0;

        // Data Columns
        dataKeys.forEach((key, kIdx) => {
            const colBase = 3 + (kIdx * 2);
            const countVal = (item as any)[key] || 0;

            // Count
            const cCell = worksheet.getCell(currentRow, colBase);
            cCell.value = countVal;
            styleDataCell(cCell, true);

            // Percent
            const pCell = worksheet.getCell(currentRow, colBase + 1);
            pCell.value = total > 0 ? countVal / total : 0;
            pCell.numFmt = '0.0%';
            styleDataCell(pCell, true);
        });

        currentRow++;
    });

    return currentRow + 2; // Return next start row with spacing
};

// Style Helpers for List View
const styleHeaderCell = (cell: ExcelJS.Cell, fontColorARGB?: string) => {
    cell.font = { name: 'Times New Roman', bold: true, color: fontColorARGB ? { argb: fontColorARGB } : undefined };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    applyAllBorders(cell);
};

const styleDataCell = (cell: ExcelJS.Cell, center: boolean = false, horizontal: 'left' | 'center' | 'right' = 'center') => {
    cell.font = { name: 'Times New Roman' };
    cell.alignment = { horizontal: center ? 'center' : horizontal, vertical: 'middle' };
    applyAllBorders(cell);
};

// --- Single Category Export (Legacy / Default) ---
export const generateExcelReport = async (
  allData: StatData[],
  scopeName?: string // Optional: If provided, switches to List View. Can be "Lớp 3A1" or "Khối 3"
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Báo cáo tổng hợp');

  // Split Data
  const subjectData = allData.filter(s => SUBJECTS.includes(s.name));
  const compData = allData.filter(s => COMPETENCIES.includes(s.name));
  const qualData = allData.filter(s => QUALITIES.includes(s.name));

  if (scopeName) {
    // === LAYOUT 2: LIST VIEW (For Single Class OR Grade Overview) ===
    
    // Set Column Widths (8 Cols)
    worksheet.getColumn(1).width = 5;  // STT
    worksheet.getColumn(2).width = 25; // Subject Name
    [3, 4, 5, 6, 7, 8].forEach(c => worksheet.getColumn(c).width = 10);

    // Main Header
    worksheet.mergeCells('A1:H1');
    const h1 = worksheet.getCell('A1');
    
    // Dynamic Header Title
    let titleText = `BÁO CÁO TỔNG HỢP ĐÁNH GIÁ LỚP ${scopeName.replace('Lớp ', '')}`;
    if (scopeName.toLowerCase().startsWith('khối')) {
        titleText = `BÁO CÁO TỔNG HỢP CHẤT LƯỢNG GIÁO DỤC ${scopeName}`;
    }
    
    h1.value = titleText.toUpperCase();
    h1.font = { name: 'Times New Roman', size: 16, bold: true };
    h1.alignment = { horizontal: 'center', vertical: 'middle' };

    worksheet.mergeCells('A2:H2');
    const h2 = worksheet.getCell('A2');
    h2.value = "Năm học: 2024-2025";
    h2.font = { name: 'Times New Roman', size: 12, italic: true };
    h2.alignment = { horizontal: 'center', vertical: 'middle' };

    let currentRow = 4;

    if (subjectData.length > 0) {
        currentRow = drawSingleClassList(worksheet, currentRow, subjectData, 'SUBJECT');
    }
    if (compData.length > 0) {
        currentRow = drawSingleClassList(worksheet, currentRow, compData, 'COMPETENCE');
    }
    if (qualData.length > 0) {
        currentRow = drawSingleClassList(worksheet, currentRow, qualData, 'QUALITY');
    }

  } else {
    // === LAYOUT 1: GRID VIEW (DEFAULT/MULTI-CLASS) ===
    setStandardColumnWidths(worksheet);
    let currentRow = 1;

    // 1. Subjects Sheet
    if (subjectData.length > 0) {
        currentRow = drawSectionGrid(worksheet, currentRow, 'MÔN HỌC ĐÁNH GIÁ', subjectData, 'SUBJECT');
    }

    // 2. Competencies Sheet
    if (compData.length > 0) {
        currentRow = drawSectionGrid(worksheet, currentRow, 'NĂNG LỰC CỐT LÕI', compData, 'COMPETENCE');
    }

    // 3. Qualities Sheet
    if (qualData.length > 0) {
        currentRow = drawSectionGrid(worksheet, currentRow, 'PHẨM CHẤT CHỦ YẾU', qualData, 'QUALITY');
    }
  }

  downloadWorkbook(workbook, `Bao_cao_${scopeName ? scopeName.replace(/\s/g, '_') : 'Chi_tiet'}.xlsx`);
};

// --- Whole School Export (New Feature) ---
export const generateWholeSchoolExcelReport = async (
    allStudents: Student[],
    allClasses: ClassInfo[]
) => {
    const workbook = new ExcelJS.Workbook();
    const GRADES = ['1', '2', '3', '4', '5'];

    GRADES.forEach(grade => {
        // 1. Prepare Data for this Grade
        // Find classes in this grade to filter students correctly
        const gradeClassIds = allClasses
            .filter(c => c.grade === grade)
            .map(c => c.id);
        
        const studentsInGrade = allStudents.filter(s => gradeClassIds.includes(s.classId));
        
        // Create Sheet
        const worksheet = workbook.addWorksheet(`Khối ${grade}`);
        setStandardColumnWidths(worksheet);

        if (studentsInGrade.length === 0) {
            worksheet.getCell('A1').value = "Không có dữ liệu cho khối này";
            return;
        }

        // Aggregate Data for the entire grade
        const allData = aggregateData(studentsInGrade, 'ALL');

        // Split Data Categories
        const subjectData = allData.filter(s => SUBJECTS.includes(s.name));
        const compData = allData.filter(s => COMPETENCIES.includes(s.name));
        const qualData = allData.filter(s => QUALITIES.includes(s.name));

        // 2. Draw Sections Vertically
        let currentRow = 1;

        // SECTION 1: SUBJECTS
        if (subjectData.length > 0) {
            currentRow = drawSectionGrid(worksheet, currentRow, 'MÔN HỌC ĐÁNH GIÁ', subjectData, 'SUBJECT');
        }

        // SECTION 2: COMPETENCIES
        if (compData.length > 0) {
            currentRow = drawSectionGrid(worksheet, currentRow, 'NĂNG LỰC CỐT LÕI', compData, 'COMPETENCE');
        }

        // SECTION 3: QUALITIES
        if (qualData.length > 0) {
            currentRow = drawSectionGrid(worksheet, currentRow, 'PHẨM CHẤT CHỦ YẾU', qualData, 'QUALITY');
        }
    });

    downloadWorkbook(workbook, 'Bao_cao_Toan_truong.xlsx');
};

// Helper utils
const downloadWorkbook = async (workbook: ExcelJS.Workbook, filename: string) => {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.URL.revokeObjectURL(url);
}

const applyAllBorders = (cell: ExcelJS.Cell) => {
    cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
    };
};
