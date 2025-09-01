import { ValueTransformer } from 'typeorm';

/**
 * Transformer for enum columns to handle SQLite compatibility
 * Converts enum values to strings for SQLite and back to enum values for application use
 */
export class EnumTransformer<T> implements ValueTransformer {
  constructor(private enumObject: Record<string, T>) {}

  to(value: T): string {
    // Convert enum value to string for database storage
    return value as string;
  }

  from(value: string): T {
    // Convert string from database back to enum value
    return (value as unknown) as T;
  }
}

/**
 * Helper function to create enum transformer
 */
export function createEnumTransformer<T>(enumObject: Record<string, T>): EnumTransformer<T> {
  return new EnumTransformer(enumObject);
}