(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const pageOrientationStyle = document.createElement('style');
  pageOrientationStyle.id = '_gb_page_orientation';
  pageOrientationStyle.innerHTML = `@media print { @page { size: A4 portrait; margin: 4mm; } }`;
  document.head.insertBefore(pageOrientationStyle, document.head.firstChild);

  const style = document.createElement('style');
  style.innerHTML = `
    html, body, *, *::before, *::after {
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input[type="number"], input[inputmode="decimal"], .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
    @media print {
      html, body {
        width: 100% !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body.printing-modal-active * {
        visibility: hidden !important;
      }
      body.printing-modal-active .gb-active-print-target,
      body.printing-modal-active .gb-active-print-target * {
        visibility: visible !important;
      }
      body.printing-modal-active .gb-active-print-target {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 4mm !important;
        background: #ffffff !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
      }
      div:has(> .official-print-sheet),
      div:has(> [class*="print-sheet"]),
      div:has(> [class*="PrintSheet"]),
      div:has(> div > .official-print-sheet) {
        transform: none !important;
        zoom: 1 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
      }
      .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 auto !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
        page-break-after: always !important;
        break-after: page !important;
      }
      .official-print-sheet:last-of-type, [class*="print-sheet"]:last-of-type, [class*="PrintSheet"]:last-of-type {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `;
  document.head.appendChild(style);
