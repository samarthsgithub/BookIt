import type { FormField } from './types';
import type { FieldType } from './validation';

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  SHORT_TEXT: 'Short text',
  LONG_TEXT: 'Long text',
  EMAIL: 'Email',
  PHONE: 'Phone',
  NUMBER: 'Number',
  DROPDOWN: 'Dropdown',
  RADIO: 'Multiple choice (radio)',
  CHECKBOX: 'Checkboxes',
  DATE: 'Date',
};

type NewField = Omit<FormField, 'key' | 'isSystem' | 'id'>;

const field = (label: string, type: FieldType, extra: Partial<NewField> = {}): NewField => ({
  label,
  type,
  required: false,
  placeholder: null,
  helpText: null,
  options: [],
  validation: null,
  ...extra,
});

/** Common questions organizers can add with one click. */
export const FIELD_PRESETS: NewField[] = [
  field('Phone number', 'PHONE', { placeholder: '+91 98765 43210' }),
  field('College / University', 'SHORT_TEXT'),
  field('Course / Branch', 'SHORT_TEXT'),
  field('Year of study', 'DROPDOWN', { options: ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Graduated'] }),
  field('Company', 'SHORT_TEXT'),
  field('Designation', 'SHORT_TEXT'),
  field('Age', 'NUMBER', { validation: { min: 1, max: 120 } }),
  field('Gender', 'RADIO', { options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] }),
  field('Address', 'LONG_TEXT'),
  field('Date of birth', 'DATE'),
];

export const blankField = (type: FieldType): NewField =>
  field(`New ${FIELD_TYPE_LABELS[type].toLowerCase()} question`, type, {
    options: ['DROPDOWN', 'RADIO', 'CHECKBOX'].includes(type) ? ['Option 1', 'Option 2'] : [],
  });
