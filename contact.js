// Contact page: the Google Form loads only after the visitor accepts in the popup.
// The form address is in the page: <div id="form-slot" data-form-url="...">
const openButton = document.getElementById('open-form');
const dialog = document.getElementById('consent');
const acceptButton = document.getElementById('accept');
const cancelButton = document.getElementById('cancel');
const slot = document.getElementById('form-slot');

openButton.addEventListener('click', () => dialog.showModal());
cancelButton.addEventListener('click', () => dialog.close());

acceptButton.addEventListener('click', () => {
  const iframe = document.createElement('iframe');
  iframe.src = slot.dataset.formUrl;
  iframe.title = slot.dataset.formTitle;
  iframe.className = 'contact-form';
  slot.appendChild(iframe);
  openButton.hidden = true;
  dialog.close();
  iframe.focus();
});
