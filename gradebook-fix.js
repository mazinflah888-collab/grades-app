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
      body * { visibility: hidden !important; }
      .official-print-sheet, .official-print-sheet *,
      [class*="print-sheet"], [class*="print-sheet"] *,
      [class*="PrintSheet"], [class*="PrintSheet"] * {
        visibility: visible !important;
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
        position: relative !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: auto !important;
        margin: 0 auto !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
        overflow: visible !important;
        page-break-after: always !important;
        break-after: page !important;
      }
      .official-print-sheet table, [class*="print-sheet"] table, [class*="PrintSheet"] table {
        width: 100% !important;
        max-width: 100% !important;
      }
      .official-print-sheet:last-of-type, [class*="print-sheet"]:last-of-type, [class*="PrintSheet"]:last-of-type {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `;
  document.head.appendChild(style);
name: Build Grade Book Final Pro APK

on:
  push:
    branches: [ main ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Prepare & Patch Source Engine
        run: |
          find . -maxdepth 1 ! -name '.' ! -name '..' ! -name '.git' ! -name '*.zip' ! -name '*.keystore' ! -name 'icon.png' ! -name 'capacitor.config.json' ! -name 'MainActivity.java' ! -name 'gradebook-fix.js' ! -name '.github' -exec rm -rf {} +
          unzip -o "*.zip" -d tmp_dir
          SUBDIR=$(find tmp_dir -name "package.json" -printf "%h\n" | head -n 1)
          if [ -n "$SUBDIR" ]; then cp -rf "$SUBDIR"/* .; else cp -rf tmp_dir/* .; fi
          rm -rf tmp_dir .aistudio .data public/assets/aistudio public/sw.js .github/workflows/build-android-apk.yml
          python3 -c '
          import glob, re
          for ext in ["**/*.tsx", "**/*.ts", "**/*.jsx", "**/*.js"]:
              for f in glob.glob(ext, recursive=True):
                  if "node_modules" in f: continue
                  c = open(f, "rb").read().decode("utf-8", errors="ignore")
                  c = re.sub(r"toLocaleString\(\s*[\"\x27]ar[^\"\x27]*[\"\x27]", "toLocaleString(\"en-US\"", c)
                  if f.endswith(".tsx") or f.endswith(".ts"):
                      c = c.replace("isNativePlatform()", "false")
                      c = c.replace("navigator.share", "undefined")
                      if "enterprisePrintEngine" in f:
                          c = re.sub(r"window\.print\(\)", "((window as any).triggerSmartAndroidPrint ? (window as any).triggerSmartAndroidPrint() : window.print())", c)
                      if "OfficialPrintSheet" in f:
                          c = re.sub(r"setExportSuccess\(\s*true\s*\)", "setExportSuccess(false)", c)
                          c = re.sub(r"setPrintSuccess\(\s*true\s*\)", "setPrintSuccess(false)", c)
                          c = re.sub(r"setIsPrinting\(\s*true\s*\)", "setIsPrinting(false)", c)
                          c = re.sub(r"setIsPreparingPrint\(\s*true\s*\)", "setIsPreparingPrint(false)", c)
                  open(f, "w", encoding="utf-8").write(c)
          '

      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'
      - uses: gradle/actions/setup-gradle@v4

      - name: Install Dependencies & Build Web
        run: |
          npm uninstall @capacitor/share @capacitor/filesystem || true
          npm install --legacy-peer-deps
          npm install --legacy-peer-deps react-is @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor/splash-screen@6 @capacitor/status-bar@6 @capacitor/local-notifications@6 @capacitor/haptics@6
          npm install -D --legacy-peer-deps @capacitor/assets
          mkdir -p public
          if [ -f "gradebook-fix.js" ]; then
            cp -f gradebook-fix.js public/gradebook-fix.js
            python3 -c '
          import os, re
          h = open("index.html", "r", encoding="utf-8").read()
          v = os.environ.get("GITHUB_RUN_NUMBER", "1")
          h = re.sub(r"<meta name=\"viewport\"[^>]*>", "", h)
          h = h.replace("<head>", "<head>\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes\">")
          h = h.replace("</" + "body>", f"  <script src=\"./gradebook-fix.js?v={v}\"></" + "script>\n</" + "body>")
          open("index.html", "w", encoding="utf-8").write(h)
          '
          fi
          npx vite build --base=./
