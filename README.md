# LaTeX Viewer

Open `index.html` in a modern browser. Paste a complete pdfLaTeX document or select a local `.tex` file, then click **Compile & Preview**. Edit and compile again to refresh the PDF. Compiler errors appear below the button. Use **Download LaTeX** to save edits before reloading.

Compilation runs in a browser worker using [TeXlyre BusyTeX](https://github.com/TeXlyre/texlyre-busytex). The first compilation needs an internet connection to download the WebAssembly engine and TeX Live data. Additional TeX packages are requested on demand. The editor accepts a single source file; projects requiring separate local images, bibliography databases, or included files need those assets compiled elsewhere.

## Hosting

Serve this repository as a static site. For GitHub Pages select **Settings → Pages → Deploy from a branch → main → / (root)**. No build step is required.
