/* field.policy.ts
 *
 */


export type FieldAccess = {
  visible: boolean;
  revealOnHover?: boolean;
  copyAllowed?: boolean;
};

export function applicantEmailPolicy(input: {
  email?: string;
  permissions?: string[];
}) {
  return input.email ?? null;
}
