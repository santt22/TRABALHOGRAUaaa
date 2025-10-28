// scripts.js - lógica do Help Desk (armazenamento local, renderização, ações)
(function () {
  const STORAGE_KEY = 'helpdesk_reports_v1';

  let reports = [];

  // elementos
  const form = document.getElementById('report-form');
  const nameInput = document.getElementById('reporter-name');
  const contactInput = document.getElementById('reporter-contact');
  const subjectInput = document.getElementById('report-subject');
  const descInput = document.getElementById('report-description');
  const reportsList = document.getElementById('reports-list');
  const completedList = document.getElementById('completed-list');
  const template = document.getElementById('report-item-template');
  const clearAllBtn = document.getElementById('clear-all');

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      reports = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Falha ao carregar armazenamento', e);
      reports = [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  }

  function createReport({ reporter, contact, subject, description }) {
    return {
      id: Date.now().toString(),
      reporter: reporter || 'Anônimo',
      contact: contact || '',
      subject: subject || '(sem assunto)',
      description: description || '',
      status: 'open',
      createdAt: new Date().toISOString(),
      doneAt: null,
    };
  }

  function render() {
    // limpar
    reportsList.innerHTML = '';
    completedList.innerHTML = '';

    const open = reports.filter(r => r.status === 'open');
    const done = reports.filter(r => r.status === 'done');

    open.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    done.sort((a,b)=>b.doneAt ? b.doneAt.localeCompare(a.doneAt) : 0);

    open.forEach(r => appendReportToList(r, reportsList));
    done.forEach(r => appendReportToList(r, completedList, true));
  }

  function appendReportToList(report, listEl, isCompleted = false) {
    const item = template.content.firstElementChild.cloneNode(true);
    item.dataset.id = report.id;
    item.querySelector('.report-subject').textContent = report.subject;
    const meta = item.querySelector('.report-meta');
    const when = new Date(report.createdAt).toLocaleString();
    meta.textContent = `${report.reporter} • ${report.contact || '—'} • ${when}`;

    if (isCompleted) {
      item.classList.add('done');
      const btnComplete = item.querySelector('.complete');
      btnComplete.textContent = 'Reabrir';
    }

    // actions
    item.querySelector('.details').addEventListener('click', () => showDetails(report));
    item.querySelector('.complete').addEventListener('click', () => toggleComplete(report.id));
    item.querySelector('.delete').addEventListener('click', () => deleteReport(report.id));

    listEl.appendChild(item);
  }

  function showDetails(report) {
    const doneText = report.status === 'done' ? '\nConcluído em: ' + (report.doneAt ? new Date(report.doneAt).toLocaleString() : '') : '';
    alert(`Assunto: ${report.subject}\nPor: ${report.reporter} (${report.contact})\n\nDescrição:\n${report.description}${doneText}`);
  }

  function promptAdmin() {
    const pwd = prompt('Senha admin:');
    return pwd === 'admin';
  }

  function toggleComplete(id) {
    const idx = reports.findIndex(r => r.id === id);
    if (idx === -1) return;
    const report = reports[idx];
    if (report.status === 'open') {
      // pedir senha admin
      if (!promptAdmin()) { alert('Senha incorreta'); return; }
      report.status = 'done';
      report.doneAt = new Date().toISOString();
    } else {
      // reabrir sem senha
      report.status = 'open';
      report.doneAt = null;
    }
    save();
    render();
  }

  function deleteReport(id) {
    if (!promptAdmin()) { alert('Senha incorreta'); return; }
    reports = reports.filter(r => r.id !== id);
    save();
    render();
  }

  // limpar todos (admin)
  clearAllBtn.addEventListener('click', (e) => {
    if (!promptAdmin()) { alert('Senha incorreta'); return; }
    if (!confirm('Deseja realmente apagar todos os relatórios?')) return;
    reports = [];
    save();
    render();
  });

  // submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = createReport({
      reporter: nameInput.value.trim(),
      contact: contactInput.value.trim(),
      subject: subjectInput.value.trim(),
      description: descInput.value.trim()
    });
    reports.push(r);
    save();
    form.reset();
    render();
  });

  // init
  load();
  render();

})();
