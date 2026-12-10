const TIPOS = {
  Deluxe: { cama: '1 cama king size', capacidad: 2, vista: 'Vista a la ciudad' },
  'Deluxe Doble': { cama: '2 camas queen size', capacidad: 2, vista: 'Vista a la ciudad' },
};

export const habitaciones = Array.from({ length: 12 }, (_, i) => {
  const numero = i + 1;
  const tipo = numero <= 6 ? 'Deluxe' : 'Deluxe Doble';
  return {
    numero,
    nombre: '',
    tipo,
    ...TIPOS[tipo],
    foto: `img/habitacion-${String(numero).padStart(2, '0')}.jpg`,
    orden: numero,
  };
});

export const espacios = [
  {
    nombre: 'Terraza Alcatraz',
    descripcion: 'Nuestra azotea, con vista a las cúpulas del Centro Histórico. Ideal para ceremonias y recepciones al aire libre al atardecer.',
    etiquetas: 'Ceremonias\nRecepciones\nCócteles\nCenas al atardecer',
    foto: 'img/espacio-terraza-alcatraz.jpg',
  },
  {
    nombre: 'Salón Lirio',
    descripcion: 'Salón de eventos interior, protegido del clima y con ambiente colonial, para banquetes, conferencias y fiestas.',
    etiquetas: 'Banquetes\nFiestas\nComidas de empresa',
    foto: 'img/espacio-salon-lirio.jpg',
  },
  {
    nombre: 'Fonda Margarita',
    descripcion: 'Nuestro comedor y bar, para banquetes y recepciones con la sazón de la casa y coctelería.',
    etiquetas: 'Banquetes\nRecepciones\nCenas privadas',
    foto: 'img/espacio-fonda-margarita.jpg',
  },
  {
    nombre: 'Habitaciones',
    descripcion: 'Para el arreglo de la novia y el cortejo, y para la noche de bodas en el mismo lugar. Tus invitados también pueden hospedarse.',
    capacidad: 24,
    etiquetas: 'Arreglo de novia\nNoche de bodas\nInvitados',
    foto: 'img/espacio-habitaciones-novia.jpg',
  },
];

export const paquetes = [
  { nombre: 'Íntimo', incluye: 'Ceremonia en la Terraza Alcatraz\nCena de tres tiempos\nBrindis\nNoche de bodas' },
  { nombre: 'Clásico', destacado: true, incluye: 'Ceremonia y cóctel en la terraza\nRecepción en el Salón Lirio\nBanquete de la Fonda Margarita\nHabitación para el arreglo y la noche de bodas' },
  { nombre: 'Gran celebración', incluye: 'Todos los espacios del hotel\nBanquete y barra libre\nMúsica en vivo\nHabitaciones para la familia' },
];

export const menu = [
  {
    nombre: 'Desayunos',
    nota: 'De 8:00 a 11:30.',
    platillos: [
      ['Chilaquiles de la casa', 'Salsa verde o roja de molcajete, crema, queso fresco y cebolla morada.'],
      ['Enchiladas potosinas', 'Masa con chile ancho rellena de queso, con papa y zanahoria.'],
      ['Huevos al gusto', 'Con frijoles de la olla y tortillas recién hechas en comal.'],
      ['Pan dulce y café de olla', 'Selección del día con café de olla con piloncillo y canela.'],
    ],
  },
  {
    nombre: 'Entradas',
    nota: '',
    platillos: [
      ['Sopa de fideo seco', 'Receta de la abuela con chipotle, aguacate y crema.'],
      ['Tostadas de tinga', 'Pollo deshebrado en chipotle sobre tostada de maíz.'],
      ['Guacamole al molcajete', 'Con totopos de la casa.'],
    ],
  },
  {
    nombre: 'Platos fuertes',
    nota: '',
    platillos: [
      ['Mole de la casa', 'Pieza de pollo en mole tradicional con arroz rojo.'],
      ['Cecina potosina', 'Con enchiladas, frijoles y rajas.'],
      ['Asado de boda', 'Cerdo en salsa de chile ancho, receta típica potosina.'],
      ['Pescado a la talla', 'Toque contemporáneo de nuestros chefs, con verduras al comal.'],
    ],
  },
  {
    nombre: 'Postres',
    nota: '',
    platillos: [
      ['Flan de cajeta', 'Hecho en casa.'],
      ['Buñuelos', 'Con miel de piloncillo.'],
      ['Arroz con leche', 'Con canela y pasas.'],
    ],
  },
  {
    nombre: 'Bar y coctelería',
    nota: 'Música en vivo por las noches.',
    platillos: [
      ['Margarita de la casa', 'Nuestro coctel insignia.'],
      ['Mezcalita de tuna', 'Mezcal potosino con tuna roja.'],
      ['Carajillo', 'Espresso y licor.'],
      ['Vinos y cervezas', 'Selección de vinos mexicanos y cerveza artesanal.'],
    ],
  },
];
