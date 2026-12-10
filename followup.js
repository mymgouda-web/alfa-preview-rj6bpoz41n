const sheet = document.querySelector('[data-followup]');
if (sheet) {
  const notes = Array.from(sheet.querySelectorAll('[data-note]'));
  const copyForPrint = () => {
    for (const note of notes) sheet.querySelector('[data-print-note="' + note.id.slice(5) + '"]').textContent = note.value;
  };
  sheet.querySelector('[data-save-notes]').addEventListener('click', () => {
    const text = [document.querySelector('main h1').textContent, ...notes.map(note =>
      document.querySelector('label[for="' + note.id + '"]').textContent + '\n' + note.value)].join('\n\n');
    const objectUrl = URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
    const download = document.createElement('a');
    download.href = objectUrl;
    download.download = document.documentElement.lang === 'ar' ? 'ملاحظات-اللقاء.txt' : 'meeting-notes.txt';
    sheet.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl),1000);
    const status = sheet.querySelector('[data-note-status]');
    status.textContent = status.dataset.message;
  });
  sheet.querySelector('[data-print-notes]').addEventListener('click', () => {
    copyForPrint();
    window.print();
  });
  window.addEventListener('beforeprint',copyForPrint);
  sheet.dataset.enhanced = 'true';
  sheet.querySelector('.pc-note-actions').hidden = false;
}
