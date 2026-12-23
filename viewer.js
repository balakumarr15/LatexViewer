const source = document.querySelector('#source');
const feedback = document.querySelector('#feedback');
const tex = document.querySelector('#tex');
const preview = document.querySelector('#preview');
const filename = document.querySelector('#filename');

function downloadName(extension) {
  const stem = filename.value.trim().replace(/(?:\.(?:tex|pdf))+$/i, '').trim();
  return (stem || 'document') + extension;
}
let pdfUrl;

tex.onchange = async () => {
  const file = tex.files[0];
  if (!file) return;
  try {
    const contents = await file.text();
    if (file !== tex.files[0]) return;
    source.value = contents;
    filename.value = file.name.replace(/\.tex$/i, '');
    updatePdfName();
    feedback.textContent = 'Opened ' + file.name;
  } catch {
    feedback.textContent = 'Could not read that file.';
  }
};

// A blob worker lets the same page compile from file:// and static hosting.
function compilerWorker() {
  const base = 'https://texlyre.github.io/texlyre-busytex/core/busytex';
  let pipeline;
  self.onmessage = async ({ data: input }) => {
    try {
      if (!pipeline) {
        importScripts(base + '/busytex_biber.js', base + '/busytex_pipeline.js');
        pipeline = new BusytexPipeline(
          base + '/busytex.js', base + '/busytex.wasm', [],
          [base + '/texlive-basic.js'], [], () => {}, () => {}, true,
          BusytexPipeline.ScriptLoaderWorker
        );
        await pipeline.on_initialized_promise;
      }
      self.postMessage({ status: 'Compiling…' });
      const result = await pipeline.compile(
        [{ path: 'main.tex', contents: input }], 'main.tex', false, false,
        false, true, 'info', 'pdftex_bibtex8', [], 'https://texlive2026.texlyre.org', false
      );
      if (!result.pdf?.length || result.logs?.some(run => run.exit_code !== 0)) {
        const log = result.logs?.map(run => run.log || run.stderr).join('\n') || result.log;
        throw new Error(String(log || 'LaTeX produced no PDF.').slice(-5000));
      }
      self.postMessage({ pdf: result.pdf });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  };
}

const compile = document.querySelector('#compile');
const downloadPdf = document.querySelector('#download-pdf');
function updatePdfName() {
  downloadPdf.download = downloadName('.pdf');
}
filename.addEventListener('input', updatePdfName);

const errors = document.querySelector('#errors');
let worker;

compile.onclick = () => {
  if (!source.value.trim()) {
    feedback.textContent = 'Paste LaTeX first.';
    return;
  }
  const input = source.value;
  downloadPdf.hidden = true;
  compile.disabled = true;
  errors.textContent = '';
  preview.hidden = true;
  preview.className = '';
  document.querySelector('#hint').hidden = true;
  feedback.textContent = worker ? 'Compiling…' : 'Loading the LaTeX compiler…';
  const timeout = setTimeout(() => fail('Compilation timed out. Check your connection and try again.'), 180000);
  function fail(message) {
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
    errors.textContent = message;
    feedback.textContent = 'Could not compile.';
    compile.disabled = false;
  }
  try {
    if (!worker) {
      const script = new Blob(['(' + compilerWorker.toString() + ')()'], { type: 'text/javascript' });
      const url = URL.createObjectURL(script);
      worker = new Worker(url);
      URL.revokeObjectURL(url);
    }
    worker.onerror = event => fail(event.message || 'Could not load the LaTeX compiler.');
    worker.onmessage = ({ data }) => {
      if (data.error) return fail(data.error);
      if (data.status) {
        feedback.textContent = data.status;
        return;
      }
      clearTimeout(timeout);
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      pdfUrl = URL.createObjectURL(new Blob([data.pdf], { type: 'application/pdf' }));
      preview.src = pdfUrl;
      downloadPdf.href = pdfUrl;
      updatePdfName();
      downloadPdf.hidden = false;
      preview.className = 'paper';
      preview.hidden = false;
      compile.disabled = false;
      feedback.textContent = source.value === input ? 'PDF ready.' : 'Source changed. Compile again to update.';
    };
    worker.postMessage(input);
  } catch (error) {
    fail(error.message);
  }
};

document.querySelector('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(source.value);
    feedback.textContent = 'Copied LaTeX source.';
  } catch {
    source.focus();
    source.select();
    feedback.textContent = 'Source selected. Use your copy shortcut.';
  }
};

document.querySelector('#download').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([source.value], {type: 'text/plain'}));
  link.download = downloadName('.tex');
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
