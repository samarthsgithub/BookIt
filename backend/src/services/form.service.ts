import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { toSlug } from '../utils/slug';
import { FieldInput } from '../validation/form.schema';
import { isOptionField } from '../validation/shared';
import { SYSTEM_FIELDS, SYSTEM_FIELD_KEYS } from './defaults';

export function getFormFields(eventId: string) {
  return prisma.formField.findMany({ where: { eventId }, orderBy: { position: 'asc' } });
}

const toKey = (label: string) => toSlug(label).replace(/-/g, '_').replace(/^[^a-z]+/, '').slice(0, 40) || 'field';

/**
 * Replaces the event's form with the submitted ordered list.
 * - Existing fields (matched by id) keep their `key`, so past answers stay linked.
 * - System fields (name, email) can be reordered and relabelled but never removed or made optional.
 * - Removed fields are deleted; registrations keep their own snapshot of the answers.
 */
export async function saveFormFields(eventId: string, fields: FieldInput[]) {
  const existing = await getFormFields(eventId);
  const existingById = new Map(existing.map((f) => [f.id, f]));

  // System fields must always be present; put back any that were dropped.
  const submittedIds = new Set(fields.map((f) => f.id).filter(Boolean));
  const missingSystem = existing.filter((f) => f.isSystem && !submittedIds.has(f.id));
  if (missingSystem.length) {
    throw AppError.badRequest(`"${missingSystem.map((f) => f.label).join('", "')}" is required and cannot be removed`);
  }

  const usedKeys = new Set<string>();
  const rows = fields.map((field, position) => {
    const previous = field.id ? existingById.get(field.id) : undefined;
    if (field.id && !previous) throw AppError.badRequest('A field in the request does not belong to this form');

    let key = previous?.key ?? field.key ?? toKey(field.label);
    if (!previous) {
      const base = key;
      let n = 2;
      while (usedKeys.has(key) || existing.some((e) => e.key === key && submittedIds.has(e.id)) || SYSTEM_FIELD_KEYS.includes(key)) {
        key = `${base}_${n++}`;
      }
    }
    usedKeys.add(key);

    const system = SYSTEM_FIELDS.find((s) => s.key === previous?.key && previous?.isSystem);
    return {
      id: previous?.id,
      eventId,
      key,
      label: field.label,
      type: system ? system.type : field.type,
      required: system ? true : field.required,
      placeholder: field.placeholder ?? null,
      helpText: field.helpText ?? null,
      options: isOptionField(field.type) ? field.options : [],
      validation: (field.validation ?? Prisma.DbNull) as Prisma.InputJsonValue | typeof Prisma.DbNull,
      isSystem: Boolean(system),
      position,
    };
  });

  const keepIds = rows.map((r) => r.id).filter((id): id is string => Boolean(id));

  await prisma.$transaction([
    prisma.formField.deleteMany({ where: { eventId, id: { notIn: keepIds } } }),
    ...rows
      .filter((r) => r.id)
      .map(({ id, ...data }) => prisma.formField.update({ where: { id: id! }, data })),
    prisma.formField.createMany({ data: rows.filter((r) => !r.id).map(({ id: _id, ...data }) => data) }),
  ]);

  return getFormFields(eventId);
}
