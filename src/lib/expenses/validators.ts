import { z } from 'zod';
import { EXPENSE_CATEGORY_KEYS, kindOf } from './categories';
import { parseAmount } from './money';

/** Lo que manda el formulario: el monto va como texto ("12.500,50"). */
export const expenseInputSchema = z
  .object({
    kind: z.enum(['gasto', 'ingreso']),
    category: z.enum(EXPENSE_CATEGORY_KEYS, { error: 'Elegí una categoría.' }),
    amount: z
      .string()
      .trim()
      .refine((v) => parseAmount(v) !== null, 'Poné un monto mayor a cero, por ejemplo 12.500.'),
    spent_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elegí la fecha.'),
    description: z.string().trim().max(200, 'Máximo 200 caracteres.'),
  })
  .refine((v) => kindOf(v.category) === v.kind, {
    message: 'Elegí una categoría de la lista.',
    path: ['category'],
  });

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
