const contactForm = document.querySelector('[data-contact-form]');

if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const subject = `Kennismaking met ${formData.get('naam')}`;
    const body = [
      ['Naam', formData.get('naam')],
      ['E-mailadres', formData.get('email')],
      ['Telefoonnummer', formData.get('telefoon')],
      ['Straat en huisnummer', formData.get('adres')],
      ['Woonplaats', formData.get('woonplaats')],
      ['Gewenste dienst', formData.get('dienst')],
      ['Hond (ras/kruising en leeftijd)', formData.get('hond')],
      ['Hulpvraag', formData.get('bericht')],
    ].filter(([, value]) => value?.trim()).map(([label, value]) => `${label}: ${value}`).join('\n');
    const recipient = contactForm.dataset.recipient;

    window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}