// src/tenant/lims/prf/policy/prf.policy.ts

import { applicantEmailPolicy } from '../../project/policy/field.policy';

export function prfPolicy(user: {
  email?: string;
  permissions?: string[];
}) {
  return applicantEmailPolicy({
    email: user.email,
    permissions: user.permissions,
  });
}

