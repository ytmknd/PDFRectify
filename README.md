# PDFRectify

PDFRectify is a browser-only tool for correcting perspective distortion in scanned PDFs or images.
Files are not uploaded to a server. PDF rendering, corner adjustment, perspective correction, and PDF export all run in the user's browser.

## Use Online

Open PDFRectify from GitHub Pages:

https://ytmknd.github.io/PDFRectify

## Features

- Load PDF files and common image files from the file picker or drag and drop.
- Drag four corner handles to match the document corners.
- Preview the perspective-corrected page.
- Apply the current corner positions to all PDF pages.
- Export the corrected result as a new PDF.
- Automatically shows Japanese UI text when the browser language is Japanese, and English UI text otherwise.

## Run Locally

Open `index.html` in a browser.

```text
D:\PDFRectify\index.html
```

The app loads PDF.js and pdf-lib in the browser from jsDelivr. The selected documents remain local to the browser and are not sent to any server.

## License

MIT
