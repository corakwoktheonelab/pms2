/* field.policy.ts */

import { applicantEmailPolicy } from '../../project/policy/field.policy';

export function resolvePrfApplicantEmail(params: {
  email?: string;
  permissions?: string[];
}) {
  return applicantEmailPolicy({
    email: params.email,
    permissions: params.permissions,
  });
}




 