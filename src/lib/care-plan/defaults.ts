import type { Menu, Routine } from './types';

/**
 * Rutina y menú que armó la familia el 01/12/2026 (PDF "Menú y rutina de
 * Salu", casi 7 meses). Se muestran mientras no haya una versión guardada en
 * `child_care_plans`; la primera vez que alguien edita, se guarda la suya.
 */
export const DEFAULT_ROUTINE: Routine = {
  wakeTime: '07:00',
  sleepTime: '20:00',
  items: [
    { start: '07:00', activity: 'Despertar y mamadera.' },
    {
      start: '07:15',
      activity: 'Vitaminas, únicamente si están indicadas y son compatibles con la toma.',
    },
    { start: '09:00', activity: 'Mamadera según demanda.' },
    { start: '09:15', end: '10:00', activity: 'Primera siesta.' },
    { start: '11:00', activity: 'Mamadera según demanda.' },
    { start: '12:30', end: '13:30', activity: 'Segunda siesta.' },
    { start: '13:30', activity: 'Mamadera según demanda.' },
    { start: '14:45', activity: 'Almuerzo y unos sorbitos de agua.' },
    { start: '15:30', activity: 'Fruta opcional, según apetito.' },
    { start: '16:00', activity: 'Mamadera según demanda.' },
    { start: '16:15', end: '16:45', activity: 'Tercera siesta corta.' },
    {
      start: '17:00',
      activity: 'Hierro (solo si está indicado; horario tentativo según producto y tomas).',
    },
    { start: '18:00', end: '19:00', activity: 'Juegos y mamadera según demanda.' },
    { start: '19:15', activity: 'Baño, pijama y luces bajas.' },
    { start: '19:45', activity: 'Mamadera antes de dormir.' },
    { start: '20:00', activity: 'Sueño nocturno.' },
  ],
  notes:
    'Horarios flexibles: ajustar las siestas y mamaderas a sus señales. No retrasar la leche por los suplementos. Confirmar con pediatría el tipo, dosis y separación del hierro respecto de la fórmula, y si necesita vitaminas. La fruta se ofrece temprano por comodidad; esto no garantiza evitar gases.',
};

export const DEFAULT_MENU: Menu = {
  ageLabel: 'Casi 7 meses',
  lunchTime: '14:45',
  fruitTime: '15:30',
  days: [
    {
      title: 'Papa, zapallo y carne',
      preparation:
        'Hervir ½ papa y un trozo de zapallo. Pisar con carne bien cocida y picada. Añadir aceite de oliva.',
      fruit: 'Pera pisada',
    },
    {
      title: 'Pollo, batata y zanahoria',
      preparation:
        'Cocinar ½ batata y ¼ de zanahoria. Pisar con pollo cocido y finamente desmenuzado. Añadir aceite.',
      fruit: 'Banana pisada',
    },
    {
      title: 'Arroz, carne y zapallito',
      preparation:
        'Cocinar 1 cucharada de arroz hasta que esté blando. Mezclar con ½ zapallito cocido, carne picada y aceite.',
      fruit: 'Manzana cocida',
    },
    {
      title: 'Papa, palta y pollo',
      preparation: 'Hervir ½ papa. Pisar con ¼ de palta y pollo cocido, finamente desmenuzado.',
      fruit: 'Durazno pisado',
    },
    {
      title: 'Zapallo, zanahoria y carne',
      preparation: 'Hervir un trozo de zapallo y ½ zanahoria. Pisar con carne cocida y aceite.',
      fruit: 'Pera pisada',
    },
    {
      title: 'Arroz cremoso con pollo',
      preparation:
        'Cocinar 1 cucharada de arroz con zapallo hasta ablandar. Incorporar pollo cocido y aceite.',
      fruit: 'Banana pisada',
    },
    {
      title: 'Batata, zapallito y carne',
      preparation: 'Hervir ½ batata y ½ zapallito. Pisar con carne cocida y aceite.',
      fruit: 'Manzana cocida',
    },
  ],
  notes:
    'Usar únicamente ingredientes ya tolerados. Como referencia, preparar hasta 30 g de carne o pollo y 1 cucharadita de aceite por porción; ofrecer según apetito. Sin sal, azúcar ni miel. Agua en sorbitos. Fruta opcional: 1–2 cucharadas, dentro del mismo período de alimentación. La fórmula sigue siendo el alimento principal.\n\nSin huevo, legumbres ni otros alérgenos principales añadidos. No reintroducir huevo sin evaluación médica; consultar cómo incorporar los demás alérgenos.',
};
