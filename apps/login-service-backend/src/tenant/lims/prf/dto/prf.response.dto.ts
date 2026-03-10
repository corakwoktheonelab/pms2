// dto/prf.response.dto.ts
export class PrfResponseDto {
  id: string;
  prfCode: string;
  applicant: {
    name: string;
    email?: string; // masked later
  };
  product: {
    model: string;
    brand: string;
  };
  status: string;
}
