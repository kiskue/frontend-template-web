import type { z } from 'zod';

import type { createUserSchema, updateUserSchema } from '../schemas/user-form.schema';
import type { userSearchSchema } from '../schemas/user-search.schema';
import type { userPageSchema, userSchema } from '../schemas/user.schema';

export type User = z.infer<typeof userSchema>;
export type UserStatus = User['status'];
export type UserPage = z.infer<typeof userPageSchema>;

/** A schema with transforms has two types: what the form holds, and what the API receives. */
export type CreateUserFormValues = z.input<typeof createUserSchema>;
export type NewUser = z.output<typeof createUserSchema>;
export type UpdateUserFormValues = z.input<typeof updateUserSchema>;
export type UserChanges = Partial<z.output<typeof updateUserSchema>>;

export type UserSearch = z.infer<typeof userSearchSchema>;

/** Everything that decides which users the list shows. */
export interface UserListParams extends UserSearch {
  pageSize: number;
}
