const PHONE = /^[0-9 +()-]*$/;
const IDENTIFIER = /^[0-9.-]*$/;
const INTEGER = /^[0-9]*$/;
const DECIMAL = /^[0-9.,]*$/;

function accepts(input: HTMLInputElement, text: string): boolean {
  if (input.type === 'number') {
    const decimal = input.step === 'any' || input.step.includes('.');
    return (decimal ? DECIMAL : INTEGER).test(text);
  }
  if (input.type === 'tel') return PHONE.test(text);
  if (input.inputMode === 'numeric') return IDENTIFIER.test(text);
  return true;
}

export function installInputRules(): void {
  document.addEventListener(
    'beforeinput',
    (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !event.data) return;
      if (!accepts(input, event.data)) event.preventDefault();
    },
    true,
  );
  document.addEventListener('focusin', (event) => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.type === 'number' && !input.hasAttribute('min'))
      input.min = '0';
  });
}
