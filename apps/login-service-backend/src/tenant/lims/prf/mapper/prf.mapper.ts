// domain/mappers/prf.mapper.ts

// prf.mapper.ts
export function mapPrfToPayload(prf: any) {
  return {
    title: prf.title,
    clientName: prf.clientName,
    applicant: prf.applicant,
    description: prf.description,
  };
}

