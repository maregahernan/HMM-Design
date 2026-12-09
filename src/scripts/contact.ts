declare global {
  interface Window { turnstile?: { reset: () => void } }
}

const form = document.querySelector<HTMLFormElement>('#contact-form');
const status = document.querySelector<HTMLElement>('#f-status');

function show(text: string, ok: boolean) {
  if (!status) return;
  status.textContent = text;
  status.className = `status ${ok ? 'ok' : 'err'}`;
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    show('Revisá los campos: nombre, un email válido y un mensaje de al menos 10 caracteres.', false);
    form.querySelector<HTMLElement>(':invalid')?.focus();
    return;
  }
  const button = form.querySelector('button')!;
  button.disabled = true;
  show('Enviando…', true);
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      form.reset();
      show('¡Gracias! Recibí tu consulta y te respondo a la brevedad.', true);
    } else {
      show(data.error ?? 'No se pudo enviar. Probá de nuevo o escribime por WhatsApp.', false);
    }
  } catch {
    show('No hay conexión. Probá de nuevo o escribime por WhatsApp.', false);
  } finally {
    button.disabled = false;
    window.turnstile?.reset();
  }
});

export {};
