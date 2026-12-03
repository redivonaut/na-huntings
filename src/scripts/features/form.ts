/* Join/contact form handling and delivery status. */
import { fetchJoinStatus, submitJoinForm } from '../../lib/api';

export function initForm(): void {
  const joinStatus = document.getElementById('join-status');
  if (joinStatus) {
    fetchJoinStatus()
      .then(info => {
        joinStatus.className = 'join-status ' + (info.configured ? 'ok' : 'warn');
        joinStatus.textContent = info.configured
          ? 'Form delivery is configured. Your submission goes straight to the network team.'
          : 'Form delivery is not configured yet. Please also contact the network directly (details in the footer).';
      })
      .catch(() => {
        joinStatus.textContent = '';
      });
  }

  const joinForm = document.getElementById('join-form') as HTMLFormElement | null;
  if (!joinForm) return;

  const status = document.getElementById('form-status');
  const submitButton = document.getElementById('join-submit') as HTMLButtonElement | null;
  let sending = false;

  joinForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    sending = true;
    let timer: number | undefined;
    try {
      submitButton?.setAttribute('disabled', '');
      joinForm.setAttribute('aria-busy', 'true');
      if (status) {
        status.className = 'form-status';
        status.textContent = 'Sending…';
      }
      const data = Object.fromEntries(new FormData(joinForm).entries());
      const controller = new AbortController();
      timer = window.setTimeout(() => controller.abort(), 10000);
      await submitJoinForm(data as Record<string, string>);
      if (status) {
        status.className = 'form-status success';
        status.textContent =
          'Thanks — your submission has been received. A network leader will be in touch.';
      }
      joinForm.reset();
    } catch (err) {
      if (status) {
        status.className = 'form-status error';
        const aborted = err instanceof DOMException && err.name === 'AbortError';
        status.textContent = aborted
          ? 'The request timed out. Please try again.'
          : err instanceof Error && err.message
            ? err.message
            : 'Something went wrong.';
      }
    } finally {
      if (timer !== undefined) window.clearTimeout(timer);
      sending = false;
      submitButton?.removeAttribute('disabled');
      joinForm.removeAttribute('aria-busy');
    }
  });
}
