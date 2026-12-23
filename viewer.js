const source = document.querySelector('#source');
const feedback = document.querySelector('#feedback');
const tex = document.querySelector('#tex');
const preview = document.querySelector('#preview');
let sourceName = 'document.tex';
let pdfUrl;

tex.onchange = async () => {
  const file = tex.files[0];
  if (!file) return;
  try {
    const contents = await file.text();
    if (file !== tex.files[0]) return;
    source.value = contents;
    sourceName = file.name;
    feedback.textContent = 'Opened ' + file.name;
  } catch {
    feedback.textContent = 'Could not read that file.';
  }
};

document.querySelector('#pdf').onchange = event => {
  const file = event.target.files[0];
  if (!file) return;
  if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  pdfUrl = URL.createObjectURL(new Blob([file], {type: 'application/pdf'}));
  preview.src = pdfUrl;
  preview.className = 'paper';
  preview.hidden = false;
  document.querySelector('#hint').hidden = true;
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
  link.download = sourceName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
