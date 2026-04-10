import { Injectable } from '@nestjs/common';
import { OsRegistryService } from '../../os-registry/services/os-registry.service';

@Injectable()
export class OsManifestService {
  constructor(private readonly osRegistryService: OsRegistryService) {}

  async getManifest(userClaims: Record<string, any>, locale?: string) {
    return this.osRegistryService.getManifestForUser(userClaims, locale);
  }
}
