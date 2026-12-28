const contactForm = document.querySelector('[data-contact-form]');

if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const subject = `Kennismaking met ${formData.get('naam')}`;
    const body = [
      `Naam: ${formData.get('naam')}`,
      `E-mailadres: ${formData.get('email')}`,
      `Naam hond: ${formData.get('hond') || 'Niet ingevuld'}`,
      '',
      'Bericht:',
      formData.get('bericht'),
    ].join('\n');
    const recipient = contactForm.dataset.recipient;

    window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}