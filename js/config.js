// Everything the shop owner changes lives here: services, prices, barbers, hours.
window.SHOP = {
  name: 'Blade Room',
  currency: 'kr',
  slotMinutes: 30,

  services: [
    { id: 'cut',   name: 'Haircut',            min: 40, price: 450, text: 'Wash, cut and style' },
    { id: 'fade',  name: 'Skin fade',          min: 45, price: 520, text: 'Clean fade down to the skin' },
    { id: 'beard', name: 'Beard trim',         min: 25, price: 300, text: 'Shape, line-up and hot towel' },
    { id: 'combo', name: 'Cut and beard',      min: 60, price: 690, text: 'The full treatment' },
    { id: 'kids',  name: 'Kids cut (under 12)', min: 30, price: 350, text: 'Quick and friendly' }
  ],

  barbers: [
    { id: 'any',   name: 'First free',  role: 'Fastest option',          color: '#1b1a17' },
    { id: 'emil',  name: 'Emil',        role: 'Fades and modern cuts',    color: '#c8102e' },
    { id: 'sara',  name: 'Sara',        role: 'Scissor cuts and long hair', color: '#1d5c4d' },
    { id: 'jonas', name: 'Jonas',       role: 'Beards and classic styles', color: '#b5832a' }
  ],

  // Opening hours per weekday, 0 = Sunday. [open, close] in 24h, null = closed.
  hours: [[11, 17], [10, 19], [10, 19], [10, 19], [10, 20], [10, 20], [10, 17]],
  days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
};
