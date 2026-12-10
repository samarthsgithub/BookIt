import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError, errorMessage } from './api';

/** Shows server-side validation errors next to the matching inputs, otherwise as a toast. */
export function handleFormError<T extends FieldValues>(err: unknown, setError?: UseFormSetError<T>) {
  if (err instanceof ApiError && err.fields && setError) {
    for (const [field, message] of Object.entries(err.fields)) setError(field as Path<T>, { message });
  }
  toast.error(errorMessage(err));
}
